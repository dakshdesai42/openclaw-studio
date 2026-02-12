"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentForm } from "../components/AgentForm";
import { AgentList } from "../components/AgentList";
import { apiFetch, apiHeaders } from "../lib/api";
import { dangerousPermissionIds, fallbackTemplates, permissionCatalog } from "../lib/constants";
import type { Agent, AgentTemplate } from "../lib/types";

export default function Home() {
  const [agentName, setAgentName] = useState("My Agent");
  const [availableTemplates, setAvailableTemplates] = useState<AgentTemplate[]>(fallbackTemplates);
  const [templateId, setTemplateId] = useState(fallbackTemplates[0].id);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [permissions, setPermissions] = useState<string[]>(fallbackTemplates[0].defaultPermissions);

  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);

  const selected = useMemo(
    () => availableTemplates.find((item) => item.id === templateId) ?? availableTemplates[0],
    [availableTemplates, templateId]
  );

  const loadAgents = useCallback(async () => {
    try {
      const response = await apiFetch("/v1/agents");
      if (!response.ok) {
        throw new Error("Failed to load agents");
      }
      const payload = (await response.json()) as { agents: Agent[] };
      setAgents(payload.agents);
    } catch {
      setErrorMessage((current) => current ?? "Could not load agents from API.");
    } finally {
      setIsLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const response = await apiFetch("/v1/templates");
        if (!response.ok) {
          throw new Error("Template load failed");
        }

        const payload = (await response.json()) as { templates: AgentTemplate[] };
        if (payload.templates.length > 0) {
          setAvailableTemplates(payload.templates);
          setTemplateId(payload.templates[0].id);
          setPermissions(payload.templates[0].defaultPermissions);
        }
      } catch {
        setErrorMessage("Could not load templates from API. Using local fallback templates.");
      } finally {
        setIsLoadingTemplates(false);
      }
    };

    void loadTemplates();
    void loadAgents();
  }, [loadAgents]);

  const hasTransitionalAgents = agents.some(
    (agent) => agent.status === "created" || agent.status === "starting"
  );

  useEffect(() => {
    if (!hasTransitionalAgents) {
      return;
    }

    const interval = setInterval(() => {
      void loadAgents();
    }, 2500);

    return () => clearInterval(interval);
  }, [hasTransitionalAgents, loadAgents]);

  const launchAgent = async () => {
    setStatusMessage(null);
    setErrorMessage(null);

    const trimmedName = agentName.trim();
    if (trimmedName.length < 2) {
      setErrorMessage("Agent name must be at least 2 characters.");
      return;
    }
    if (permissions.length === 0) {
      setErrorMessage("Select at least one permission.");
      return;
    }

    setIsLaunching(true);
    try {
      const response = await apiFetch("/v1/agents", {
        method: "POST",
        headers: await apiHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          name: trimmedName,
          templateId: selected.id,
          permissions,
          advancedMode
        })
      });

      const payload = (await response.json()) as { error?: string; agent?: Agent };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Agent launch failed.");
        return;
      }

      setStatusMessage(`Agent created: ${payload.agent?.name ?? "unknown"}`);
      await loadAgents();
    } catch {
      setErrorMessage("Could not connect to API. Make sure backend is running on port 4000.");
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <main>
      <AgentForm
        agentName={agentName}
        templateId={templateId}
        availableTemplates={availableTemplates}
        permissions={permissions}
        advancedMode={advancedMode}
        isLoadingTemplates={isLoadingTemplates}
        isLaunching={isLaunching}
        statusMessage={statusMessage}
        errorMessage={errorMessage}
        dangerousSelectedCount={permissions.filter((permission) => dangerousPermissionIds.has(permission)).length}
        selectedTemplate={selected}
        permissionCatalog={permissionCatalog}
        onAgentNameChange={setAgentName}
        onTemplateChange={(nextId) => {
          setTemplateId(nextId);
          const next = availableTemplates.find((template) => template.id === nextId) ?? availableTemplates[0];
          setPermissions(next.defaultPermissions);
        }}
        onTogglePermission={(id) => {
          setPermissions((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
        }}
        onAdvancedModeChange={setAdvancedMode}
        onLaunch={() => {
          void launchAgent();
        }}
      />

      <AgentList agents={agents} isLoadingAgents={isLoadingAgents} />
    </main>
  );
}
