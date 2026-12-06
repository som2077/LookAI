import { supabase } from "@/shared/supabase/client";

export interface OAuthCallbackResult {
  ok: boolean;
  error?: string;
}

const inFlightOAuth = new Map<string, Promise<OAuthCallbackResult>>();
const completedOAuth = new Map<string, OAuthCallbackResult>();

function safeDecode(value: string): string {
  const normalized = value.replace(/\+/g, " ");
  try {
    return decodeURIComponent(normalized);
  } catch {
    return normalized;
  }
}

function parseParamBlock(block: string, target: Record<string, string>) {
  if (!block) return;
  for (const pair of block.split("&")) {
    if (!pair) continue;
    const eqIdx = pair.indexOf("=");
    if (eqIdx === -1) {
      const key = safeDecode(pair);
      if (key && !(key in target)) target[key] = "";
      continue;
    }
    const key = safeDecode(pair.slice(0, eqIdx));
    const value = safeDecode(pair.slice(eqIdx + 1));
    if (key) target[key] = value;
  }
}

/**
 * Extracts query and hash parameters without relying on React Native's URL.hash
 * polyfill (which truncates fragments containing `/`).
 */
export function parseOAuthCallbackParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const hashIdx = url.indexOf("#");
  const beforeHash = hashIdx === -1 ? url : url.slice(0, hashIdx);
  const hashBlock = hashIdx === -1 ? "" : url.slice(hashIdx + 1);
  const queryIdx = beforeHash.indexOf("?");
  const queryBlock = queryIdx === -1 ? "" : beforeHash.slice(queryIdx + 1);

  parseParamBlock(queryBlock, params);
  parseParamBlock(hashBlock, params);
  return params;
}

/**
 * Exchanges a Supabase OAuth redirect URL (PKCE `code` or implicit tokens) for
 * an active session, deduplicating concurrent calls from WebBrowser and Linking.
 */
export function completeOAuthFromUrl(url: string): Promise<OAuthCallbackResult> {
  const params = parseOAuthCallbackParams(url);
  const errorDesc = params.error_description || params.error;
  if (errorDesc) {
    return Promise.resolve({ ok: false, error: errorDesc });
  }

  const code = params.code;
  const accessToken = params.access_token;
  const refreshToken = params.refresh_token;

  const dedupeKey = code
    ? `code:${code}`
    : accessToken && refreshToken
      ? `token:${accessToken}`
      : null;

  if (!dedupeKey) {
    return Promise.resolve({
      ok: false,
      error: "Google sign-in did not return a valid session.",
    });
  }

  const cached = completedOAuth.get(dedupeKey);
  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = inFlightOAuth.get(dedupeKey);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<OAuthCallbackResult> => {
    try {
      if (code) {
        const { error: exchangeErr } =
          await supabase.auth.exchangeCodeForSession(code);
        if (exchangeErr) {
          return { ok: false, error: exchangeErr.message };
        }
      } else if (accessToken && refreshToken) {
        const { error: sessionErr } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionErr) {
          return { ok: false, error: sessionErr.message };
        }
      }

      const result: OAuthCallbackResult = { ok: true };
      completedOAuth.set(dedupeKey, result);
      return result;
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : "Google sign-in failed. Please try again.",
      };
    } finally {
      inFlightOAuth.delete(dedupeKey);
    }
  })();

  inFlightOAuth.set(dedupeKey, promise);
  return promise;
}
