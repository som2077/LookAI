import { StyleChatExperience } from "@/features/chat/ui/StyleChatExperience";
import { SwipeTabWrapper } from "@/shared/ui/navigation/SwipeTabWrapper";
import React from "react";

export default function StyleChatTabScreen() {
  return (
    <SwipeTabWrapper tabIndex={2}>
      <StyleChatExperience isTab />
    </SwipeTabWrapper>
  );
}
