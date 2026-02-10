export type AgentTemplate = {
  id: string;
  name: string;
  description: string;
  defaultPermissions: string[];
};

export const templates: AgentTemplate[] = [
  {
    id: "inbox-summarizer",
    name: "Inbox Summarizer",
    description: "Summarize inbox threads and draft email responses.",
    defaultPermissions: ["read_emails", "draft_replies", "send_notifications"]
  },
  {
    id: "research-agent",
    name: "Research Agent",
    description: "Gather and summarize web information on a target topic.",
    defaultPermissions: ["web_search", "send_notifications"]
  },
  {
    id: "daily-planner",
    name: "Daily Planner",
    description: "Plan your day and manage calendar events.",
    defaultPermissions: ["calendar_read", "calendar_write", "send_notifications"]
  }
];

export const allPermissions = [
  "read_emails",
  "draft_replies",
  "calendar_read",
  "calendar_write",
  "web_search",
  "send_notifications"
] as const;

export const dangerousPermissions = new Set(["calendar_write"]);
