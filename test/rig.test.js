import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import sharp from 'sharp'
import WebSocket from 'ws'
import { createRig } from '../src/server.js'
import { MAX_BYTES } from '../src/camera.js'
import { renderFrame, startSimulator } from '../src/simulator.js'
import { capture } from '../src/inspect.js'

const deviceToken = 'd'.repeat(40)
const operatorToken = 'o'.repeat(40)
const auth = token => ({ Authorization: 'Bearer ' + token })
const headers = auth(operatorToken)
const jpeg = await sharp({ create: { width: 32, height: 24, channels: 3, background: 'red' } }).jpeg().toBuffer()

async function fixture(t, options = {}) {
  const rig = createRig({ deviceToken, operatorToken, ...options })
  const port = await rig.listen()
  t.after(() => rig.close())
  const base = (options.tls ? 'https' : 'http') + '://127.0.0.1:' + port
  const url = base.replace('http', 'ws') + '/device'
  const snap = (opts = {}) => fetch(base + '/api/capture', { method: 'POST', headers, ...opts })
  const status = async () => (await fetch(base + '/api/status', { headers })).json()
  async function connect(token = deviceToken) {
    const peer = new WebSocket(url, { headers: auth(token), ca: options.tls?.cert })
    await once(peer, 'open')
    return peer
  }
  return { base, url, status, snap, connect, port }
}

async function command(peer) {
  const [data, binary] = await once(peer, 'message')
  assert.equal(binary, false)
  assert.match(data.toString(), /^capture:[0-9a-f]{16}$/)
  return data.toString().slice(8)
}

function reply(peer, id, frame = jpeg) {
  peer.send('frame:' + id)
  peer.send(frame)
}

async function expectError(response, code, error) {
  const res = await response
  assert.equal(res.status, code)
  assert.deepEqual(await res.json(), { error })
}

test('server rejects missing or shared secrets and refuses external demo binding', () => {
  assert.throws(() => createRig({}), /distinct/)
  assert.throws(() => createRig({ deviceToken, operatorToken: deviceToken }), /distinct/)
  const rig = createRig({ demo: true, deviceToken })
  assert.throws(() => rig.listen(0, '0.0.0.0'), /loopback/)
  return rig.close()
})

test('console and guide are public, config files are never served', async t => {
  const { base } = await fixture(t)
  for (const path of ['/', '/guide', '/style.css', '/app.js', '/icon.svg']) {
    const res = await fetch(base + path)
    assert.equal(res.status, 200)
    assert.ok(!(await res.text()).includes(operatorToken))
  }
  for (const path of ['/.env', '/firmware/PhoneRig/config.h', '/src/server.js', '/api/capture?token=x']) {
    assert.equal((await fetch(base + path)).status, 404)
  }
})

test('unauthorized clients cannot see status or capture, tokens cannot switch roles', async t => {
  const { base, snap, connect } = await fixture(t)
  await expectError(fetch(base + '/api/status'), 401, 'unauthorized')
  await expectError(snap({ headers: {} }), 401, 'unauthorized')
  await expectError(snap({ headers: auth(deviceToken) }), 401, 'unauthorized')
  await assert.rejects(connect(operatorToken), /401/)
})

test('rejects GET captures and cross-site requests, including in demo', async t => {
  const { snap } = await fixture(t, { demo: true })
  await expectError(snap({ method: 'GET' }), 405, 'method')
  await expectError(snap({ headers: { Origin: 'http://example.org' } }), 403, 'forbidden')
  await expectError(snap({ headers: { 'Sec-Fetch-Site': 'cross-site' } }), 403, 'forbidden')
})

test('offline rig reports offline without returning an old frame', async t => {
  const { status, snap } = await fixture(t)
  assert.deepEqual(await status(), { online: false, busy: false, demo: false })
  await expectError(snap(), 503, 'offline')
})

test('only one device can own a session', async t => {
  const { connect, status } = await fixture(t)
  await connect()
  await assert.rejects(connect(), /409/)
  assert.equal((await status()).online, true)
})

