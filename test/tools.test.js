import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { rootCertificates } from 'node:tls'
import { buildConfig, saveConfig } from '../scripts/config.js'
import { inspect } from '../src/inspect.js'

const wifi = { host: '192.168.1.2', ssid: '实验室"\\', password: 'hidden-password' }
const config = { OPENAI_API_KEY: 'test-only', OPENAI_MODEL: 'fixture' }

test('pairing keeps Wi-Fi credentials off the server and operator token off the board', () => {
  const { env, header } = buildConfig(wifi)
  const operator = env.match(/OPERATOR_TOKEN=(\w{64})/)[1]
  const device = env.match(/DEVICE_TOKEN=(\w{64})/)[1]
  assert.ok(!env.includes(wifi.password) && !env.includes(wifi.ssid))
  assert.ok(!header.includes(operator) && header.includes(device))
  assert.notEqual(operator, device)
  const escaped = header.match(/WIFI_SSID "(.+)"/)[1]
  assert.equal(Buffer.from(escaped.split('\\').slice(1).map(n => parseInt(n, 8))).toString(), wifi.ssid)
})

test('setup rejects invalid host, overlong UTF-8 SSID and invalid port', () => {
  for (const changes of [{ host: '127.0.0.1' }, { host: 'x\ny' }, { ssid: '网'.repeat(11) }, { port: 65536 }]) {
    assert.throws(() => buildConfig({ ...wifi, ...changes }))
  }
})

test('setup never overwrites credentials and rolls back an incomplete write', t => {
  const dir = mkdtempSync(join(tmpdir(), 'rig-pair-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const settings = buildConfig(wifi)
  assert.throws(() => saveConfig(dir, settings))
  assert.ok(!existsSync(join(dir, '.env')))
  mkdirSync(join(dir, 'firmware/PhoneRig'), { recursive: true })
  saveConfig(dir, settings)
  assert.throws(() => saveConfig(dir, buildConfig(wifi)), /exists/)
  assert.equal(readFileSync(join(dir, '.env'), 'utf8'), settings.env)
  assert.equal(statSync(join(dir, 'firmware/PhoneRig/config.h')).mode & 0o777, 0o600)
})

test('AI needs both explicit upload permission and credentials before capture', async () => {
  let called = false
  const mock = { getFrame: () => { called = true } }
  await assert.rejects(inspect([], config, mock), /allow-upload/)
  await assert.rejects(inspect(['--allow-upload'], {}, mock), /OPENAI_MODEL/)
  assert.equal(called, false)
})

test('inspection sends exactly one image to Responses and extracts text without executing it', async () => {
  let calls = 0
  const frame = Buffer.from('sample')
  const result = await inspect(['--allow-upload'], config, {
    getFrame: async () => frame,
    request: async (url, options) => {
      calls++
      assert.equal(url, 'https://api.openai.com/v1/responses')
      assert.equal(options.redirect, 'error')
      const body = JSON.parse(options.body)
      assert.equal(body.store, false)
      assert.equal(body.input[0].content[1].image_url, 'data:image/jpeg;base64,' + frame.toString('base64'))
      return Response.json({ output: [{ type: 'reasoning' }, { content: [{ type: 'output_text', text: '101' }] }] })
    }
  })
  assert.equal(calls, 1)
  assert.equal(result, '101')
})

test('inspection does not expose API error bodies', async () => {
  await assert.rejects(inspect(['--allow-upload'], config, {
    getFrame: async () => Buffer.from('test'),
    request: async () => new Response('private details', { status: 429 })
  }), { message: 'OpenAI request failed (HTTP 429)' })
})

test('TLS pairing cannot silently fall back to plaintext, and only embeds the public CA', () => {
  const tls = { ...wifi, tlsCert: 'chain.pem', tlsKey: 'secret-key.pem', tlsCA: 'ca.pem' }
  assert.throws(() => buildConfig({ ...tls, ca: '' }), /non-empty CA/)
  assert.throws(() => buildConfig({ ...tls, ca: 'invalid' }))
  const { env, header } = buildConfig({ ...tls, ca: rootCertificates[0] })
  assert.ok(env.includes('TLS_CA="ca.pem"'))
  assert.ok(header.includes('#define RIG_TLS 1') && header.includes('BEGIN CERTIFICATE'))
  assert.ok(!header.includes('secret-key.pem'))
})
