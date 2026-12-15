import {
  completeOAuthFromUrl,
  consumeLastOAuthError,
  getOAuthRedirectUrl,
  hasOAuthCallbackPayload,
  NATIVE_OAUTH_REDIRECT_URL,
  parseOAuthCallbackParams,
  setLastOAuthError,
} from "../oauth";
import { supabase } from "@/shared/supabase/client";

jest.mock("@/shared/supabase/client", () => ({
  supabase: {
    auth: {
      exchangeCodeForSession: jest.fn(),
      setSession: jest.fn(),
    },
  },
}));

describe("oauth helpers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    consumeLastOAuthError();
  });

  it("returns stable native redirect URL on mobile builds", () => {
    expect(getOAuthRedirectUrl()).toBe(NATIVE_OAUTH_REDIRECT_URL);
  });

  it("parses query and hash parameters accurately", () => {
    expect(
      parseOAuthCallbackParams(
        "look-ai://auth/callback?code=abc-123#access_token=tok&refresh_token=ref",
      ),
    ).toEqual({
      code: "abc-123",
      access_token: "tok",
      refresh_token: "ref",
    });
  });

  it("detects valid OAuth callback payloads", () => {
    expect(hasOAuthCallbackPayload("look-ai://auth/callback?code=123")).toBe(
      true,
    );
    expect(
      hasOAuthCallbackPayload("look-ai://auth/callback#access_token=abc"),
    ).toBe(true);
    expect(hasOAuthCallbackPayload("look-ai://auth/callback")).toBe(false);
    expect(hasOAuthCallbackPayload("look-ai://other/route?code=123")).toBe(
      false,
    );
  });

  it("stores and consumes the last OAuth error once", () => {
    setLastOAuthError("  Session exchange failed  ");
    expect(consumeLastOAuthError()).toBe("Session exchange failed");
    expect(consumeLastOAuthError()).toBeNull();
  });

  it("deduplicates concurrent PKCE exchanges for the same code", async () => {
    (supabase.auth.exchangeCodeForSession as jest.Mock).mockResolvedValue({
      error: null,
    });

    const url = "look-ai://auth/callback?code=pkce-code-1";
    const [r1, r2] = await Promise.all([
      completeOAuthFromUrl(url),
      completeOAuthFromUrl(url),
    ]);

    expect(r1).toEqual({ ok: true });
    expect(r2).toEqual({ ok: true });
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith(
      "pkce-code-1",
    );
  });

  it("normalizes HTML gateway errors returned during token exchange", async () => {
    (supabase.auth.exchangeCodeForSession as jest.Mock).mockResolvedValue({
      error: { message: "<!DOCTYPE html><html>526</html>" },
    });

    const res = await completeOAuthFromUrl(
      "look-ai://auth/callback?code=pkce-code-fail",
    );

    expect(res).toEqual({
      ok: false,
      error: "Authentication server temporarily unavailable. Please try again.",
    });
  });
});
