import { createInterface } from 'node:readline/promises'
import { readFileSync } from 'node:fs'
import { createSecureContext } from 'node:tls'
import { Writable } from 'node:stream'
import { buildConfig, saveConfig } from './config.js'

async function setup() {
  let hidden = false
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk)
      done()
    }
  })
  if (!process.stdin.isTTY) throw new Error('Run setup in an interactive terminal.')
  const [mode, root, tlsCert, tlsKey, ...other] = process.argv.slice(2)
  const options = { port: Number(process.env.PORT || 3000) }
  if (mode) {
    if (mode !== '--tls' || !root || !tlsCert || !tlsKey || other.length) {
      throw new Error('Usage: npm run setup -- --tls root-ca.pem server-cert.pem server-key.pem')
    }
    createSecureContext({ cert: readFileSync(tlsCert), key: readFileSync(tlsKey) })
    Object.assign(options, { ca: readFileSync(root, 'utf8'), tlsCert, tlsKey, tlsCA: root })
  }
  const rl = createInterface({ input: process.stdin, output, terminal: true })
  rl.on('SIGINT', () => { rl.close(); process.exitCode = 130 })
  try {
    const host = (await rl.question('Server LAN IPv4 / 服务器局域网 IP: ')).trim()
    const ssid = await rl.question('2.4 GHz Wi-Fi / 网络名称: ')
    process.stdout.write('Wi-Fi password (hidden) / 密码（不回显）: ')
    hidden = true
    const password = await rl.question('')
    process.stdout.write('\n')
    saveConfig(process.cwd(), buildConfig({ host, ssid, password, ...options }))
    console.log('Created .env + firmware/PhoneRig/config.h. Run npm start. Copy OPERATOR_TOKEN from .env into the console.')
    if (!mode) console.log('HTTP / WS is unencrypted. Use only on a trusted isolated LAN.')
  } finally {
    rl.close()
  }
}

setup().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
