# OpenClaw Studio

Create personal AI agents in minutes - no terminal, no YAML, mobile-first.

## What is scaffolded right now

This local MVP scaffold includes:

- `apps/web`: Next.js App Router frontend with a mobile-first agent creation UI.
- `apps/api`: Node.js + TypeScript API with template endpoints and permission-safe agent creation.
- Workspace-level npm setup for running both apps.

## Project structure

```text
openclaw-studio/
  apps/
    web/     # Next.js + Tailwind + Framer Motion
    api/     # Express + Zod API
```

## Quick start

1. Install dependencies from the repo root:

```bash
npm install
```

2. Run the frontend:

```bash
npm run dev:web
```

3. Run the API in another terminal:

```bash
npm run dev:api
```

- Web default: `http://localhost:3000`
- API default: `http://localhost:4000`

## Initial API endpoints

- `GET /health`
- `GET /v1/templates`
- `POST /v1/agents`
- `GET /v1/agents`

### `POST /v1/agents` body

```json
{
  "name": "My Agent",
  "templateId": "inbox-summarizer",
  "permissions": ["read_emails", "draft_replies"],
  "advancedMode": false
}
```

Dangerous permissions are blocked unless `advancedMode` is `true`.

## Next build steps

- Add authentication (OAuth + user accounts)
- Persist agents in PostgreSQL
- Add Redis-backed runtime job queue
- Integrate OpenClaw runtime launch pipeline
- Add logs/history UI with real API wiring
