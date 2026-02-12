export type {
  Agent,
  AgentLog,
  AgentStatus,
  AgentTemplate,
  PermissionOption
} from "@openclaw-studio/types";

export type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};
