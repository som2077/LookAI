import React from "react";

/**
 * useStreamingCaret — derives `{ lastAssistantId, isLastAssistantStreaming }`
 * from a `messages[]` array (compatible with `@assistant-ui/react-native`
 * `ThreadMessage[]` and legacy chat arrays) and an `isStreaming` flag.
 */
export function useStreamingCaret(
  messages: readonly any[],
  isStreaming: boolean,
): { lastAssistantId: number; isLastAssistantStreaming: boolean } {
  let lastAssistantId = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m && !React.isValidElement(m) && m.role === "assistant") {
      lastAssistantId = i;
      break;
    }
  }
  const isLastAssistantStreaming =
    isStreaming && lastAssistantId === messages.length - 1;

  return { lastAssistantId, isLastAssistantStreaming };
}
