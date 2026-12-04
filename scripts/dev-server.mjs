import { spawn, spawnSync } from 'node:child_process'

const command = process.platform === 'win32' ? 'tsx.cmd' : 'tsx'
const serverDirectory = new URL('../server/', import.meta.url)
const env = {
  ...process.env,
  SERVER_PORT: process.env.SERVER_PORT ?? process.env.BACKEND_PORT ?? '3001',
  HOST: process.env.HOST ?? '127.0.0.1',
}

const migrations = spawnSync(command, ['src/db/migrate/cli.ts', 'up'], {
  cwd: serverDirectory,
  env,
  stdio: 'inherit',
})

if (migrations.error) {
  console.error(`[dev-server] ${migrations.error.message}`)
  process.exit(1)
}
if (migrations.status !== 0) process.exit(migrations.status ?? 1)

const child = spawn(command, ['watch', 'src/index.ts'], {
  cwd: serverDirectory,
  env,
  stdio: 'inherit',
})

child.on('error', (error) => {
  console.error(`[dev-server] ${error.message}`)
  process.exit(1)
})

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 1)
})
