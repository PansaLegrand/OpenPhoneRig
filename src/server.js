import http from 'node:http'
import https from 'node:https'
import { timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createCamera, CameraError } from './camera.js'

const assets = new Map([
  ['/', ['web/index.html', 'text/html']],
  ['/app.js', ['web/app.js', 'text/javascript']],
  ['/style.css', ['web/style.css', 'text/css']],
  ['/icon.svg', ['web/icon.svg', 'image/svg+xml']],
  ['/guide', ['OpenPhoneRig-Guide.html', 'text/html']]
].map(([route, [path, type]]) => [route, {
  type: type + '; charset=utf-8', data: readFileSync(new URL('../' + path, import.meta.url))
}]))

function authorized(req, key) {
  const supplied = Buffer.from(req.headers.authorization || '')
  const expected = Buffer.from('Bearer ' + key)
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(value))
}

function localHost(req) {
  return /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(req.headers.host || '')
}

export function createRig({ demo = false, deviceToken, operatorToken, tls, timeoutMs, heartbeatMs }) {
  const valid = key => typeof key === 'string' && /^[A-Za-z0-9_-]{32,128}$/.test(key)
  if (!valid(deviceToken) || (!demo && (!valid(operatorToken) || deviceToken === operatorToken))) {
    throw new Error('Set distinct device and operator tokens. Run npm run setup to generate them.')
  }
  const camera = createCamera({ timeoutMs, heartbeatMs })
  const server = tls ? https.createServer(tls) : http.createServer()
  server.headersTimeout = 10000
  server.requestTimeout = 20000

  server.on('request', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    const { origin, host } = req.headers
    if ((demo && !localHost(req)) || (origin && origin !== (tls ? 'https://' : 'http://') + host) ||
        req.headers['sec-fetch-site'] === 'cross-site') {
      return json(res, 403, { error: 'forbidden' })
    }
    const asset = assets.get(req.url)
    if (asset && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': asset.type })
      return res.end(asset.data)
    }
    if (req.url === '/api/status' && req.method === 'GET') {
      if (!demo && !authorized(req, operatorToken)) return json(res, 401, { error: 'unauthorized' })
      return json(res, 200, { online: camera.online, busy: camera.busy, demo })
    }
    if (req.url !== '/api/capture') return json(res, 404, { error: 'not_found' })
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return json(res, 405, { error: 'method' })
    }
    if (!demo && !authorized(req, operatorToken)) return json(res, 401, { error: 'unauthorized' })
    const start = performance.now()
    try {
      const { bytes, width, height } = await camera.capture()
      res.writeHead(200, {
        'Content-Type': 'image/jpeg', 'Content-Length': bytes.length,
        'X-Capture-Ms': Math.round(performance.now() - start),
        'X-Frame-Width': width, 'X-Frame-Height': height
      })
      res.end(bytes)
    } catch (error) {
      if (error instanceof CameraError) return json(res, error.status, { error: error.message })
      json(res, 500, { error: 'server_error' })
    }
  })

  server.on('upgrade', (req, stream, head) => {
    function deny(reason) {
      stream.end('HTTP/1.1 ' + reason + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
    }
    if (req.url !== '/device' || req.headers.origin || (demo && !localHost(req))) return deny('403 Forbidden')
    if (!authorized(req, deviceToken)) return deny('401 Unauthorized')
    if (camera.online) return deny('409 Conflict')
    camera.accept(req, stream, head)
  })

  return {
    server,
    listen(port = 0, host = '127.0.0.1') {
      if (demo && host !== '127.0.0.1') throw new Error('Demo requires loopback')
      return new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, host, () => {
          server.off('error', reject)
          resolve(server.address().port)
        })
      })
    },
    close() {
      camera.close()
      return new Promise(resolve => {
        server.close(resolve)
        server.closeAllConnections()
      })
    }
  }
}
