"use client";

import { useState } from "react";
import type { AgentLog } from "../lib/types";

type AuditLogViewerProps = {
  logs: AgentLog[];
};

const eventColors: Record<string, string> = {
  agent_created: "bg-emerald-500/15 text-emerald-400",
  status_change: "bg-blue-500/15 text-blue-400",
  chat_prompt: "bg-slate-600/30 text-slate-300",
  chat_response: "bg-red-500/10 text-red-300",
  chat_error: "bg-amber-500/15 text-amber-400",
  stop_requested: "bg-slate-500/20 text-slate-400"
};

export function AuditLogViewer(props: AuditLogViewerProps) {
  const [expanded, setExpanded] = useState(false);
  const displayLogs = expanded ? props.logs : props.logs.slice(-5);

  return (
    <section className="card mt-4 overflow-hidden">
      <div className="flex items-center justify-between border-b border-red-400/10 px-6 py-4">
        <div>
          <h2 className="m-0 text-lg font-bold tracking-tight">Audit Log</h2>
          <p className="m-0 mt-0.5 text-xs text-slate-500">{props.logs.length} event{props.logs.length !== 1 ? "s" : ""}</p>
        </div>
        {props.logs.length > 5 ? (
          <button
            onClick={() => setExpanded((prev) => !prev)}
            className="cursor-pointer rounded-lg border-none bg-slate-700/40 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700/60"
          >
            {expanded ? "Show less" : "Show all"}
          </button>
        ) : null}
      </div>

      <div className="px-6 py-3">
        {displayLogs.map((log) => (
          <div key={log.id} className="flex gap-3 border-b border-slate-700/30 py-3 last:border-b-0">
            <div className="mt-0.5 flex flex-col items-center">
              <div className="h-2 w-2 rounded-full bg-red-400/40" />
              <div className="w-px flex-1 bg-slate-700/30" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    eventColors[log.eventType] ?? "bg-slate-700/30 text-slate-400"
                  }`}
                >
                  {log.eventType.replace(/_/g, " ")}
                </span>
                <span className="text-[10px] text-slate-500">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="m-0 mt-1 text-xs leading-relaxed text-slate-400">{log.message}</p>
            </div>
          </div>
        ))}
        {props.logs.length === 0 ? (
          <div className="py-6 text-center">
            <p className="m-0 text-sm text-slate-500">No events yet.</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
