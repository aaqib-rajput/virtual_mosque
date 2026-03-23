# Local And Online Setup

This project now supports two clean ways to run:

1. Local-first development:
Run the frontend and services directly on your machine, while Postgres and Redis run in Docker.

2. Online / deployment-like testing:
Run the containerized stack so it behaves closer to the hosted environment.

The goal is:

- local testing should not need paid online tools
- online deployment should still use the same service boundaries
- local-only shortcuts should not block later online deployment

## Minimum Tools To Install

You only need these tools for the main MVP flow:

- Node.js 20.x or newer
- npm
- Docker Desktop

That is enough to run:

- Next.js frontend
- PostgreSQL
- Redis
- all core backend services

You do **not** need any paid SaaS to verify the app locally.

## What Is Optional Later

These are optional and can be added later without changing the local-first flow:

- Vercel Analytics
- external SMTP/email provider
- optional governance service
- optional notification service

By default:

- analytics is disabled locally
- the core MVP does not depend on paid services

## Local-First Setup

### 1. Install dependencies

From the repo root:

```powershell
npm install
```

### 2. Create or review your root `.env`

You can start from:

```powershell
Copy-Item .env.example .env
```

Important local values:

- `POSTGRES_PORT=5433`
- `REDIS_PORT=6379`
- `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS=false`

The local scripts also understand per-service database URLs such as:

- `IDENTITY_DATABASE_URL`
- `MOSQUE_DATABASE_URL`
- `PRAYER_EVENT_DATABASE_URL`
- `COMMUNITY_DATABASE_URL`
- `LIBRARY_DATABASE_URL`
- `FINANCE_DATABASE_URL`

If those are missing, the scripts fall back to the standard local defaults on `localhost:5433`.

### 3. Bootstrap the local databases and seed data

```powershell
npm run local:setup
```

What this does:

- starts local Postgres and Redis with `docker-compose.local.yml`
- generates Prisma clients
- pushes schema for each core MVP service
- seeds starter data

This command does **not** start the website or backend servers yet.

If you also want the optional governance and notification services prepared:

```powershell
npm run local:setup:full
```

### 4. Start the local dev stack

```powershell
npm run dev:local
```

This starts:

- `identity-service`
- `mosque-service`
- `prayer-event-service`
- `community-service`
- `library-service`
- `finance-service`
- `frontend`

Frontend URL:

```text
http://localhost:3000
```

Keep that terminal open while you test. The app will not work if `dev:local` is not running.

If port `3000` is already busy, `dev:local` will automatically use the next free port and print the real URL in the terminal.
The local dev runner also disables the Redis event bus by default, so the core app can run even if Redis messaging is not needed yet.

If you want optional services too:

```powershell
npm run dev:local:full
```

### 5. Local login accounts

The identity seed now creates usable local accounts:

- Admin: `admin@mosqueconnect.local`
- Password: `LocalAdmin123!`

- Member: `member@mosqueconnect.local`
- Password: `LocalMember123!`

You can also register new users from the UI.

## How Local Routing Works

In local dev:

- the frontend runs on `localhost:3000`
- Next.js rewrites `/api/...` to the local service URLs
- each service gets its own database URL

This means you can test the full app locally without an online gateway.

## Stopping Local Services

Stop the Node dev processes with `Ctrl+C`.

To stop local Postgres and Redis:

```powershell
npm run local:infra:down
```

## Online / Deployment-Like Testing

When you want to test the hosted/containerized shape, use the existing container setup.

### Option A: Build locally and run containers

```powershell
docker compose up --build
```

This is the closest path to a full self-hosted stack from source.

### Option B: Use prebuilt images

```powershell
docker compose -f docker-compose.prebuilt.yml up -d
```

This is faster if you already have the prebuilt images available.

If you also want the optional services:

```powershell
docker compose -f docker-compose.prebuilt.yml --profile full up -d
```

## Recommended Workflow

Use this order:

1. `npm run local:setup`
2. `npm run dev:local`
3. verify features in the browser
4. when ready, test container parity with `docker compose up --build`

This gives you fast local feedback first, then deployment-style verification second.

## Notes About Paid Tools

Right now the app does not require paid tools for the core MVP.

Later, when you are ready, you can add:

- production analytics
- real email delivery
- extra hosted infrastructure

Those should be added as environment-driven upgrades, not as local-only hacks. The current setup keeps that separation in place.

## Quick Troubleshooting

### Port 5433 is busy

Change `POSTGRES_PORT` in `.env`, then rerun:

```powershell
npm run local:setup
```

### Port 3000 is busy

Change `FRONTEND_PORT` in `.env`, then rerun:

```powershell
npm run dev:local
```

### Docker database containers are healthy but the app cannot connect

Run:

```powershell
npm run local:setup
```

again so the schema and seeds are reapplied against the current local database instance.

### You want optional notification testing later

The notification service is not required for the core MVP. When you are ready, run the `:full` commands and point SMTP to either:

- a local SMTP catcher
- or your paid email provider later
