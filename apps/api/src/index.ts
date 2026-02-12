import cors from "cors";
import express from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import helmet from "helmet";
import { jwtVerify } from "jose";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  addAgentLog,
  countAgentsForUser,
  createAgent,
  getAgentById,
  getDatabasePath,
  initDb,
  listAgentLogs,
  listAgents
} from "./db.js";
import type { AgentStatus } from "./models.js";
import { enqueueProvisionAgent, enqueueStopAgent, getQueueMode } from "./queue.js";
import { createAgentChatResponse } from "./runtime.js";
import { allPermissions, dangerousPermissions, templates } from "./templates.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const nodeEnv = process.env.NODE_ENV ?? "development";
const authSecret = process.env.NEXTAUTH_SECRET?.trim() || "openclaw-studio-dev-secret";
const isInsecureSecret = authSecret === "openclaw-studio-dev-secret";
const authSecretBytes = new TextEncoder().encode(authSecret);
const maxAgentsPerUser = Number(process.env.MAX_AGENTS_PER_USER ?? 10);
const createPerHour = Number(process.env.RATE_LIMIT_CREATE_PER_HOUR ?? 10);
const chatPerHour = Number(process.env.RATE_LIMIT_CHAT_PER_HOUR ?? 60);
const corsOrigin = process.env.CORS_ORIGIN?.trim();
const bodyLimit = process.env.API_BODY_LIMIT ?? "1mb";
const trustProxy = process.env.TRUST_PROXY?.trim();

if (nodeEnv === "production" && isInsecureSecret) {
  throw new Error("NEXTAUTH_SECRET must be set to a strong value in production");
}
if (nodeEnv === "production" && !corsOrigin) {
  throw new Error("CORS_ORIGIN must be set in production");
}

type AuthContext = {
  userId: string;
  mode: "session" | "api_key";
};

declare global {
  namespace Express {
    interface Request {
      authContext?: AuthContext;
    }
  }
}

app.disable("x-powered-by");
if (trustProxy) {
  app.set("trust proxy", trustProxy);
}
app.use(helmet());
app.use(
  cors({
    origin: corsOrigin || true,
    credentials: true
  })
);
app.use(express.json({ limit: bodyLimit }));

app.use("/v1", async (req, res, next) => {
  const authHeader = req.header("authorization")?.trim();
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim();
    try {
      const verified = await jwtVerify(token, authSecretBytes, {
        issuer: "openclaw-studio-web",
        audience: "openclaw-studio-api"
      });

      const userId = verified.payload.sub?.trim();
      if (!userId) {
        res.status(401).json({ error: "Invalid session token" });
        return;
      }

      req.authContext = { userId, mode: "session" };
      next();
      return;
    } catch {
      res.status(401).json({ error: "Invalid or expired session token" });
      return;
    }
  }

  const expectedApiKey = process.env.STUDIO_API_KEY?.trim();
  const provided = req.header("x-studio-api-key")?.trim();
  if (!expectedApiKey || !provided || provided !== expectedApiKey) {
    res.status(401).json({ error: "Unauthorized: sign in required" });
    return;
  }

  const userId = req.header("x-studio-user-id")?.trim();
  if (!userId) {
    res.status(400).json({ error: "x-studio-user-id is required when using STUDIO_API_KEY" });
    return;
  }

  req.authContext = { userId: userId.slice(0, 120), mode: "api_key" };
  next();
});

const permissionEnum = z.enum(allPermissions);
const createAgentSchema = z.object({
  name: z.string().trim().min(2).max(80),
  templateId: z.string().min(1),
  permissions: z.array(permissionEnum).min(1),
  advancedMode: z.boolean().default(false)
});

const chatSchema = z.object({
  prompt: z.string().trim().min(1).max(2000)
});

function ensureTemplateExists(templateId: string) {
  return templates.find((template) => template.id === templateId) ?? null;
}

function nowAgentId() {
  return `agent_${randomUUID()}`;
}

