import type {
  ChatModelAdapter,
  ChatModelRunResult,
  ThreadAssistantMessagePart,
  ThreadMessage,
  ThreadMessageLike,
} from "@assistant-ui/react-native";
import type { ReadonlyJSONObject } from "assistant-stream/utils";
import EventSource from "react-native-sse";
import { zodToJsonSchema } from "zod-to-json-schema";
import { stripAgentContextBlock } from "./chatAttachments";
import { prepareMessages, type PrepareOptions } from "./messageWindow";

export interface UserLocationPayload {
  lat: number;
  lon: number;
  locality: string | null;
}

export interface OpenAIStreamingAdapterOptions {
  /** Full endpoint URL, e.g. `${SUPABASE_URL}/functions/v1/style-chat` */
  endpoint: string;
  /** Returns the current auth token (or null if unauthenticated). */
  getAuthToken: () => string | null | Promise<string | null>;
  /** Model name forwarded to the endpoint (server may override). */
  model?: string;
  /** Whether to stream via SSE (`react-native-sse`). Default: true. */
  stream?: boolean;
  /** Token-window options passed to `prepareMessages`. */
  prepare?: PrepareOptions;
  /** Optional getter for live GPS location sent alongside each request. */
  getUserLocation?: () => UserLocationPayload | null;
  /** Tool names that pause for human input instead of auto-executing. */
  humanToolNames?: readonly string[];
  /** Optional extra body fields merged into every request. */
  extraBody?: Record<string, unknown>;
  /** Optional transform applied to the latest user message before sending to the model (e.g. attached garment context). */
  transformLastUserText?: (text: string) => string;
  /** Optional body transform (e.g. wrapping `{ model, body }` for `openai-proxy`). */
  buildBody?: (payload: Record<string, unknown>) => Record<string, unknown>;
  /** Called when a turn finishes successfully (e.g. telemetry). */
  onSuccess?: () => void;
}

interface PendingToolCall {
  id: string;
  name: string;
  argumentsText: string;
}

function safeParseJsonObject(raw: string): ReadonlyJSONObject {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as ReadonlyJSONObject)
      : {};
  } catch {
    return {};
  }
}

/**
 * Converts `@assistant-ui/react-native` context tools (Zod schemas) into
 * OpenAI `tools` function declarations.
 */
export function toOpenAITools(
  tools: Record<string, any> | undefined,
): Record<string, unknown>[] | undefined {
  if (!tools) return undefined;
  const result: Record<string, unknown>[] = [];

  for (const [name, tool] of Object.entries(tools)) {
    if (!tool || tool.type === "mcp" || tool.disabled) continue;

    let parameters: Record<string, unknown> | undefined;
    if (tool.parameters) {
      const raw =
        typeof tool.parameters === "object" && "_def" in tool.parameters
          ? (zodToJsonSchema(tool.parameters as any) as Record<string, unknown>)
          : (tool.parameters as Record<string, unknown>);
      if (raw && typeof raw === "object") {
        const { $schema: _ignored, ...rest } = raw;
        parameters = rest;
      }
    }

    result.push({
      type: "function",
      function: {
        name,
        ...(tool.description ? { description: String(tool.description) } : {}),
        ...(parameters ? { parameters } : {}),
      },
    });
  }

  return result.length > 0 ? result : undefined;
}

/**
 * Converts `assistant-ui` `ThreadMessage[]` into OpenAI Chat Completions
 * messages, then applies `prepareMessages` to keep long threads within budget.
 */
export function toOpenAIMessages(
  messages: readonly ThreadMessage[],
  systemPrompt?: string,
  prepareOpts: PrepareOptions = {
    turns: 8,
    maxMessageChars: 1700,
    compactToolCalls: true,
  },
): Record<string, unknown>[] {
  const raw: Record<string, unknown>[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      const text = msg.content
        .map((p: any) => (p.type === "text" ? p.text : ""))
        .filter(Boolean)
        .join("\n");
      if (text) raw.push({ role: "system", content: text });
      continue;
    }

    if (msg.role === "user") {
      const text = msg.content
        .map((p: any) => (p.type === "text" ? p.text : ""))
        .filter(Boolean)
        .join("\n");
      if (text) raw.push({ role: "user", content: text });
      continue;
    }

    if (msg.role === "assistant") {
      const text = msg.content
        .filter((p: any) => p.type === "text" && p.text)
        .map((p: any) => p.text)
        .join("\n");

      const toolCalls = msg.content.filter(
        (p: any) => p.type === "tool-call",
      ) as {
        toolCallId: string;
        toolName: string;
        args?: unknown;
        argsText?: string;
        result?: unknown;
      }[];

      if (toolCalls.length > 0) {
        raw.push({
          role: "assistant",
          content: text || null,
          tool_calls: toolCalls.map((tc) => ({
            id: tc.toolCallId,
            type: "function",
            function: {
              name: tc.toolName,
              arguments: tc.argsText ?? JSON.stringify(tc.args ?? {}),
            },
          })),
        });

        for (const tc of toolCalls) {
          if (tc.result !== undefined) {
            raw.push({
              role: "tool",
              tool_call_id: tc.toolCallId,
              content:
                typeof tc.result === "string"
                  ? tc.result
                  : JSON.stringify(tc.result),
            });
          }
        }
      } else if (text) {
        raw.push({ role: "assistant", content: text });
      }
    }
  }

  const prepared = prepareMessages(
    raw as any,
    prepareOpts,
  ) as unknown as Record<string, unknown>[];

  if (systemPrompt && systemPrompt.trim().length > 0) {
    prepared.unshift({ role: "system", content: systemPrompt });
  }

  return prepared;
}

