# OpenClaw Studio

Create personal AI agents in minutes - no terminal, no YAML, mobile-first.

## Current status (implemented)

### Product flow

- Create an agent from phone-ready UI
- Google sign-in gate with NextAuth
- Browse templates from API (`GET /v1/templates`)
- Set permissions with safe vs dangerous controls
- Enforce safety rule: dangerous permissions require `advancedMode=true`
- Submit and persist agent record in SQLite
- List agents from DB (`GET /v1/agents`)
- Open agent detail page and use a chat-like test loop (`POST /v1/agents/:id/chat`)

### Lifecycle flow

Each agent has status transitions:

- `created`
- `starting`
- `running`
- `error`
- `stopped`

On create, provisioning is queued asynchronously.

## Architecture (local MVP+)

```text
apps/web  -> Next.js mobile-first PWA UI
apps/api  -> Express API + SQLite + lifecycle + queue integration
worker    -> BullMQ worker (optional with Redis)
```

Queue mode behavior:

- If `REDIS_URL` is set: uses BullMQ queue + worker.
- If `REDIS_URL` is not set: uses inline async fallback for local demo.

Provisioning behavior:

- On create, agent moves to `starting`.
- API runs a real OpenClaw readiness probe via Gateway chat completions.
- Status becomes `running` on success, `error` on probe failure (with reason logged).

## Data model

SQLite database at:

- `data/openclaw-studio.db` (default)
- override with `SQLITE_PATH`

Tables:

- `agents`
- `agent_logs` (audit trail)

Per-user constraints:

- `MAX_AGENTS_PER_USER` hard cap (default `10`)
- `RATE_LIMIT_CREATE_PER_HOUR` for `POST /v1/agents` (default `10`)
- `RATE_LIMIT_CHAT_PER_HOUR` for `POST /v1/agents/:id/chat` (default `60`)

## Project structure

```text
openclaw-studio/
  apps/
    web/
      app/
        page.tsx              # create/list agents
        agents/[id]/page.tsx  # agent detail + chat + logs
    api/
      src/
        index.ts              # API routes
        db.ts                 # SQLite persistence layer
        runtime.ts            # lifecycle + mock chat behavior
        queue.ts              # queue abstraction (bullmq/inline)
        worker.ts             # background worker for BullMQ
```

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Start API:

```bash
npm run dev:api
```

3. Start web app (new terminal):

```bash
npm run dev:web
```

4. Optional: run dedicated queue worker with Redis:

```bash
REDIS_URL=redis://localhost:6379 npm run dev:worker
```

Defaults:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`

Web auth env:

- `NEXTAUTH_URL` (local: `http://localhost:3000`)
- `NEXTAUTH_SECRET` (must match API `NEXTAUTH_SECRET`)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:4000`)
- `NEXT_PUBLIC_STUDIO_API_KEY` (optional secondary API-only path)

API auth env:

- `NEXTAUTH_SECRET` (must match web)
- `STUDIO_API_KEY` (optional secondary API-only path requiring `x-studio-user-id`)
- `CORS_ORIGIN` (required in production; example `https://studio.yourdomain.com`)
- `MAX_AGENTS_PER_USER` (default `10`)
- `RATE_LIMIT_CREATE_PER_HOUR` (default `10`)
- `RATE_LIMIT_CHAT_PER_HOUR` (default `60`)
- `API_BODY_LIMIT` (default `1mb`)

### Live OpenClaw Gateway integration (chat)

Studio API chat endpoint (`POST /v1/agents/:id/chat`) calls the OpenClaw Gateway OpenAI-compatible endpoint:

- `POST /v1/chat/completions`
- Auth: `Authorization: Bearer <OPENCLAW_GATEWAY_TOKEN>`

Set these gateway env vars when starting the Studio API:

- `OPENCLAW_GATEWAY_URL` (default `http://localhost:18789`)
- `OPENCLAW_GATEWAY_TOKEN` (required for live calls)
- `ALLOW_MOCK_CHAT_FALLBACK=1` (optional dev-only fallback path)

If Gateway is unreachable, API returns `503` with `source: "gateway_error"` by default.

## Launch Checklist

1. Create env files from templates:

```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

2. Set required production values:

- strong shared `NEXTAUTH_SECRET` in both web and API env files
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in web env
- `CORS_ORIGIN` in API env to your deployed web origin
- `OPENCLAW_GATEWAY_TOKEN` in API env

3. Build everything:

```bash
npm run build
```

4. Start production services:

```bash
npm run start --workspace @openclaw-studio/api
npm run start --workspace @openclaw-studio/web
```

5. Verify health:

- API: `GET /health`
- Web login: `/login`

## API endpoints

- `GET /health`
- `GET /v1/templates`
- `POST /v1/agents`
- `GET /v1/agents`
- `GET /v1/agents/:id`
- `POST /v1/agents/:id/chat`
- `POST /v1/agents/:id/stop`

### `POST /v1/agents` body

```json
{
  "name": "My Agent",
  "templateId": "inbox-summarizer",
  "permissions": ["read_emails", "draft_replies"],
  "advancedMode": false
}
```

### `POST /v1/agents/:id/chat` body

```json
{
  "prompt": "Help me plan my study schedule"
}
```

## Safety defaults

- Dangerous permissions are blocked unless `advancedMode=true`
- Gateway-first chat path is enforced by default
- Advanced controls remain explicit and opt-in

## Next steps

- SSE for status updates (replace polling)
- API-machine auth strategy beyond header-based API key fallback
- Real OpenClaw runtime execution path
- Strong runtime isolation policy enforcement per permission scope
- Deploy web + API for one-link installable PWA onboarding
