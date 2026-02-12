"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AuditLogViewer } from "../../../components/AuditLogViewer";
import { ChatPanel } from "../../../components/ChatPanel";
import { apiFetch, apiHeaders } from "../../../lib/api";
import { statusColor } from "../../../lib/constants";
import type { Agent, AgentLog, ChatMessage } from "../../../lib/types";

const statusLabel: Record<string, string> = {
  created: "Created",
  starting: "Starting",
  running: "Running",
  error: "Error",
  stopped: "Stopped"
};

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>();
  const agentId = params.id;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [prompt, setPrompt] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [gatewayOfflineMessage, setGatewayOfflineMessage] = useState<string | null>(null);

  const loadAgent = useCallback(async () => {
    try {
      const response = await apiFetch(`/v1/agents/${agentId}`);
      if (!response.ok) {
        throw new Error("Failed to load agent detail");
      }

      const payload = (await response.json()) as { agent: Agent; logs: AgentLog[] };
      setAgent(payload.agent);
      setLogs(payload.logs);
      setErrorMessage(null);
      if (payload.agent.status === "running" || payload.agent.status === "starting") {
        setGatewayOfflineMessage(null);
      }
    } catch {
      setErrorMessage("Could not load this agent.");
    }
  }, [agentId]);

  useEffect(() => {
    if (!agentId) {
      return;
    }
    void loadAgent();
  }, [agentId, loadAgent]);

  const shouldPoll = !agent || agent.status === "created" || agent.status === "starting";

  useEffect(() => {
    if (!agentId || !shouldPoll) {
      return;
    }

    const interval = setInterval(() => {
      void loadAgent();
    }, 2500);

    return () => clearInterval(interval);
  }, [agentId, shouldPoll, loadAgent]);

  const chatFromLogs = useMemo(() => {
    return logs
      .filter((log) => log.eventType === "chat_prompt" || log.eventType === "chat_response")
      .map((log) => {
        const role = log.eventType === "chat_prompt" ? "user" : "assistant";
        const text = role === "user" ? String(log.metadata?.prompt ?? "") : String(log.metadata?.response ?? "");
        return { role, text } as ChatMessage;
      })
      .filter((message) => message.text.length > 0);
  }, [logs]);

  const effectiveChat = chatMessages.length > 0 ? chatMessages : chatFromLogs;

  const sendPrompt = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || !agent) {
      return;
    }

    setIsSending(true);
    setErrorMessage(null);
    try {
      const response = await apiFetch(`/v1/agents/${agent.id}/chat`, {
        method: "POST",
        headers: await apiHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prompt: trimmed })
      });

      const payload = (await response.json()) as {
        error?: string;
        response?: string;
        source?: string;
      };

      if (!response.ok) {
        if (response.status === 503 && payload.source === "gateway_error") {
          setGatewayOfflineMessage("Agent is offline. The gateway couldn't be reached.");
          setErrorMessage(payload.error ?? "Gateway unavailable.");
          return;
        }

        setErrorMessage(payload.error ?? "Chat request failed.");
        return;
      }

      setGatewayOfflineMessage(null);
      setChatMessages((prev) => [
        ...prev,
        { role: "user", text: trimmed },
        { role: "assistant", text: payload.response ?? "" }
      ]);
      setPrompt("");
      await loadAgent();
    } catch {
      setErrorMessage("Could not send message to API.");
    } finally {
      setIsSending(false);
    }
  };

  const stopAgent = async () => {
    if (!agent) {
      return;
    }

    try {
      const response = await apiFetch(`/v1/agents/${agent.id}/stop`, { method: "POST" });
      if (!response.ok) {
        throw new Error("Stop failed");
      }
      await loadAgent();
    } catch {
      setErrorMessage("Could not request stop.");
    }
  };

  const chatDisabled = agent?.status === "error" || agent?.status === "stopped";

  return (
    <main>
      <section className="card animate-fade-in overflow-hidden">
        <div className="border-b border-red-400/10 px-6 py-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 no-underline hover:text-red-300">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to agents
          </Link>
        </div>

        {agent ? (
          <div className="px-6 py-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="m-0 text-xl font-bold tracking-tight">{agent.name}</h1>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      agent.status === "running" ? "animate-pulse-glow" : ""
                    }`}
                    style={{ backgroundColor: statusColor[agent.status] }}
                  />
                  <span
                    className="text-sm font-semibold"
                    style={{ color: statusColor[agent.status] }}
                  >
                    {statusLabel[agent.status] ?? agent.status}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  void stopAgent();
                }}
                className="shrink-0 cursor-pointer rounded-xl border border-slate-600/50 bg-transparent px-4 py-2 text-xs font-medium text-slate-300 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300"
              >
                Stop Agent
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-700/40 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                {agent.templateId}
              </span>
              <span className="text-[10px] text-slate-500">|</span>
              <span className="text-[10px] text-slate-500">
                Advanced: {agent.advancedMode ? "On" : "Off"}
              </span>
            </div>

            {agent.statusReason ? (
              <div className="mt-3 rounded-lg border border-slate-700/40 bg-slate-800/30 px-3 py-2">
                <p className="m-0 text-xs text-slate-400">{agent.statusReason}</p>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-1.5">
              {agent.permissions.map((permission) => (
                <span
                  key={permission}
                  className="rounded-full border border-red-400/15 bg-red-500/5 px-2.5 py-1 text-[10px] font-medium text-slate-300"
                >
                  {permission}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center px-6 py-12">
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-600 border-t-red-400" />
              Loading agent...
            </div>
          </div>
        )}
      </section>

      <ChatPanel
        messages={effectiveChat}
        prompt={prompt}
        isSending={isSending}
        errorMessage={errorMessage}
        gatewayOfflineMessage={gatewayOfflineMessage}
        chatDisabled={Boolean(chatDisabled)}
        onPromptChange={setPrompt}
        onSend={() => {
          void sendPrompt();
        }}
        onRetryGateway={() => {
          void loadAgent();
        }}
      />

      <AuditLogViewer logs={logs} />
    </main>
  );
}
