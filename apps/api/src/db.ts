import fs from "node:fs";
import path from "node:path";
import sqlite3 from "sqlite3";
import { open, type Database } from "sqlite";
import type { Agent, AgentLog, AgentStatus } from "./models.js";

type CreateAgentInput = {
  id: string;
  userId: string;
  name: string;
  templateId: string;
  permissions: string[];
  advancedMode: boolean;
};

let dbPromise: Promise<Database> | null = null;

function mapAgentRow(row: Record<string, unknown>): Agent {
  return {
    id: String(row.id),
    userId: String(row.user_id ?? "anonymous"),
    name: String(row.name),
    templateId: String(row.template_id),
    permissions: JSON.parse(String(row.permissions_json)) as string[],
    advancedMode: Number(row.advanced_mode) === 1,
    status: String(row.status) as AgentStatus,
    statusReason: row.status_reason ? String(row.status_reason) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  };
}

function mapLogRow(row: Record<string, unknown>): AgentLog {
  return {
    id: Number(row.id),
    agentId: String(row.agent_id),
    eventType: String(row.event_type),
    message: String(row.message),
    metadata: row.metadata_json ? (JSON.parse(String(row.metadata_json)) as Record<string, unknown>) : null,
    createdAt: String(row.created_at)
  };
}

export function getDatabasePath() {
  const customPath = process.env.SQLITE_PATH;
  if (customPath) {
    return customPath;
  }
  return path.resolve(process.cwd(), "data/openclaw-studio.db");
}

export async function initDb() {
  if (!dbPromise) {
    const dbPath = getDatabasePath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    dbPromise = open({
      filename: dbPath,
      driver: sqlite3.Database
    });
  }

  const db = await dbPromise;
  await db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL DEFAULT 'anonymous',
      name TEXT NOT NULL,
      template_id TEXT NOT NULL,
      permissions_json TEXT NOT NULL,
      advanced_mode INTEGER NOT NULL,
      status TEXT NOT NULL,
      status_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      message TEXT NOT NULL,
      metadata_json TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(agent_id) REFERENCES agents(id)
    );  `);
  const columns = await db.all<Array<{ name: string }>>(`PRAGMA table_info(agents)`);
  const hasUserId = columns.some((column) => column.name === "user_id");
  if (!hasUserId) {
    await db.exec(`ALTER TABLE agents ADD COLUMN user_id TEXT NOT NULL DEFAULT 'anonymous'`);
  }

  await db.exec(`CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id)`);

  return db;
}

export async function createAgent(input: CreateAgentInput) {
  const db = await initDb();
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO agents (id, user_id, name, template_id, permissions_json, advanced_mode, status, status_reason, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.id,
    input.userId,
    input.name,
    input.templateId,
    JSON.stringify(input.permissions),
    input.advancedMode ? 1 : 0,
    "created",
    null,
    now,
    now
  );

  const row = await db.get<Record<string, unknown>>(`SELECT * FROM agents WHERE id = ?`, input.id);
  if (!row) {
    throw new Error("Agent insert failed");
  }

  return mapAgentRow(row);
}

export async function listAgents(userId: string) {
  const db = await initDb();
  const rows = await db.all<Record<string, unknown>[]>(
    `SELECT * FROM agents WHERE user_id = ? ORDER BY datetime(created_at) DESC`,
    userId
  );
  return rows.map(mapAgentRow);
}

export async function countAgentsForUser(userId: string) {
  const db = await initDb();
  const row = await db.get<{ total: number }>(`SELECT COUNT(*) as total FROM agents WHERE user_id = ?`, userId);
  return Number(row?.total ?? 0);
}

export async function getAgentById(agentId: string, userId?: string) {
  const db = await initDb();
  const row = userId
    ? await db.get<Record<string, unknown>>(
        `SELECT * FROM agents WHERE id = ? AND user_id = ?`,
        agentId,
        userId
      )
    : await db.get<Record<string, unknown>>(`SELECT * FROM agents WHERE id = ?`, agentId);
  return row ? mapAgentRow(row) : null;
}

export async function updateAgentStatus(agentId: string, status: AgentStatus, reason: string | null) {
  const db = await initDb();
  const now = new Date().toISOString();
  await db.run(
    `UPDATE agents SET status = ?, status_reason = ?, updated_at = ? WHERE id = ?`,
    status,
    reason,
    now,
    agentId
  );

  return getAgentById(agentId);
}

export async function addAgentLog(
  agentId: string,
  eventType: string,
  message: string,
  metadata: Record<string, unknown> | null = null
) {
  const db = await initDb();
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO agent_logs (agent_id, event_type, message, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    agentId,
    eventType,
    message,
    metadata ? JSON.stringify(metadata) : null,
    now
  );
}

export async function listAgentLogs(agentId: string) {
  const db = await initDb();
  const rows = await db.all<Record<string, unknown>[]>(
    `SELECT * FROM agent_logs WHERE agent_id = ? ORDER BY id ASC`,
    agentId
  );
  return rows.map(mapLogRow);
}
