import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const repoRoot = path.resolve(__dirname, '..')

const defaultPostgresUser = 'user'
const defaultPostgresPassword = 'password'

const serviceDefinitions = [
  {
    name: 'identity-service',
    workspace: 'identity-service',
    schema: 'services/identity-service/prisma/schema.prisma',
    seed: 'services/identity-service/prisma/seed.ts',
    serviceUrlEnv: 'IDENTITY_SERVICE_URL',
    databaseUrlEnv: 'IDENTITY_DATABASE_URL',
    portEnv: 'IDENTITY_SERVICE_PORT',
    defaultPort: 4001,
    databaseName: 'identity_db',
    needsRedis: false,
    optional: false,
  },
  {
    name: 'mosque-service',
    workspace: 'mosque-service',
    schema: 'services/mosque-service/prisma/schema.prisma',
    seed: 'services/mosque-service/prisma/seed.ts',
    serviceUrlEnv: 'MOSQUE_SERVICE_URL',
    databaseUrlEnv: 'MOSQUE_DATABASE_URL',
    portEnv: 'MOSQUE_SERVICE_PORT',
    defaultPort: 4002,
    databaseName: 'mosque_db',
    needsRedis: true,
    optional: false,
  },
  {
    name: 'prayer-event-service',
    workspace: 'prayer-event-service',
    schema: 'services/prayer-event-service/prisma/schema.prisma',
    seed: 'services/prayer-event-service/prisma/seed.ts',
    serviceUrlEnv: 'PRAYER_EVENT_SERVICE_URL',
    databaseUrlEnv: 'PRAYER_EVENT_DATABASE_URL',
    portEnv: 'PRAYER_EVENT_SERVICE_PORT',
    defaultPort: 4003,
    databaseName: 'prayer_db',
    needsRedis: false,
    optional: false,
  },
  {
    name: 'community-service',
    workspace: 'community-service',
    schema: 'services/community-service/prisma/schema.prisma',
    seed: 'services/community-service/prisma/seed.ts',
    serviceUrlEnv: 'COMMUNITY_SERVICE_URL',
    databaseUrlEnv: 'COMMUNITY_DATABASE_URL',
    portEnv: 'COMMUNITY_SERVICE_PORT',
    defaultPort: 4004,
    databaseName: 'community_db',
    needsRedis: false,
    optional: false,
  },
  {
    name: 'governance-service',
    workspace: 'governance-service',
    schema: 'services/governance-service/prisma/schema.prisma',
    seed: 'services/governance-service/prisma/seed.ts',
    serviceUrlEnv: 'GOVERNANCE_SERVICE_URL',
    databaseUrlEnv: 'GOVERNANCE_DATABASE_URL',
    portEnv: 'GOVERNANCE_SERVICE_PORT',
    defaultPort: 4005,
    databaseName: 'governance_db',
    needsRedis: false,
    optional: true,
  },
  {
    name: 'library-service',
    workspace: 'library-service',
    schema: 'services/library-service/prisma/schema.prisma',
    seed: 'services/library-service/prisma/seed.ts',
    serviceUrlEnv: 'LIBRARY_SERVICE_URL',
    databaseUrlEnv: 'LIBRARY_DATABASE_URL',
    portEnv: 'LIBRARY_SERVICE_PORT',
    defaultPort: 4006,
    databaseName: 'library_db',
    needsRedis: false,
    optional: false,
  },
  {
    name: 'finance-service',
    workspace: 'finance-service',
    schema: 'services/finance-service/prisma/schema.prisma',
    seed: 'services/finance-service/prisma/seed.ts',
    serviceUrlEnv: 'FINANCE_SERVICE_URL',
    databaseUrlEnv: 'FINANCE_DATABASE_URL',
    portEnv: 'FINANCE_SERVICE_PORT',
    defaultPort: 4007,
    databaseName: 'finance_db',
    needsRedis: false,
    optional: false,
  },
  {
    name: 'notification-service',
    workspace: 'notification-service',
    schema: 'services/notification-service/prisma/schema.prisma',
    serviceUrlEnv: 'NOTIFICATION_SERVICE_URL',
    databaseUrlEnv: 'NOTIFICATION_DATABASE_URL',
    portEnv: 'NOTIFICATION_SERVICE_PORT',
    defaultPort: 4008,
    databaseName: 'notification_db',
    needsRedis: true,
    optional: true,
  },
]

export const coreServices = serviceDefinitions.filter((service) => !service.optional)
export const optionalServices = serviceDefinitions.filter((service) => service.optional)

function parseEnvFile(contents) {
  const env = {}

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim()

    if (!line || line.startsWith('#')) {
      continue
    }

    const separatorIndex = line.indexOf('=')

    if (separatorIndex === -1) {
      continue
    }

    const key = line.slice(0, separatorIndex).trim()
    let value = line.slice(separatorIndex + 1).trim()

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    env[key] = value
  }

  return env
}

