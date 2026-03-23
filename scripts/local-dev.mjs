import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import readline from 'node:readline'
import {
  getFrontendRuntimeEnv,
  getLocalSummary,
  getSelectedServices,
  getServiceRuntimeEnv,
  loadProjectEnv,
  repoRoot,
} from './local-config.mjs'

const includeOptional = process.argv.includes('--full')
const nodeCommand = process.execPath
const nodeInstallDir = path.dirname(process.execPath)
const npmCommand = path.join(nodeInstallDir, 'node_modules', 'npm', 'bin', 'npm-cli.js')
const projectEnv = loadProjectEnv()
const selectedServices = getSelectedServices(includeOptional)
const children = new Set()
let shuttingDown = false
const frontendWorkdir = path.join(repoRoot, 'frontend')

function getServiceWorkdir(service) {
  return path.join(repoRoot, 'services', service.workspace)
}

function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port })

    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })

    socket.once('error', () => {
      socket.destroy()
      resolve(false)
    })
  })
}

async function findAvailablePort(startPort, maxAttempts = 20) {
  let port = startPort

  for (let index = 0; index < maxAttempts; index += 1) {
    const inUse = await isPortInUse(port)

    if (!inUse) {
      return port
    }

    port += 1
  }

  throw new Error(`Could not find a free port starting from ${startPort}`)
}

function prefixOutput(stream, label, input) {
  const reader = readline.createInterface({ input })

  reader.on('line', (line) => {
    stream.write(`[${label}] ${line}\n`)
  })

  return reader
}

function killChildTree(child) {
  if (!child || child.killed) {
    return
  }

  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
      stdio: 'ignore',
      shell: false,
    })
    return
  }

  try {
    process.kill(-child.pid, 'SIGTERM')
  } catch {
    child.kill('SIGTERM')
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return
  }

  shuttingDown = true

  for (const child of children) {
    killChildTree(child)
  }

  setTimeout(() => process.exit(exitCode), 250)
}

function startProcess(label, args, env, workdir = repoRoot) {
  const child = spawn(nodeCommand, [npmCommand, ...args], {
    cwd: workdir,
    env,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: false,
    detached: process.platform !== 'win32',
  })

  children.add(child)
  prefixOutput(process.stdout, label, child.stdout)
  prefixOutput(process.stderr, label, child.stderr)

  child.on('error', (error) => {
    console.error(`[${label}] failed to start: ${error.message}`)
    shutdown(1)
  })

  child.on('close', (code) => {
    children.delete(child)

    if (!shuttingDown && code !== 0) {
      console.error(`[${label}] exited with code ${code ?? 'unknown'}`)
      shutdown(code ?? 1)
    }
  })
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

console.log('Building shared packages before starting local dev services...')
const build = spawn(nodeCommand, [npmCommand, 'run', 'build:packages'], {
  cwd: repoRoot,
  env: projectEnv,
  stdio: 'inherit',
  shell: false,
})

build.on('error', (error) => {
  console.error(`build:packages failed to start: ${error.message}`)
  process.exit(1)
})

build.on('close', async (code) => {
  if (code !== 0) {
    process.exit(code ?? 1)
  }

  const requestedFrontendPort = Number(projectEnv.FRONTEND_PORT || 3000)
  const frontendPort = await findAvailablePort(requestedFrontendPort)
  const runtimeEnv = {
    ...projectEnv,
    FRONTEND_PORT: String(frontendPort),
  }
  const summary = getLocalSummary(runtimeEnv, includeOptional)

  console.log('')
  console.log('Starting local development processes...')

  if (frontendPort !== requestedFrontendPort) {
    console.log(
      `Frontend port ${requestedFrontendPort} is busy, so local dev is using ${frontendPort} instead.`
    )
  }

  console.log(`Frontend: ${summary.frontendUrl}`)
  console.log('Services:')

  for (const service of summary.services) {
    console.log(`- ${service.name}: ${service.url}`)
  }

  for (const service of selectedServices) {
    startProcess(
      service.name,
      ['run', 'dev'],
      getServiceRuntimeEnv(service, runtimeEnv),
      getServiceWorkdir(service)
    )
  }

  startProcess(
    'frontend',
    ['run', 'dev', '--', '--webpack'],
    getFrontendRuntimeEnv(runtimeEnv, includeOptional),
    frontendWorkdir
  )
})