/**
 * Serializes `assistant-ui` `ThreadMessage[]` into plain JSON-safe
 * `ThreadMessageLike[]` for 24-hour AsyncStorage persistence.
 */
export function serializeThreadMessagesForHistory(
  messages: readonly ThreadMessage[],
): ThreadMessageLike[] {
  const out: ThreadMessageLike[] = [];
  for (const m of messages) {
    if (m.role !== "user" && m.role !== "assistant") continue;
    if (m.role === "assistant" && m.status?.type === "running") continue;

    if (m.role === "user") {
      const text = m.content
        .filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => stripAgentContextBlock(p.text))
        .join("\n")
        .trim();
      if (!text) continue;
      out.push({
        id: m.id,
        role: "user",
        content: [{ type: "text", text }],
        createdAt: m.createdAt,
      });
      continue;
    }

    const parts: (
      | { type: "text"; text: string }
      | {
          type: "tool-call";
          toolCallId: string;
          toolName: string;
          args: ReadonlyJSONObject;
          argsText: string;
          result?: unknown;
          isError?: boolean;
        }
    )[] = [];

    for (const p of m.content) {
      if (p.type === "text" && p.text.trim().length > 0) {
        parts.push({ type: "text", text: p.text });
      } else if (p.type === "tool-call" && p.result !== undefined) {
        parts.push({
          type: "tool-call",
          toolCallId: p.toolCallId,
          toolName: p.toolName,
          args: (p.args ?? {}) as ReadonlyJSONObject,
          argsText: p.argsText ?? JSON.stringify(p.args ?? {}),
          result: p.result,
          ...(p.isError ? { isError: true } : {}),
        });
      }
    }

    if (parts.length > 0) {
      out.push({
        id: m.id,
        role: "assistant",
        content: parts,
        createdAt: m.createdAt,
        status: { type: "complete", reason: "stop" },
      });
    }
  }
  return out;
}

/**
 * Restores persisted history entries (supports both `ThreadMessageLike` and
 * legacy `{ role, content }` entries from earlier versions).
 */
export function toInitialThreadMessages(
  saved: readonly unknown[],
): ThreadMessageLike[] {
  const restored: ThreadMessageLike[] = [];
  for (let i = 0; i < saved.length; i++) {
    const item = saved[i] as any;
    if (!item || typeof item !== "object") continue;
    if (item.role !== "user" && item.role !== "assistant") continue;

    if (Array.isArray(item.content)) {
      restored.push({
        id: typeof item.id === "string" ? item.id : `restored-${i}`,
        role: item.role,
        content: item.content,
        createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
        ...(item.role === "assistant"
          ? { status: { type: "complete", reason: "stop" } as const }
          : {}),
      });
      continue;
    }

    if (typeof item.content === "string" && item.content.trim().length > 0) {
      const text =
        item.role === "user"
          ? stripAgentContextBlock(item.content)
          : item.content;
      if (!text) continue;
      restored.push({
        id: typeof item.id === "string" ? item.id : `restored-${i}`,
        role: item.role,
        content: [{ type: "text", text }],
        createdAt: new Date(),
        ...(item.role === "assistant"
          ? { status: { type: "complete", reason: "stop" } as const }
          : {}),
      });
    }
  }
  return restored;
}

function buildContentParts(
  text: string,
  toolCalls: PendingToolCall[],
  resolvedResults?: Map<string, { result: unknown; isError?: boolean }>,
): ThreadAssistantMessagePart[] {
  const parts: ThreadAssistantMessagePart[] = [];
  if (text.length > 0) {
    parts.push({ type: "text", text });
  }
  for (const tc of toolCalls) {
    const resolved = resolvedResults?.get(tc.id);
    parts.push({
      type: "tool-call",
      toolCallId: tc.id,
      toolName: tc.name,
      args: safeParseJsonObject(tc.argumentsText),
      argsText: tc.argumentsText,
      ...(resolved !== undefined
        ? { result: resolved.result, isError: resolved.isError }
        : {}),
    });
  }
  return parts;
}

