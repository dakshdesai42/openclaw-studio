import { addAgentLog, getAgentById, listAgentLogs, updateAgentStatus } from "./db.js";
import type { Agent, AgentLog } from "./models.js";

function resolveGatewayHttpBaseUrl() {
  const raw = process.env.OPENCLAW_GATEWAY_URL?.trim() || "http://localhost:18789";
  if (raw.startsWith("ws://")) {
    return `http://${raw.slice("ws://".length)}`;
  }
  if (raw.startsWith("wss://")) {
    return `https://${raw.slice("wss://".length)}`;
  }
  return raw;
}

async function probeGatewayReadiness(agent: Agent): Promise<{ ok: true } | { ok: false; reason: string }> {
  const token = process.env.OPENCLAW_GATEWAY_TOKEN?.trim();
  if (!token) {
    return { ok: false, reason: "OPENCLAW_GATEWAY_TOKEN is not configured." };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${resolveGatewayHttpBaseUrl()}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        model: agent.id,
        stream: false,
        user: `${agent.id}:provision`,
        messages: [{ role: "user", content: "health-check" }]
      }),
      signal: controller.signal
    });

    const payload = (await response.json().catch(() => null)) as
      | {
          error?: { message?: string };
        }
      | null;

    if (!response.ok) {
      return {
        ok: false,
        reason: payload?.error?.message ?? `Gateway readiness failed with status ${response.status}`
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "Gateway readiness probe failed."
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function provisionAgentLifecycle(agentId: string) {
  const agent = await getAgentById(agentId);
  if (!agent) {
    return;
  }

  await updateAgentStatus(agentId, "starting", "Provisioning runtime sandbox");
  await addAgentLog(agentId, "status_change", "Agent status changed to starting", {
    status: "starting"
  });

  const probe = await probeGatewayReadiness(agent);
  if (!probe.ok) {
    await updateAgentStatus(agentId, "error", probe.reason);
    await addAgentLog(agentId, "status_change", "Agent status changed to error", {
      status: "error",
      reason: probe.reason
    });
    return;
  }

  await updateAgentStatus(agentId, "running", "Runtime available");
  await addAgentLog(agentId, "status_change", "Agent status changed to running", {
    status: "running"
  });
}

export async function stopAgentLifecycle(agentId: string) {
  const agent = await getAgentById(agentId);
  if (!agent) {
    return;
  }

  await updateAgentStatus(agentId, "stopped", "Stopped by user request");
  await addAgentLog(agentId, "status_change", "Agent status changed to stopped", {
    status: "stopped"
  });
}

export function createMockChatResponse(agentName: string, templateId: string, prompt: string) {
  if (templateId === "research-agent") {
    return `Research Agent draft: I can help break down '${prompt.slice(0, 80)}' into findings and next steps.`;
  }

  return `${agentName}: I received your request: '${prompt.slice(0, 120)}'. I am ready to help.`;
}

type GatewayChatResult =
  | { ok: true; response: string }
  | { ok: false; error: string };

function buildGatewayMessages(logs: AgentLog[], prompt: string) {
  const conversation = logs
    .filter((log) => log.eventType === "chat_prompt" || log.eventType === "chat_response")
    .map((log) => {
      if (log.eventType === "chat_prompt") {
        return {
          role: "user" as const,
          content: String(log.metadata?.prompt ?? "").trim()
        };
      }
      return {
        role: "assistant" as const,
        content: String(log.metadata?.response ?? "").trim()
      };
    })
    .filter((entry) => entry.content.length > 0);

  const recentConversation = conversation.slice(-16);
  return [...recentConversation, { role: "user" as const, content: prompt }];
}

async function callGatewayChatCompletion(
  agent: Agent,
  prompt: string,
  logs: AgentLog[]
): Promise<GatewayChatResult> {
  const token = process.env.OPENCLAW_GATEWAY_TOKEN?.trim();
  if (!token) {
    return { ok: false, error: "OPENCLAW_GATEWAY_TOKEN is not set." };
  }

  const baseUrl = resolveGatewayHttpBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        model: agent.id,
        stream: false,
        user: agent.id,
        messages: buildGatewayMessages(logs, prompt)
      }),
      signal: controller.signal
    });

    const payload = (await response.json().catch(() => null)) as
      | {
          choices?: Array<{
            message?: {
              content?: unknown;
            };
          }>;
          error?: { message?: string };
        }
      | null;

    if (!response.ok) {
      const message = payload?.error?.message ?? `Gateway returned status ${response.status}`;
      return { ok: false, error: message };
    }

    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim().length === 0) {
      return { ok: false, error: "Gateway returned empty chat content." };
    }

    return { ok: true, response: content };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gateway request failed."
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function createAgentChatResponse(agent: Agent, prompt: string) {
  const logs = await listAgentLogs(agent.id);
  const gateway = await callGatewayChatCompletion(agent, prompt, logs);
  if (gateway.ok) {
    return {
      response: gateway.response,
      source: "gateway" as const
    };
  }

  if (process.env.ALLOW_MOCK_CHAT_FALLBACK === "1") {
    return {
      response: createMockChatResponse(agent.name, agent.templateId, prompt),
      source: "mock" as const,
      fallbackReason: gateway.error
    };
  }

  return {
    source: "gateway_error" as const,
    error: gateway.error
  };
}
