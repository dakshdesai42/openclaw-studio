# OpenClaw Studio

Create personal AI agents in minutes - no terminal, no YAML, mobile-first.

## Overview

OpenClaw Studio is a mobile-first web platform that makes OpenClaw accessible to normal users.

OpenClaw is powerful but difficult to install and configure today. It often requires:

- command-line usage
- Docker familiarity
- manual configuration files
- desktop access

OpenClaw Studio removes that friction.

With OpenClaw Studio, anyone can:

- create an AI agent from their phone
- configure it using forms and toggles
- connect accounts like Google or GitHub
- safely run agents without touching code

OpenClaw remains the engine. OpenClaw Studio is the steering wheel.

## Problem Statement

OpenClaw today is:

- developer-only
- installation heavy
- not mobile friendly
- intimidating to non-technical users

Most people want:

1. Download app
2. Create agent
3. Tell it what to do
4. Done

There is no simple onboarding layer. OpenClaw Studio fills that gap.

## Solution

OpenClaw Studio provides:

- a mobile-first UI
- one-click agent creation
- no YAML, no CLI
- safe defaults
- visual permissions
- prebuilt agent templates

Users never directly touch OpenClaw internals.

## Core Features

### 1. Mobile-First Agent Creation

Create an agent in under 60 seconds:

- Name your agent
- Pick a template (Email, Research, Calendar, Custom)
- Toggle abilities (read, write, notify)
- Connect accounts
- Launch

### 2. Visual Permissions System

Every agent has explicit permissions (example scopes):

- Read emails
- Draft replies
- Access calendar
- Search the web

Dangerous abilities are disabled by default.

### 3. Templates for Non-Technical Users

Example templates:

- Inbox Summarizer
- Study Assistant
- Research Agent
- Daily Planner

Templates generate a secure OpenClaw config automatically.

### 4. No Installation Required

- Progressive Web App (PWA)
- Works on iOS, Android, desktop
- Optional Install to Home Screen

### 5. Secure by Design

- No shell access
- No filesystem access
- No arbitrary network calls
- Per-agent sandboxing
- Full audit logs
- Advanced mode is opt-in

## Architecture

```text
User (Mobile / Web)
        |
        v
OpenClaw Studio UI (PWA)
        |
        v
Studio Backend (API + Auth)
        |
        v
OpenClaw Runtime (Sandboxed Containers)
```

- Users interact only with Studio
- Studio translates UI actions to OpenClaw actions
- OpenClaw is never exposed directly to the public

## Security Model

| Layer | Protection |
| --- | --- |
| UI | Auth + rate limits |
| Backend | Policy validation |
| Runtime | Container sandbox |
| Skills | Allowlist only |
| Secrets | Isolated per agent |

No agent can exceed its declared permissions.

## Initial Tech Stack

### Frontend

- Next.js (App Router)
- Tailwind CSS
- PWA support
- Framer Motion

### Backend

- Node.js + TypeScript
- PostgreSQL
- Redis (job queue)
- OAuth (Google / GitHub)

### Runtime

- OpenClaw in Docker containers
- One container per agent (MVP)
- Shared pool with isolation later

## MVP Scope (Phase 1)

Included:

- User authentication
- Agent creation UI
- 3 templates
- Permission toggles
- OpenClaw runtime integration
- Logs and history
