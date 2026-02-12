"use client";

import Link from "next/link";
import { statusColor } from "../lib/constants";
import type { Agent } from "../lib/types";

type AgentListProps = {
  agents: Agent[];
  isLoadingAgents: boolean;
};

const statusLabel: Record<string, string> = {
  created: "Created",
  starting: "Starting",
  running: "Running",
  error: "Error",
  stopped: "Stopped"
};

export function AgentList(props: AgentListProps) {
  return (
    <section className="card mt-4 p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="m-0 text-lg font-bold tracking-tight">Your Agents</h2>
        <span className="rounded-full bg-slate-700/50 px-2.5 py-0.5 text-xs font-medium text-slate-300">
          {props.isLoadingAgents ? "..." : props.agents.length}
        </span>
      </div>

      <div className="grid gap-3">
        {props.agents.map((agent, index) => (
          <Link
            key={agent.id}
            href={`/agents/${agent.id}`}
            className="animate-fade-in group rounded-2xl border border-red-400/10 bg-white/[0.02] p-4 text-inherit no-underline hover:border-red-400/25 hover:bg-white/[0.05]"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <div className="flex items-center justify-between">
              <strong className="text-sm">{agent.name}</strong>
              <span className="flex items-center gap-1.5">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    agent.status === "running" ? "animate-pulse-glow" : ""
                  }`}
                  style={{ backgroundColor: statusColor[agent.status] }}
                />
                <span
                  className="text-xs font-semibold"
                  style={{ color: statusColor[agent.status] }}
                >
                  {statusLabel[agent.status] ?? agent.status}
                </span>
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="rounded-md bg-slate-700/40 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                {agent.templateId}
              </span>
              <span className="text-[10px] text-slate-500">
                {agent.permissions.length} permission{agent.permissions.length !== 1 ? "s" : ""}
              </span>
            </div>
          </Link>
        ))}

        {props.agents.length === 0 && !props.isLoadingAgents ? (
          <div className="py-8 text-center">
            <p className="m-0 text-sm text-slate-500">No agents yet. Create your first one above.</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