export function loadProjectEnv() {
  const envPath = path.join(repoRoot, '.env')
  const fileEnv = fs.existsSync(envPath) ? parseEnvFile(fs.readFileSync(envPath, 'utf8')) : {}
  return { ...fileEnv, ...process.env }
}

function getNumber(env, key, fallback) {
  const value = Number(env[key])
  return Number.isFinite(value) && value > 0 ? value : fallback
}

function getString(env, key, fallback) {
  return env[key] || fallback
}

function getDatabaseUrl(service, env) {
  if (env[service.databaseUrlEnv]) {
    return env[service.databaseUrlEnv]
  }

  const postgresPort = getNumber(env, 'POSTGRES_PORT', 5433)
  const postgresUser = getString(env, 'POSTGRES_USER', defaultPostgresUser)
  const postgresPassword = getString(env, 'POSTGRES_PASSWORD', defaultPostgresPassword)

  return `postgresql://${postgresUser}:${postgresPassword}@localhost:${postgresPort}/${service.databaseName}?schema=public`
}

function getServiceUrl(service, env) {
  if (env[service.serviceUrlEnv]) {
    return env[service.serviceUrlEnv]
  }

  return `http://localhost:${getNumber(env, service.portEnv, service.defaultPort)}`
}

function getLocalServiceUrl(service, env) {
  return `http://localhost:${getNumber(env, service.portEnv, service.defaultPort)}`
}

export function getServiceRuntimeEnv(service, env) {
  const baseEnv = {
    ...env,
    NODE_ENV: 'development',
    PORT: String(getNumber(env, service.portEnv, service.defaultPort)),
    DATABASE_URL: getDatabaseUrl(service, env),
    REDIS_URL: `redis://127.0.0.1:${getNumber(env, 'REDIS_PORT', 6379)}`,
    EVENT_BUS_ENABLED: getString(env, 'EVENT_BUS_ENABLED', 'false'),
    JWT_SECRET: getString(env, 'JWT_SECRET', 'local-dev-secret'),
    AUTH_COOKIE_NAME: getString(env, 'AUTH_COOKIE_NAME', 'mc_access_token'),
    AUTH_COOKIE_MAX_AGE_MS: getString(env, 'AUTH_COOKIE_MAX_AGE_MS', '86400000'),
    LOG_LEVEL: getString(env, 'LOG_LEVEL', 'debug'),
  }

  if (service.name === 'notification-service') {
    baseEnv.NOTIFICATION_SERVICE_PORT = baseEnv.PORT
    baseEnv.SMTP_HOST = getString(env, 'SMTP_HOST', 'localhost')
    baseEnv.SMTP_PORT = getString(env, 'SMTP_PORT', '1025')
    baseEnv.SMTP_SECURE = getString(env, 'SMTP_SECURE', 'false')
  }

  return baseEnv
}

export function getFrontendRuntimeEnv(env, includeOptional = false) {
  const frontendPort = getNumber(env, 'FRONTEND_PORT', 3000)
  const selectedServices = includeOptional
    ? [...coreServices, ...optionalServices]
    : coreServices

  const serviceUrls = Object.fromEntries(
    selectedServices.map((service) => [service.serviceUrlEnv, getLocalServiceUrl(service, env)])
  )

  return {
    ...env,
    ...serviceUrls,
    NODE_ENV: 'development',
    PORT: String(frontendPort),
    NEXT_PUBLIC_API_URL: '/api',
    INTERNAL_API_URL: `http://localhost:${frontendPort}/api`,
    NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS: getString(
      env,
      'NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS',
      'false'
    ),
  }
}

export function getComposeRuntimeEnv(env) {
  return {
    ...env,
    POSTGRES_PORT: String(getNumber(env, 'POSTGRES_PORT', 5433)),
    REDIS_PORT: String(getNumber(env, 'REDIS_PORT', 6379)),
    POSTGRES_USER: getString(env, 'POSTGRES_USER', defaultPostgresUser),
    POSTGRES_PASSWORD: getString(env, 'POSTGRES_PASSWORD', defaultPostgresPassword),
    POSTGRES_MULTIPLE_DATABASES: getString(
      env,
      'POSTGRES_MULTIPLE_DATABASES',
      serviceDefinitions.map((service) => service.databaseName).join(',')
    ),
  }
}

export function getSelectedServices(includeOptional = false) {
  return includeOptional ? [...coreServices, ...optionalServices] : coreServices
}

export function getLocalSummary(env, includeOptional = false) {
  const frontendPort = getNumber(env, 'FRONTEND_PORT', 3000)
  const postgresPort = getNumber(env, 'POSTGRES_PORT', 5433)
  const redisPort = getNumber(env, 'REDIS_PORT', 6379)

  return {
    frontendUrl: `http://localhost:${frontendPort}`,
    postgresPort,
    redisPort,
    services: getSelectedServices(includeOptional).map((service) => ({
      name: service.name,
      url: getLocalServiceUrl(service, env),
      databaseUrl: getDatabaseUrl(service, env),
      usesRedis: service.needsRedis,
    })),
  }
}
