import { mkdtempSync, copyFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { rootCertificates } from 'node:tls'
import { buildConfig } from './config.js'

const temp = mkdtempSync(join(tmpdir(), 'rig-compile-'))
const sketch = join(temp, 'PhoneRig')
const fqbn = 'esp32:esp32:esp32s3:FlashSize=16M,PSRAM=opi,CDCOnBoot=default,PartitionScheme=app3M_fat9M_16MB'
try {
  mkdirSync(sketch)
  copyFileSync('firmware/PhoneRig/PhoneRig.ino', join(sketch, 'PhoneRig.ino'))
  for (const tls of [false, true]) {
    console.log('Compiling ' + (tls ? 'WSS' : 'WS') + ' with temporary test credentials')
    const { header } = buildConfig({
      host: '192.0.2.1', ssid: 'Rig-test', password: 'test-only',
      ...(tls ? { ca: rootCertificates[0], tlsCA: 'ca.pem', tlsCert: 'test.crt', tlsKey: 'test.key' } : {})
    })
    writeFileSync(join(sketch, 'config.h'), header)
    const result = spawnSync('arduino-cli', ['compile', '--fqbn', fqbn, '--jobs', '4', sketch], { stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) { process.exitCode = 1; break }
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
