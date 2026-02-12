"use client";

import { motion } from "framer-motion";
import type { AgentTemplate, PermissionOption } from "../lib/types";

type AgentFormProps = {
  agentName: string;
  templateId: string;
  availableTemplates: AgentTemplate[];
  permissions: string[];
  advancedMode: boolean;
  isLoadingTemplates: boolean;
  isLaunching: boolean;
  statusMessage: string | null;
  errorMessage: string | null;
  dangerousSelectedCount: number;
  onAgentNameChange: (value: string) => void;
  onTemplateChange: (templateId: string) => void;
  onTogglePermission: (permissionId: string) => void;
  onAdvancedModeChange: (value: boolean) => void;
  onLaunch: () => void;
  selectedTemplate: AgentTemplate;
  permissionCatalog: PermissionOption[];
};

export function AgentForm(props: AgentFormProps) {
  return (
    <motion.section
      className="card p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <div className="mb-6">
        <h1 className="mt-0 text-2xl font-bold tracking-tight">New Agent</h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure and launch an AI agent with safe defaults.
        </p>
      </div>

      <div className="grid gap-5">
        <label className="grid gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Agent name</span>
          <input
            className="w-full rounded-xl border border-red-400/20 bg-black/40 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500"
            value={props.agentName}
            onChange={(event) => props.onAgentNameChange(event.target.value)}
            placeholder="My Research Assistant"
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Template</span>
          <select
            className="w-full appearance-none rounded-xl border border-red-400/20 bg-black/40 px-4 py-3 text-sm text-slate-100"
            value={props.templateId}
            onChange={(event) => props.onTemplateChange(event.target.value)}
          >
            {props.availableTemplates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {props.isLoadingTemplates ? (
        <p className="mb-0 mt-3 text-xs text-slate-500">Loading templates...</p>
      ) : null}

      <div className="mt-5 rounded-xl border border-red-400/10 bg-red-500/5 px-4 py-3">
        <p className="m-0 text-sm font-semibold text-slate-200">{props.selectedTemplate.name}</p>
        <p className="m-0 mt-1 text-xs leading-relaxed text-slate-400">{props.selectedTemplate.description}</p>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">Permissions</h2>
        <div className="grid gap-2">
          {props.permissionCatalog.map((permission) => {
            const enabled = props.permissions.includes(permission.id);
            return (
              <button
                key={permission.id}
                type="button"
                onClick={() => props.onTogglePermission(permission.id)}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm ${
                  enabled
                    ? "border-red-500/60 bg-red-500/15 text-white"
                    : "border-slate-700/50 bg-transparent text-slate-300 hover:border-slate-600/60 hover:bg-white/[0.03]"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-md border text-xs ${
                      enabled
                        ? "border-red-400 bg-red-500 text-white"
                        : "border-slate-600 bg-transparent"
                    }`}
                  >
                    {enabled ? "\u2713" : ""}
                  </div>
                  <span>{permission.label}</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    permission.risky
                      ? "bg-amber-500/15 text-amber-400"
                      : "bg-slate-700/40 text-slate-400"
                  }`}
                >
                  {permission.risky ? "advanced" : "safe"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <label
        className={`mt-5 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
          props.dangerousSelectedCount > 0
            ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
            : "border-slate-700/40 text-slate-400"
        }`}
      >
        <input
          type="checkbox"
          checked={props.advancedMode}
          onChange={(event) => props.onAdvancedModeChange(event.target.checked)}
          className="h-4 w-4 accent-red-500"
        />
        <span>Enable Advanced Mode</span>
        {props.dangerousSelectedCount > 0 ? (
          <span className="ml-auto text-xs text-amber-400">Required for {props.dangerousSelectedCount} selected</span>
        ) : null}
      </label>

      {props.statusMessage ? (
        <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5">
          <p className="m-0 text-sm text-emerald-300">{props.statusMessage}</p>
        </div>
      ) : null}
      {props.errorMessage ? (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5">
          <p className="m-0 text-sm text-red-300">{props.errorMessage}</p>
        </div>
      ) : null}

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={props.onLaunch}
        disabled={props.isLaunching}
        className="mt-5 w-full cursor-pointer rounded-2xl border-none bg-gradient-to-r from-red-500 to-rose-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-500/20 hover:shadow-red-500/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.isLaunching ? (
          <span className="flex items-center justify-center gap-2">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Launching...
          </span>
        ) : (
          "Launch Agent"
        )}
      </motion.button>
    </motion.section>
  );
}
