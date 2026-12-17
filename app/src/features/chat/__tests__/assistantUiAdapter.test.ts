import { z } from "zod";
import {
  createOpenAIStreamingAdapter,
  serializeThreadMessagesForHistory,
  toInitialThreadMessages,
  toOpenAIMessages,
  toOpenAITools,
} from "../model/assistantUiAdapter";

const mockListeners: Record<string, ((ev: any) => void)[]> = {};
let lastRequestedBody: any = null;
let mockStreamEvents: { type: string; data?: string; message?: string }[] = [];

jest.mock("react-native-sse", () => {
  return jest.fn().mockImplementation((_url: string, opts: any) => {
    lastRequestedBody = opts?.body ? JSON.parse(opts.body) : null;
    for (const k of Object.keys(mockListeners)) delete mockListeners[k];

    const instance = {
      addEventListener: (name: string, fn: (ev: any) => void) => {
        mockListeners[name] = mockListeners[name] ?? [];
        mockListeners[name].push(fn);
      },
      close: jest.fn(),
    };

    setTimeout(() => {
      for (const ev of mockStreamEvents) {
        if (ev.type === "message") {
          for (const cb of mockListeners.message ?? []) {
            cb({ data: ev.data });
          }
        } else if (ev.type === "error") {
          for (const cb of mockListeners.error ?? []) {
            cb({ message: ev.message });
          }
        }
      }
    }, 5);

    return instance;
  });
});

describe("assistantUiAdapter", () => {
  beforeEach(() => {
    mockStreamEvents = [];
    lastRequestedBody = null;
  });

  it("converts assistant-ui Zod tools to OpenAI tool definitions without $schema", () => {
    const tools = toOpenAITools({
      show_weather: {
        description: "Show weather card",
        parameters: z.object({ city: z.string() }),
      },
    });

    expect(tools).toHaveLength(1);
    expect(tools?.[0]).toMatchObject({
      type: "function",
      function: {
        name: "show_weather",
        description: "Show weather card",
      },
    });
    expect((tools?.[0] as any).function.parameters.$schema).toBeUndefined();
    expect((tools?.[0] as any).function.parameters.properties.city.type).toBe(
      "string",
    );
  });

  it("converts ThreadMessage array into compacted OpenAI messages with system prompt", () => {
    const messages: any[] = [
      {
        id: "u1",
        role: "user",
        content: [{ type: "text", text: "What is the weather?" }],
        createdAt: new Date(),
      },
      {
        id: "a1",
        role: "assistant",
        content: [
          {
            type: "tool-call",
            toolCallId: "tc-1",
            toolName: "show_weather",
            args: { city: "Mumbai" },
            argsText: '{"city":"Mumbai"}',
            result: { temp: 30 },
          },
          { type: "text", text: "It is 30°C in Mumbai." },
        ],
        createdAt: new Date(),
      },
    ];

    const openAiMsgs = toOpenAIMessages(messages, "System instructions");
    expect(openAiMsgs[0]).toEqual({
      role: "system",
      content: "System instructions",
    });
    expect(openAiMsgs[1]).toEqual({
      role: "user",
      content: "What is the weather?",
    });
    // Folded tool exchange keeps tool call summary safely inside assistant message
    expect(openAiMsgs[2].role).toBe("assistant");
    expect(String(openAiMsgs[2].content)).toContain("show_weather");
  });

  it("round-trips assistant-ui messages and migrates legacy string history", () => {
    const threadMsgs: any[] = [
      {
        id: "u1",
        role: "user",
        content: [
          {
            type: "text",
            text: 'Style this\n<attached_context>{"garment":"Shirt"}</attached_context>',
          },
        ],
        createdAt: new Date("2026-12-17T00:00:00Z"),
      },
      {
        id: "a1",
        role: "assistant",
        content: [{ type: "text", text: "Pair it with navy trousers." }],
        status: { type: "complete", reason: "stop" },
        createdAt: new Date("2026-12-17T00:00:05Z"),
      },
    ];

    const serialized = serializeThreadMessagesForHistory(threadMsgs);
    expect(serialized).toHaveLength(2);
    expect((serialized[0].content[0] as any).text).toBe("Style this");

    const restored = toInitialThreadMessages([
      ...serialized,
      { role: "user", content: "Legacy message" },
    ]);
    expect(restored).toHaveLength(3);
    expect((restored[2].content[0] as any).text).toBe("Legacy message");
  });

  it("streams SSE text chunks and executes registered assistant-ui tools", async () => {
    const executeSpy = jest.fn().mockResolvedValue({ temperature: 28, city: "Delhi" });
    const onSuccess = jest.fn();

    mockStreamEvents = [
      {
        type: "message",
        data: JSON.stringify({
          choices: [
            {
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    id: "call_1",
                    function: { name: "show_weather", arguments: '{"city":' },
                  },
                ],
              },
            },
          ],
        }),
      },
      {
        type: "message",
        data: JSON.stringify({
          choices: [
            {
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    function: { arguments: '"Delhi"}' },
                  },
                ],
              },
              finish_reason: "tool_calls",
            },
          ],
        }),
      },
      { type: "message", data: "[DONE]" },
    ];

    const adapter = createOpenAIStreamingAdapter({
      endpoint: "https://example.supabase.co/functions/v1/style-chat",
      getAuthToken: () => "jwt-token",
      humanToolNames: ["show_date_picker"],
      transformLastUserText: (t) => `${t}\n<attached_context>{}</attached_context>`,
      onSuccess,
    });

    const controller = new AbortController();
    const runResult = adapter.run({
      messages: [
        {
          id: "u1",
          role: "user",
          content: [{ type: "text", text: "Weather?" }],
          attachments: [],
          metadata: { custom: {} },
          createdAt: new Date(),
        } as any,
      ],
      runConfig: {},
      abortSignal: controller.signal,
      context: {
        system: "Be brief.",
        tools: {
          show_weather: {
            description: "Show weather",
            parameters: z.object({ city: z.string() }),
            execute: executeSpy,
          },
        },
      } as any,
      unstable_getMessage: () => ({}) as any,
    });

    const yields: any[] = [];
    if (Symbol.asyncIterator in runResult) {
      for await (const chunk of runResult) {
        yields.push(chunk);
      }
    }

    expect(lastRequestedBody.messages[1].content).toContain("<attached_context>");
    expect(executeSpy).toHaveBeenCalledWith(
      { city: "Delhi" },
      expect.objectContaining({ toolCallId: "call_1" }),
    );
    expect(onSuccess).toHaveBeenCalledTimes(1);
    const finalYield = yields[yields.length - 1];
    expect(finalYield.status).toEqual({
      type: "requires-action",
      reason: "tool-calls",
    });
    expect(finalYield.content[0]).toMatchObject({
      type: "tool-call",
      toolName: "show_weather",
      result: { temperature: 28, city: "Delhi" },
    });
  });
});
