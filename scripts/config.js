import { randomBytes, X509Certificate } from 'node:crypto'
import { existsSync, writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { isIPv4 } from 'node:net'

const token = () => randomBytes(32).toString('hex')
// Three-digit octal escapes keep UTF-8 bytes intact, including quotes and backslashes.
const literal = s => '"' + [...Buffer.from(s)].map(b => '\\' + b.toString(8).padStart(3, '0')).join('') + '"'

export function buildConfig({ host, ssid, password, port = 3000, ca = '', tlsCert, tlsKey, tlsCA = '' }) {
  if (!isIPv4(host) || /^(127|0)\./.test(host)) throw new Error('Enter the server LAN IPv4 address.')
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.')
  if (!ssid || Buffer.byteLength(ssid) > 32 || ssid.includes('\0')) throw new Error('SSID must be 1–32 bytes.')
  if (!password || Buffer.byteLength(password) > 63 || password.includes('\0')) throw new Error('Enter a Wi-Fi password of 1–63 bytes.')
  if (ca || tlsCert || tlsKey || tlsCA) {
    if (!ca || !tlsCert || !tlsKey || !tlsCA || /[\r\n"]/.test(tlsCert + tlsKey + tlsCA)) throw new Error('Supply a non-empty CA and all certificate and key paths.')
    ca = new X509Certificate(ca).toString() + '\n'
  }
  const deviceToken = token()
  const env = [
    'HOST=' + host, 'PORT=' + port, 'DEVICE_TOKEN=' + deviceToken, 'OPERATOR_TOKEN=' + token(),
    ...(ca ? ['TLS_CERT="' + tlsCert + '"', 'TLS_KEY="' + tlsKey + '"', 'TLS_CA="' + tlsCA + '"'] : [])
  ].join('\n') + '\n'
  const header = [
    '#pragma once', '// Local credentials. Never commit this file or share the compiled firmware.',
    '#define WIFI_SSID ' + literal(ssid), '#define WIFI_PASSWORD ' + literal(password),
    '#define RIG_HOST "' + host + '"', '#define RIG_PORT ' + port,
    '#define DEVICE_TOKEN "' + deviceToken + '"', '#define RIG_TLS ' + Number(Boolean(ca)),
    ...(ca ? ['static const char RIG_CA[] = R"PEM(' + ca + ')PEM";'] : [])
  ].join('\n') + '\n'
  return { env, header }
}

export function saveConfig(dir, { env, header }) {
  const environment = join(dir, '.env')
  const firmware = join(dir, 'firmware/PhoneRig/config.h')
  if (existsSync(environment) || existsSync(firmware)) throw new Error('Config exists. Back up and move BOTH .env and firmware/PhoneRig/config.h before re-pairing.')
  const options = { flag: 'wx', mode: 0o600 }
  writeFileSync(environment, env, options)
  try { writeFileSync(firmware, header, options) }
  catch (error) {
    unlinkSync(environment)
    throw error
  }
}
