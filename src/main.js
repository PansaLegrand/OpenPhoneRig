import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRig } from './server.js'
import { startSimulator } from './simulator.js'

async function main() {
  const demo = process.argv.includes('--demo')
  if (!demo) {
    try { process.loadEnvFile() }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const { PORT = '3000', HOST = '127.0.0.1', TLS_CERT, TLS_KEY, DEVICE_TOKEN, OPERATOR_TOKEN } = process.env
  if (!Number.isInteger(Number(PORT)) || PORT < 1 || PORT > 65535) throw new Error('Invalid PORT.')
  const host = demo ? '127.0.0.1' : HOST
  if (!demo && Boolean(TLS_KEY) !== Boolean(TLS_CERT)) throw new Error('TLS_CERT and TLS_KEY must be set together.')
  const tls = !demo && TLS_CERT ? { cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) } : undefined
  const deviceToken = demo ? randomBytes(32).toString('hex') : DEVICE_TOKEN
  const rig = createRig({ demo, deviceToken, operatorToken: OPERATOR_TOKEN, tls })
  const port = await rig.listen(Number(PORT), host)
  const url = (tls ? 'https' : 'http') + '://' + host + ':' + port
  const stopSimulator = demo ? startSimulator('ws://127.0.0.1:' + port + '/device', deviceToken) : null
  console.log('OpenPhoneRig  ·  ' + (demo ? 'Simulator' : 'Camera') + '  ·  ' + url)
  if (!demo && !tls) console.warn('Plain HTTP / WS. Only use on an isolated trusted network.')
  function stop() {
    stopSimulator?.()
    void rig.close()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
