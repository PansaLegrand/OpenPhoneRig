import { randomBytes } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'
import sharp from 'sharp'

export const MAX_BYTES = 2 * 1024 * 1024

export class CameraError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
  }
}

async function validateFrame(bytes) {
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8 ||
      bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) throw new Error('Incomplete JPEG')
  const image = sharp(bytes, { limitInputPixels: 1600 * 1200, failOn: 'warning' })
  const { format, width, height } = await image.metadata()
  if (format !== 'jpeg' || width > 1600 || height > 1600) throw new Error('Bad frame')
  // Force a bounded decode. Return the original bytes so EXIF and JPEG quality survive.
  await image.raw().toBuffer()
  return { bytes, width, height }
}

export function createCamera({ timeoutMs = 15000, heartbeatMs = 20000 } = {}) {
  const devices = new WebSocketServer({
    noServer: true, maxPayload: MAX_BYTES, perMessageDeflate: false
  })
  let socket
  let pending
  let alive = false

  function disconnect(peer, error = new CameraError(502, 'disconnected')) {
    if (peer !== socket) return
    socket = undefined
    pending?.finish(error)
    peer.terminate()
  }

  const heartbeat = setInterval(() => {
    if (!socket) return
    if (!alive) return disconnect(socket)
    alive = false
    socket.ping()
  }, heartbeatMs)
  heartbeat.unref()

  function connect(peer) {
    peer.on('error', () => disconnect(peer))
    peer.on('close', () => disconnect(peer))
    if (socket) return peer.close(1008, 'Device already connected')
    socket = peer
    alive = true
    peer.on('pong', () => { if (socket === peer) alive = true })
    peer.on('message', async (data, binary) => {
      if (socket !== peer) return
      const job = pending
      const invalid = () => disconnect(peer, new CameraError(502, 'invalid_frame'))
      if (!job) return invalid()
      if (job.phase === 'requested' && !binary && data.length <= 32) {
        if (data.toString() === 'error:' + job.id) return job.finish(new CameraError(502, 'camera_error'))
        if (data.toString() !== 'frame:' + job.id) return invalid()
        job.phase = 'receiving'
        return
      }
      if (!binary || job.phase !== 'receiving') return invalid()
      job.phase = 'decoding'
      try {
        const frame = await validateFrame(data)
        job.finish(null, frame)
      } catch {
        invalid()
      }
    })
  }

  return {
    get online() { return socket?.readyState === WebSocket.OPEN },
    get busy() { return Boolean(pending) },
    accept(req, stream, head) {
      devices.handleUpgrade(req, stream, head, connect)
    },
    async capture() {
      if (!this.online) throw new CameraError(503, 'offline')
      if (pending) throw new CameraError(409, 'busy')
      const peer = socket
      const id = randomBytes(8).toString('hex')
      return new Promise((resolve, reject) => {
        // Close this connection on timeout. Its next binary frame may arrive late.
        const timer = setTimeout(() => disconnect(peer, new CameraError(504, 'timeout')), timeoutMs)
        const job = {
          id, phase: 'requested',
          finish(error, frame) {
            if (pending !== job) return
            clearTimeout(timer)
            pending = undefined
            if (error) reject(error)
            else resolve(frame)
          }
        }
        pending = job
        peer.send('capture:' + id, error => { if (error) disconnect(peer) })
      })
    },
    close() {
      clearInterval(heartbeat)
      if (socket) disconnect(socket)
      for (const client of devices.clients) client.terminate()
      devices.close()
    }
  }
}
