import type { AgentStatus, AgentTemplate, PermissionOption } from "./types";

export const fallbackTemplates: AgentTemplate[] = [
  {
    id: "inbox-summarizer",
    name: "Inbox Summarizer",
    description: "Summarize email threads and draft safe replies.",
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
    description: "Organize priorities and create day plans.",
    defaultPermissions: ["calendar_read", "calendar_write", "send_notifications"]
  }
];

export const permissionCatalog: PermissionOption[] = [
  { id: "read_emails", label: "Read emails", risky: false },
  { id: "draft_replies", label: "Draft replies", risky: false },
  { id: "calendar_read", label: "Access calendar", risky: false },
  { id: "calendar_write", label: "Edit calendar", risky: true },
  { id: "web_search", label: "Search web", risky: false },
  { id: "send_notifications", label: "Send notifications", risky: false }
];

export const dangerousPermissionIds = new Set(
  permissionCatalog.filter((permission) => permission.risky).map((permission) => permission.id)
);

export const statusColor: Record<AgentStatus, string> = {
  created: "#fecdd3",
  starting: "#fbbf24",
  running: "#fda4af",
  error: "#fca5a5",
  stopped: "#cbd5e1"
};