async function streamOpenAISSE(
  endpoint: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
  abortSignal: AbortSignal,
): Promise<
  AsyncGenerator<
    { text: string; toolCalls: PendingToolCall[]; finishReason: string | null },
    void
  >
> {
  type QueueItem =
    | {
        type: "update";
        text: string;
        toolCalls: PendingToolCall[];
        finishReason: string | null;
      }
    | { type: "done" }
    | { type: "error"; error: Error };

  const queue: QueueItem[] = [];
  let notify: (() => void) | null = null;
  let closed = false;

  const push = (item: QueueItem) => {
    queue.push(item);
    if (notify) {
      const fn = notify;
      notify = null;
      fn();
    }
  };

  let accText = "";
  const toolCallMap = new Map<number, PendingToolCall>();
  let finishReason: string | null = null;

  const es = new EventSource(endpoint, {
    headers,
    method: "POST",
    pollingInterval: 0,
    body: JSON.stringify(body),
  });

  const cleanup = () => {
    if (closed) return;
    closed = true;
    try {
      es.close();
    } catch {
      // ignore close errors
    }
  };

  const onAbort = () => {
    cleanup();
    const err = new Error("Aborted");
    err.name = "AbortError";
    push({ type: "error", error: err });
  };

  if (abortSignal.aborted) {
    cleanup();
    const err = new Error("Aborted");
    err.name = "AbortError";
    throw err;
  }
  abortSignal.addEventListener("abort", onAbort, { once: true });

  es.addEventListener("message", (event: any) => {
    const raw = event?.data;
    if (!raw) return;
    if (raw === "[DONE]") {
      cleanup();
      push({ type: "done" });
      return;
    }

    let chunk: any;
    try {
      chunk = JSON.parse(raw);
    } catch {
      return;
    }

    if (chunk?.error) {
      cleanup();
      push({
        type: "error",
        error: new Error(
          typeof chunk.error === "string"
            ? chunk.error
            : chunk.error?.message || "Upstream error",
        ),
      });
      return;
    }

    const choice = chunk?.choices?.[0];
    if (!choice) return;

    const delta = choice.delta;
    if (typeof delta?.content === "string" && delta.content.length > 0) {
      accText += delta.content;
    }

    if (Array.isArray(delta?.tool_calls)) {
      for (const tc of delta.tool_calls) {
        const idx = typeof tc.index === "number" ? tc.index : 0;
        const existing = toolCallMap.get(idx) ?? {
          id: tc.id || `call_${Date.now()}_${idx}`,
          name: "",
          argumentsText: "",
        };
        if (tc.id) existing.id = tc.id;
        if (tc.function?.name) existing.name += tc.function.name;
        if (tc.function?.arguments) {
          existing.argumentsText += tc.function.arguments;
        }
        toolCallMap.set(idx, existing);
      }
    }

    if (choice.finish_reason) {
      finishReason = choice.finish_reason;
    }

    const toolCalls = Array.from(toolCallMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([, v]) => ({ ...v }));

    push({
      type: "update",
      text: accText,
      toolCalls,
      finishReason,
    });

    if (finishReason === "stop" || finishReason === "tool_calls") {
      cleanup();
      push({ type: "done" });
    }
  });

  es.addEventListener("error", (event: any) => {
    cleanup();
    const message =
      event?.message || event?.error?.message || "Connection error";
    push({ type: "error", error: new Error(message) });
  });

  async function* iterate() {
    try {
      while (true) {
        while (queue.length === 0) {
          await new Promise<void>((resolve) => {
            notify = resolve;
          });
        }
        const next = queue.shift()!;
        if (next.type === "error") throw next.error;
        if (next.type === "done") break;
        yield {
          text: next.text,
          toolCalls: next.toolCalls,
          finishReason: next.finishReason,
        };
      }
    } finally {
      abortSignal.removeEventListener("abort", onAbort);
      cleanup();
    }
  }

  return iterate();
}

/**
 * Builds an official `@assistant-ui/react-native` `ChatModelAdapter` for
 * LookAI's Supabase Edge Functions (`style-chat` / `openai-proxy`) with:
 * - Real-time SSE token streaming (`react-native-sse`)
 * - Token-budgeted history via `prepareMessages`
 * - Automatic execution of registered `assistant-ui` tools (`useAssistantTool`)
 * - Human-in-the-loop pause support (`humanToolNames`)
 */