test('JPEG passes through unchanged with dimensions, size, elapsed time and no caching', async t => {
  const { connect, snap } = await fixture(t)
  const peer = await connect()
  const response = snap()
  reply(peer, await command(peer))
  const res = await response
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-type'), 'image/jpeg')
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('x-frame-width'), '32')
  assert.equal(res.headers.get('x-frame-height'), '24')
  assert.match(res.headers.get('x-capture-ms'), /^\d+$/)
  assert.equal(Number(res.headers.get('content-length')), jpeg.length)
  assert.deepEqual(Buffer.from(await res.arrayBuffer()), jpeg)
})

test('a concurrent capture gets 409 and leaves the first one intact', async t => {
  const { connect, snap, status } = await fixture(t)
  const peer = await connect()
  const pending = snap()
  const id = await command(peer)
  assert.equal((await status()).busy, true)
  await expectError(snap(), 409, 'busy')
  reply(peer, id)
  assert.equal((await pending).status, 200)
  assert.equal((await status()).busy, false)
})

test('device errors release the lock without disconnecting the camera', async t => {
  const { connect, snap } = await fixture(t)
  const peer = await connect()
  const failed = snap()
  peer.send('error:' + await command(peer))
  await expectError(failed, 502, 'camera_error')
  const retried = snap()
  reply(peer, await command(peer))
  assert.equal((await retried).status, 200)
})

for (const [name, send] of [
  ['wrong ID', peer => peer.send('frame:wrong')],
  ['binary before ID', peer => peer.send(jpeg)],
  ['truncated JPEG', (peer, id) => reply(peer, id, jpeg.subarray(0, 100))],
  ['fake JPEG markers', (peer, id) => reply(peer, id, Buffer.from('ffd80000ffd9', 'hex'))],
  ['mismatched format', (peer, id) => reply(peer, id, Buffer.from('not an image'))]
]) {
  test('invalidates session on ' + name, async t => {
    const { connect, snap, status } = await fixture(t)
    const peer = await connect()
    const pending = snap()
    send(peer, await command(peer))
    await expectError(pending, 502, 'invalid_frame')
    assert.equal((await status()).online, false)
  })
}

test('oversized payload terminates the session', async t => {
  const { connect, snap } = await fixture(t)
  const peer = await connect()
  peer.on('error', () => {})
  const response = snap()
  reply(peer, await command(peer), Buffer.alloc(MAX_BYTES + 1))
  await expectError(response, 502, 'disconnected')
})

test('timeout invalidates the connection, and a new device can complete the next capture', async t => {
  const { connect, snap } = await fixture(t, { timeoutMs: 250 })
  const first = await connect()
  const attempt = snap()
  const old = await command(first)
  await expectError(attempt, 504, 'timeout')
  const second = await connect()
  const next = snap()
  const current = await command(second)
  assert.notEqual(current, old)
  reply(second, current)
  assert.equal((await next).status, 200)
})

test('disconnect immediately releases pending work', async t => {
  const { connect, snap } = await fixture(t)
  const peer = await connect()
  const pending = snap()
  await command(peer)
  peer.terminate()
  await expectError(pending, 502, 'disconnected')
})

test('simulator serves changing UXGA photos through real WebSocket and HTTP connections', async t => {
  const { url, snap, status } = await fixture(t, { demo: true })
  const stop = startSimulator(url, deviceToken)
  t.after(stop)
  for (let tries = 0; tries < 50 && !(await status()).online; tries++) await sleep(10)
  const get = async () => Buffer.from(await (await snap({ headers: {} })).arrayBuffer())
  const first = await get()
  const second = await get()
  const { width, height, format } = await sharp(first).metadata()
  assert.deepEqual([width, height, format], [1600, 1200, 'jpeg'])
  assert.ok(!first.equals(second))
  const now = new Date()
  assert.ok((await renderFrame(1, now)).equals(await renderFrame(3, now)))
})

test('WSS camera and HTTPS client verify a temporary certificate', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'rig-tls-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const ca = join(dir, 'cert.pem')
  const key = join(dir, 'key.pem')
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', key, '-out', ca], { stdio: 'ignore' })
  const { connect, port } = await fixture(t, { tls: { key: readFileSync(key), cert: readFileSync(ca) } })
  const peer = await connect()
  const config = { HOST: '127.0.0.1', PORT: port, OPERATOR_TOKEN: operatorToken, TLS_CERT: ca }
  await assert.rejects(capture(config), /self.signed/i)
  const pending = capture({ ...config, TLS_CA: ca })
  reply(peer, await command(peer))
  assert.deepEqual(await pending, jpeg)
})
