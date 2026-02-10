import cors from "cors";
import express from "express";
import { z } from "zod";
import { allPermissions, dangerousPermissions, templates } from "./templates.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(cors());
app.use(express.json());

const permissionEnum = z.enum(allPermissions);
const createAgentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  templateId: z.string().min(1),
  permissions: z.array(permissionEnum).min(1),
  advancedMode: z.boolean().default(false)
});

type Agent = z.infer<typeof createAgentSchema> & {
  id: string;
  createdAt: string;
};

const agents: Agent[] = [];

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "openclaw-studio-api" });
});

app.get("/v1/templates", (_req, res) => {
  res.json({ templates });
});

app.post("/v1/agents", (req, res) => {
  const parsed = createAgentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
    return;
  }

  const dangerousSelected = parsed.data.permissions.filter((permission) =>
    dangerousPermissions.has(permission)
  );

  if (dangerousSelected.length > 0 && !parsed.data.advancedMode) {
    res.status(403).json({
      error: "Advanced mode required for dangerous permissions",
      permissions: dangerousSelected
    });
    return;
  }

  const next: Agent = {
    ...parsed.data,
    id: `agent_${Date.now()}`,
    createdAt: new Date().toISOString()
  };

  agents.push(next);
  res.status(201).json({ agent: next });
});

app.get("/v1/agents", (_req, res) => {
  res.json({ agents });
});

app.listen(port, () => {
  console.log(`OpenClaw Studio API listening on http://localhost:${port}`);
});