export function createOpenAIStreamingAdapter(
  options: OpenAIStreamingAdapterOptions,
): ChatModelAdapter {
  const humanSet = new Set(options.humanToolNames ?? []);
  const shouldStream = options.stream ?? true;

  return {
    async *run({ messages, abortSignal, context }): AsyncGenerator<ChatModelRunResult, void> {
      const token = await options.getAuthToken();
      const openAiTools = toOpenAITools(context.tools as Record<string, any>);
      const openAiMessages = toOpenAIMessages(
        messages,
        context.system,
        options.prepare,
      );

      if (options.transformLastUserText) {
        for (let i = openAiMessages.length - 1; i >= 0; i--) {
          if (openAiMessages[i]?.role === "user") {
            const cur = String(openAiMessages[i].content ?? "");
            openAiMessages[i] = {
              ...openAiMessages[i],
              content: options.transformLastUserText(cur),
            };
            break;
          }
        }
      }

      const userLocation = options.getUserLocation?.() ?? null;
      const rawBody: Record<string, unknown> = {
        model: options.model ?? "gpt-4o-mini",
        stream: shouldStream,
        messages: openAiMessages,
        ...(openAiTools ? { tools: openAiTools } : {}),
        ...(userLocation ? { userLocation } : {}),
        ...(options.extraBody ?? {}),
      };
      const body = options.buildBody ? options.buildBody(rawBody) : rawBody;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      let finalText = "";
      let finalToolCalls: PendingToolCall[] = [];
      let finishReason: string | null = null;

      if (shouldStream) {
        const stream = await streamOpenAISSE(
          options.endpoint,
          headers,
          body,
          abortSignal,
        );
        for await (const snapshot of stream) {
          finalText = snapshot.text;
          finalToolCalls = snapshot.toolCalls;
          finishReason = snapshot.finishReason;

          if (finalText.length > 0 && finalToolCalls.length === 0) {
            yield {
              content: [{ type: "text", text: finalText }],
            };
          }
        }
      } else {
        const res = await fetch(options.endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: abortSignal,
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(
            errText || `Chat endpoint returned ${res.status}`,
          );
        }
        const json = await res.json();
        const choice = json?.choices?.[0];
        const msg = choice?.message;
        finalText = typeof msg?.content === "string" ? msg.content : "";
        finishReason = choice?.finish_reason ?? "stop";
        if (Array.isArray(msg?.tool_calls)) {
          finalToolCalls = msg.tool_calls.map((tc: any, idx: number) => ({
            id: tc.id || `call_${Date.now()}_${idx}`,
            name: tc.function?.name || "",
            argumentsText: tc.function?.arguments || "{}",
          }));
        }
      }

      if (finalToolCalls.length === 0) {
        options.onSuccess?.();
        yield {
          content: finalText ? [{ type: "text", text: finalText }] : [],
          status: { type: "complete", reason: "stop" },
        };
        return;
      }

      // 1. Yield pending tool-calls immediately so tool UI cards render skeletons.
      yield {
        content: buildContentParts(finalText, finalToolCalls),
        status: { type: "requires-action", reason: "tool-calls" },
      };

      // 2. Execute registered client tools (skip human-in-the-loop tools).
      const resolvedResults = new Map<
        string,
        { result: unknown; isError?: boolean }
      >();
      const registeredTools = (context.tools ?? {}) as Record<string, any>;
      let hasHumanPause = false;

      for (const tc of finalToolCalls) {
        if (humanSet.has(tc.name)) {
          hasHumanPause = true;
          continue;
        }
        const toolDef = registeredTools[tc.name];
        if (!toolDef) {
          resolvedResults.set(tc.id, {
            result: { error: `Unknown tool: ${tc.name}` },
            isError: true,
          });
          continue;
        }

        const parsedArgs = safeParseJsonObject(tc.argumentsText);
        if (typeof toolDef.execute === "function") {
          try {
            const result = await toolDef.execute(parsedArgs, {
              toolCallId: tc.id,
              abortSignal,
              human: () => new Promise(() => {}),
            });
            resolvedResults.set(tc.id, { result });
          } catch (err) {
            resolvedResults.set(tc.id, {
              result: {
                error: err instanceof Error ? err.message : "Tool execution failed",
              },
              isError: true,
            });
          }
        } else {
          resolvedResults.set(tc.id, { result: parsedArgs });
        }
      }

      if (!hasHumanPause) {
        options.onSuccess?.();
      }

      // 3. Yield tool results with `requires-action` so LocalThreadRuntimeCore's
      // `shouldContinue` either pauses (HITL) or runs the next model roundtrip.
      yield {
        content: buildContentParts(finalText, finalToolCalls, resolvedResults),
        status: {
          type: "requires-action",
          reason: finishReason === "tool_calls" ? "tool-calls" : "tool-calls",
        },
      };
    },
  };
}
