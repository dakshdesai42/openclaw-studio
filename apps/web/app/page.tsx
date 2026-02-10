"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";

type Template = {
  id: string;
  name: string;
  description: string;
  defaultPermissions: string[];
};

const templates: Template[] = [
  {
    id: "inbox-summarizer",
    name: "Inbox Summarizer",
    description: "Summarize email threads and draft safe replies.",
    defaultPermissions: ["read_emails", "draft_replies", "send_notifications"]
  },
  {
    id: "study-assistant",
    name: "Study Assistant",
    description: "Build focused study plans and topic reviews.",
    defaultPermissions: ["web_search", "send_notifications"]
  },
  {
    id: "daily-planner",
    name: "Daily Planner",
    description: "Organize priorities and create day plans.",
    defaultPermissions: ["calendar_read", "calendar_write", "send_notifications"]
  }
];

const permissionCatalog = [
  { id: "read_emails", label: "Read emails", risky: false },
  { id: "draft_replies", label: "Draft replies", risky: false },
  { id: "calendar_read", label: "Access calendar", risky: false },
  { id: "calendar_write", label: "Edit calendar", risky: true },
  { id: "web_search", label: "Search web", risky: false },
  { id: "send_notifications", label: "Send notifications", risky: false }
];

export default function Home() {
  const [agentName, setAgentName] = useState("My Agent");
  const [templateId, setTemplateId] = useState(templates[0].id);
  const selected = useMemo(
    () => templates.find((item) => item.id === templateId) ?? templates[0],
    [templateId]
  );

  const [permissions, setPermissions] = useState<string[]>(selected.defaultPermissions);

  const togglePermission = (id: string) => {
    setPermissions((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  return (
    <main>
      <motion.section
        className="card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        style={{ padding: "1.25rem" }}
      >
        <h1 style={{ marginTop: 0, fontSize: "1.7rem" }}>OpenClaw Studio</h1>
        <p style={{ color: "var(--muted)", marginTop: "0.3rem" }}>
          Create a mobile-first AI agent with safe defaults in under a minute.
        </p>

        <div style={{ display: "grid", gap: "0.9rem", marginTop: "1.2rem" }}>
          <label>
            <span>Agent name</span>
            <input
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label>
            <span>Template</span>
            <select
              value={templateId}
              onChange={(e) => {
                const nextId = e.target.value;
                setTemplateId(nextId);
                const next = templates.find((t) => t.id === nextId) ?? templates[0];
                setPermissions(next.defaultPermissions);
              }}
              style={inputStyle}
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ marginTop: "1rem" }}>
          <strong>{selected.name}</strong>
          <p style={{ marginTop: "0.2rem", color: "var(--muted)" }}>{selected.description}</p>
        </div>

        <section style={{ marginTop: "1rem" }}>
          <h2 style={{ fontSize: "1rem" }}>Permissions</h2>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {permissionCatalog.map((perm) => {
              const enabled = permissions.includes(perm.id);
              return (
                <button
                  key={perm.id}
                  type="button"
                  onClick={() => togglePermission(perm.id)}
                  style={{
                    ...permissionButton,
                    borderColor: enabled ? "#22c55e" : "rgba(148,163,184,.4)",
                    background: enabled ? "rgba(34,197,94,.15)" : "transparent"
                  }}
                >
                  <span>{perm.label}</span>
                  <small style={{ color: perm.risky ? "#f59e0b" : "#94a3b8" }}>
                    {perm.risky ? "advanced" : "safe"}
                  </small>
                </button>
              );
            })}
          </div>
        </section>

        <motion.button
          whileTap={{ scale: 0.98 }}
          style={launchButton}
          onClick={() => {
            window.alert(
              `Launching ${agentName} with ${selected.name} template and ${permissions.length} permissions.`
            );
          }}
        >
          Launch Agent
        </motion.button>
      </motion.section>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  marginTop: "0.4rem",
  width: "100%",
  background: "rgba(2,6,23,.65)",
  color: "#e2e8f0",
  border: "1px solid rgba(148,163,184,.45)",
  borderRadius: "10px",
  padding: "0.7rem"
};

const permissionButton: React.CSSProperties = {
  width: "100%",
  textAlign: "left",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  border: "1px solid",
  borderRadius: "12px",
  color: "#e2e8f0",
  padding: "0.7rem 0.9rem"
};

const launchButton: React.CSSProperties = {
  marginTop: "1.2rem",
  width: "100%",
  border: "none",
  borderRadius: "12px",
  padding: "0.85rem 1rem",
  fontWeight: 700,
  color: "#052e16",
  background: "linear-gradient(90deg, #86efac, #34d399)",
  cursor: "pointer"
};
