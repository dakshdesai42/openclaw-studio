export const agentStatuses = ["created", "starting", "running", "error", "stopped"] as const;

export type AgentStatus = (typeof agentStatuses)[number];

export type Agent = {
  id: string;
  userId: string;
  name: string;
  templateId: string;
  permissions: string[];
  advancedMode: boolean;
  status: AgentStatus;
  statusReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AgentLog = {
  id: number;
  agentId: string;
  eventType: string;
  message: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type AgentTemplate = {
  id: string;
  name: string;
  description: string;
  defaultPermissions: string[];
};

export type PermissionOption = {
  id: string;
  label: string;
  risky: boolean;
};