function resolveUserId(req: express.Request) {
  return req.authContext?.userId ?? "anonymous";
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "openclaw-studio-api",
    queueMode: getQueueMode(),
    databasePath: getDatabasePath(),
    openclawGatewayUrl: process.env.OPENCLAW_GATEWAY_URL ?? "http://localhost:18789",
    openclawGatewayTokenConfigured: Boolean(process.env.OPENCLAW_GATEWAY_TOKEN?.trim())
  });
});

app.get("/v1/templates", (_req, res) => {
  res.json({ templates });
});

const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: createPerHour,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.authContext?.userId ?? ipKeyGenerator(req.ip ?? ""),
  message: { error: `Too many create requests. Limit is ${createPerHour} per hour.` }
});

const chatLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: chatPerHour,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.authContext?.userId ?? ipKeyGenerator(req.ip ?? ""),
  message: { error: `Too many chat requests. Limit is ${chatPerHour} per hour.` }
});

app.post("/v1/agents", createLimiter, async (req, res) => {
  const userId = resolveUserId(req);
  const parsed = createAgentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
    return;
  }

  const template = ensureTemplateExists(parsed.data.templateId);
  if (!template) {
    res.status(400).json({ error: "Unknown templateId" });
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

  const existingAgents = await countAgentsForUser(userId);
  if (existingAgents >= maxAgentsPerUser) {
    res.status(429).json({
      error: `Agent cap reached (${maxAgentsPerUser}). Remove an agent before creating a new one.`
    });
    return;
  }

  const agent = await createAgent({
    id: nowAgentId(),
    userId,
    name: parsed.data.name,
    templateId: parsed.data.templateId,
    permissions: parsed.data.permissions,
    advancedMode: parsed.data.advancedMode
  });

  await addAgentLog(agent.id, "agent_created", "Agent record created", {
    status: "created" satisfies AgentStatus,
    templateId: agent.templateId
  });

  await enqueueProvisionAgent(agent.id);

  res.status(201).json({ agent, queueMode: getQueueMode() });
});

app.get("/v1/agents", async (_req, res) => {
  const userId = resolveUserId(_req);
  const agents = await listAgents(userId);
  res.json({ agents });
});

app.get("/v1/agents/:id", async (req, res) => {
  const userId = resolveUserId(req);
  const agent = await getAgentById(String(req.params.id), userId);
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  const logs = await listAgentLogs(agent.id);
  res.json({ agent, logs });
});

app.post("/v1/agents/:id/chat", chatLimiter, async (req, res) => {
  const userId = resolveUserId(req);
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
    return;
  }

  const agent = await getAgentById(String(req.params.id), userId);
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  const chatResult = await createAgentChatResponse(agent, parsed.data.prompt);
  await addAgentLog(agent.id, "chat_prompt", "User sent chat prompt", {
    prompt: parsed.data.prompt
  });

  if (chatResult.source === "gateway_error") {
    await addAgentLog(agent.id, "chat_error", "Gateway chat failed", {
      reason: chatResult.error
    });
    res.status(503).json({
      agentId: agent.id,
      status: "error",
      source: "gateway_error",
      error: chatResult.error
    });
    return;
  }

  const responseText = chatResult.response;
  await addAgentLog(agent.id, "chat_response", "Agent returned chat response", {
    response: responseText,
    source: chatResult.source,
    fallbackReason: "fallbackReason" in chatResult ? chatResult.fallbackReason : null
  });

  res.json({
    agentId: agent.id,
    status: agent.status,
    response: responseText,
    source: chatResult.source
  });
});

app.post("/v1/agents/:id/stop", async (req, res) => {
  const userId = resolveUserId(req);
  const agent = await getAgentById(String(req.params.id), userId);
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  await enqueueStopAgent(agent.id);
  await addAgentLog(agent.id, "stop_requested", "Stop requested by user", null);
  res.json({ ok: true, agentId: agent.id });
});

async function start() {
  await initDb();
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Unhandled API error", err);
    res.status(500).json({ error: "Internal server error" });
  });

  app.listen(port, () => {
    console.log(`OpenClaw Studio API listening on http://localhost:${port}`);
  });
}

void start();
