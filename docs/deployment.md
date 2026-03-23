# MosqueConnect Deployment Guide

This repo supports two practical runtime shapes:

1. Local-first development:
   Use [local.md](../local.md) to run the frontend and core services on your machine, with Postgres and Redis in Docker.
2. Deployment-like container testing:
   Use Docker Compose to run the containerized stack.

## 1. Prerequisites

- Docker Desktop / Docker Engine with Compose
- Node.js 20+ if you are building locally

## 2. Environment Configuration

Copy `.env.example` to `.env` and then adjust the values for your environment.

Important values:

- `JWT_SECRET`
- `AUTH_COOKIE_NAME`
- `AUTH_COOKIE_MAX_AGE_MS`
- `LOG_LEVEL`
- `POSTGRES_PORT`
- `REDIS_PORT`
- `IMAGE_PREFIX`
- `IMAGE_TAG`

For containerized deployments, the services themselves still consume `DATABASE_URL` and `REDIS_URL` internally through Compose.

## 3. Containerized Startup Options

### Option A: Build from source

```bash
docker compose up --build
```

### Option B: Start from prebuilt images

```bash
docker compose -f docker-compose.prebuilt.yml up -d
```

If you want the optional governance and notification services in the prebuilt flow:

```bash
docker compose -f docker-compose.prebuilt.yml --profile full up -d
```

## 4. Runtime Shape

Core MVP services:

- Frontend
- API gateway
- Identity service
- Mosque service
- Prayer & event service
- Community service
- Library service
- Finance service
- Postgres
- Redis

Optional services:

- Governance service
- Notification service

## 5. Verification

Useful checks:

1. `npm run lint`
2. `npm run typecheck`
3. `npm test -- --run`
4. `npm run build --workspace=frontend`

Each backend service also exposes `/health`.

## 6. Deployment Notes

- The frontend’s local rewrite targets are now environment-driven, so local development and hosted environments can point at different service URLs without code changes.
- Analytics is disabled by default unless `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS=true`.
- The core MVP does not require paid online services to validate functionality before deployment.
