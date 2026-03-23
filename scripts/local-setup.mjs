import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import {
  getComposeRuntimeEnv,
  getLocalSummary,
  getSelectedServices,
  getServiceRuntimeEnv,
  loadProjectEnv,
  repoRoot,
} from './local-config.mjs'

const includeOptional = process.argv.includes('--full')
const projectEnv = loadProjectEnv()
const selectedServices = getSelectedServices(includeOptional)
const composeEnv = getComposeRuntimeEnv(projectEnv)
const nodeCommand = process.execPath
const nodeInstallDir = path.dirname(process.execPath)
const npmCommand = path.join(nodeInstallDir, 'node_modules', 'npm', 'bin', 'npm-cli.js')
const npxCommand = path.join(nodeInstallDir, 'node_modules', 'npm', 'bin', 'npx-cli.js')

function run(command, args, env, label) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env,
      stdio: 'inherit',
      shell: false,
    })

    child.on('error', (error) => {
      reject(new Error(`${label} failed to start: ${error.message}`))
    })

    child.on('close', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(`${label} failed with exit code ${code ?? 'unknown'}`))
    })
  })
}

function waitForPort(port, label, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs

  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      const socket = net.createConnection({ host: '127.0.0.1', port })

      socket.once('connect', () => {
        socket.destroy()
        resolve()
      })

      socket.once('error', () => {
        socket.destroy()

        if (Date.now() >= deadline) {
          reject(new Error(`${label} did not become ready on port ${port}`))
          return
        }

        setTimeout(tryConnect, 1000)
      })
    }

    tryConnect()
  })
}

async function main() {
  console.log('Starting local infrastructure containers...')
  await run(
    'docker',
    ['compose', '-f', 'docker-compose.local.yml', 'up', '-d', 'postgres', 'redis'],
    composeEnv,
    'docker compose'
  )

  const summary = getLocalSummary(projectEnv, includeOptional)

  console.log('Waiting for Postgres and Redis to become reachable...')
  await waitForPort(summary.postgresPort, 'Postgres')
  await waitForPort(summary.redisPort, 'Redis')

  console.log('Building shared packages...')
  await run(nodeCommand, [npmCommand, 'run', 'build:packages'], projectEnv, 'npm run build:packages')

  for (const service of selectedServices) {
    const runtimeEnv = getServiceRuntimeEnv(service, projectEnv)

    console.log(`Generating Prisma client for ${service.name}...`)
    await run(
      nodeCommand,
      [npmCommand, 'run', 'prisma:generate', `--workspace=${service.workspace}`],
      projectEnv,
      `${service.name} prisma:generate`
    )

    console.log(`Pushing schema for ${service.name}...`)
    await run(
      nodeCommand,
      [npxCommand, 'prisma', 'db', 'push', '--skip-generate', '--schema', service.schema],
      runtimeEnv,
      `${service.name} prisma db push`
    )

    if (service.seed) {
      console.log(`Seeding ${service.name}...`)
      await run(
        nodeCommand,
        [npxCommand, 'tsx', path.normalize(service.seed)],
        runtimeEnv,
        `${service.name} seed`
      )
    }
  }

  console.log('')
  console.log('Local setup completed.')
  console.log('This command only prepares the local databases and seed data.')
  console.log('Start the app in a new terminal with: npm run dev:local')
  console.log('If you also want optional services, use: npm run dev:local:full')
  console.log(`Frontend: ${summary.frontendUrl}`)
  console.log(`Postgres host port: ${summary.postgresPort}`)
  console.log(`Redis host port: ${summary.redisPort}`)
  console.log('Configured services:')

  for (const service of summary.services) {
    console.log(`- ${service.name}: ${service.url}`)
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
