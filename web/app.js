const $ = id => document.getElementById(id)
const strings = {
  en: {
    preview: 'Browser demo', ready: 'Demo ready', sample: 'Sample phone', code: 'Test code', viewed: 'Viewed at',
    samplePhoto: 'Simulated phone screen with test code', about: 'See the project',
    browserOnly: 'No camera access needed.',
    tryNext: 'Select Capture frame to change the test code from 101 to 202. Rotate the preview or download the picture.',
    success: 'The code changed to 202. Capture again to return to 101, or download the picture.',
    guide: 'Quick guide', console: 'Camera console', online: 'Device online', offline: 'Device offline',
    waiting: 'Connecting', unknown: 'Server offline', locked: 'Locked', unlock: 'Connect to your camera',
    simulator: 'Camera simulator', device: 'ESP32-S3 Mini CAM', local: 'Local WebSocket',
    token: 'Operator token from .env', connect: 'Connect', capture: 'Capture frame', space: 'Space',
    busy: 'Capturing…', rotate: 'Rotate', download: 'Download', latest: 'Latest frame',
    resolution: 'Resolution', size: 'JPEG size', latency: 'Capture time', time: 'Captured at',
    expand: 'Expand preview', close: 'Close preview', photo: 'Latest captured phone screen',
    start: 'Capture a frame to preview the phone screen.', disconnected: 'Waiting for the camera to reconnect.',
    noteDemo: 'Simulated camera. Capture again to switch the test code between 101 and 202.',
    note: 'Rotation changes the preview only. Download saves the original JPEG.',
    unauthorized: 'Check the operator token in .env and try again.',
    invalid_frame: 'Invalid image. Waiting for the camera to reconnect.',
    camera_error: 'Camera failed to capture. Check the serial monitor.',
    timeout: 'Capture timed out. Check the camera connection.',
    failed: 'Capture failed. Please try again.', stale: 'Showing the previous frame.'
  },
  zh: {
    preview: '在线演示', ready: '演示就绪', sample: '示例手机', code: '测试码', viewed: '查看时间',
    samplePhoto: '模拟手机屏幕，测试码为', about: '查看项目',
    browserOnly: '仅使用两张示例图片，无需摄像头权限。',
    tryNext: '点击「拍摄画面」，测试码会从 101 变成 202。你还可以旋转预览或下载图片。',
    success: '测试码已变为 202。再次拍摄即可回到 101，也可以下载这张图。',
    guide: '快速指南', console: '相机控制台', online: '设备在线', offline: '设备离线',
    waiting: '连接中', unknown: '服务离线', locked: '待授权', unlock: '请先连接相机',
    simulator: '模拟摄像头', device: 'ESP32-S3 Mini CAM', local: '本地 WebSocket',
    token: '.env 中的操作员令牌', connect: '连接', capture: '拍摄画面', space: '空格',
    busy: '拍摄中…', rotate: '旋转', download: '下载原图', latest: '最新画面',
    resolution: '分辨率', size: 'JPEG 大小', latency: '拍摄耗时', time: '拍摄时间',
    expand: '放大预览', close: '关闭预览', photo: '最新拍摄的手机画面',
    start: '点击「拍摄画面」查看手机屏幕。', disconnected: '等待摄像头重新连接。',
    noteDemo: '当前使用模拟摄像头。再次拍摄，测试码会在 101 和 202 之间切换。',
    note: '旋转只影响预览，下载时保留原始 JPEG。',
    unauthorized: '令牌无效，请检查 .env 中的 OPERATOR_TOKEN。',
    invalid_frame: '图像无效，等待摄像头重新连接。',
    camera_error: '拍摄失败，请查看串口日志。', timeout: '拍摄超时，请检查摄像头连接。',
    failed: '拍摄失败，请重试。', stale: '当前显示的是上一次拍摄的画面。'
  }
}
// Only the self-contained browser demo embeds samples. The local console uses the server.
const samples = JSON.parse($('samples')?.textContent ?? 'null')
const currentCode = () => count % 2 ? '101' : '202'
const repository = 'https://github.com/PansaLegrand/OpenPhoneRig'
let language = navigator.language.startsWith('zh') ? 'zh' : 'en'
try {
  const saved = localStorage.getItem('rig-language')
  if (Object.hasOwn(strings, saved)) language = saved
} catch { /* Storage can be disabled in a private window. */ }
const preferred = new URLSearchParams(location.hash.slice(1)).get('lang')
if (samples && Object.hasOwn(strings, preferred)) language = preferred
let token = ''
let status = 'waiting'
let demo = false
let capturing = false
let busy = false
let error = ''
let count = 0
let angle = 0
let url
let pollId = 0
let timer
const demoLabels = { console: 'preview', guide: 'about', online: 'ready', simulator: 'sample', local: 'browserOnly', latency: 'code', time: 'viewed' }
const t = key => strings[language][samples && demoLabels[key] || key] || strings[language].failed
const headers = () => token ? { Authorization: 'Bearer ' + token } : {}

function update() {
  document.documentElement.lang = language
  document.title = 'OpenPhoneRig · ' + t('console')
  for (const el of document.querySelectorAll('[data-label]')) el.textContent = t(el.dataset.label)
  for (const lang of ['en', 'zh']) $(lang).setAttribute('aria-pressed', String(lang === language))
  const guide = document.querySelector('nav a')
  guide.setAttribute('aria-label', t('guide'))
  guide.href = samples
    ? repository + (language === 'zh' ? '/blob/main/README.zh-CN.md' : '#readme')
    : '/guide#' + language
  if (!samples) $('pair').hidden = status !== 'locked'
  $('status').textContent = t(status)
  $('status').className = status === 'online' ? 'online' : ''
  $('device').textContent = t(demo ? 'simulator' : 'device')
  $('connection').textContent = demo ? t('local') : 'OV2640  ·  ' + (location.protocol === 'https:' ? 'WSS' : 'WS')
  $('note').textContent = samples
    ? t(currentCode() === '202' && count ? 'success' : 'tryNext')
    : t(demo ? 'noteDemo' : 'note')
  $('capture').disabled = status !== 'online' || capturing || busy
  if (capturing || busy) $('capture').querySelector('span').textContent = t('busy')
  $('hint').textContent = t(({ online: 'start', offline: 'disconnected', locked: 'unlock' })[status] || status)
  $('frame').alt = samples ? t('samplePhoto') + ' ' + currentCode() : t('photo')
  $('mode').textContent = demo ? 'DEMO' : 'OV2640'
  $('expandBtn').title = t($('viewport').classList.contains('zoom') ? 'close' : 'expand')
  $('expandBtn').setAttribute('aria-label', $('expandBtn').title)
  $('error').hidden = !error
  $('error').textContent = error ? t(error) + (url ? ' ' + t('stale') : '') : ''
}

async function poll() {
  const id = ++pollId
  clearTimeout(timer)
  try {
    const res = await fetch('/api/status', { headers: headers(), signal: AbortSignal.timeout(4000) })
    const state = await res.json()
    if (id !== pollId) return
    if (res.status === 401) {
      if (token) error = 'unauthorized'
      token = ''
      status = 'locked'
    } else if (res.ok) {
      status = state.online ? 'online' : 'offline'
      if (error === 'unauthorized') error = ''
      demo = state.demo
      busy = state.busy
    } else status = 'unknown'
  } catch {
    if (id !== pollId) return
    status = 'unknown'
  }
  update()
  if (demo && !url && !capturing && !busy && status === 'online' && !error) void capture()
  timer = setTimeout(poll, status === 'online' ? 3000 : 1200)
}

function fit() {
  const { clientWidth: w, clientHeight: h } = $('viewport')
  const swap = angle % 180
  $('frame').style.width = (swap ? h : w) + 'px'
  $('frame').style.height = (swap ? w : h) + 'px'
  $('frame').style.transform = 'rotate(' + angle + 'deg)'
}
new ResizeObserver(fit).observe($('viewport'))

function nextSample() {
  const base64 = samples[count % samples.length]
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg' } })
}

async function capture() {
  if ($('capture').disabled) return
  capturing = true
  error = ''
  update()
  let next
  try {
    const res = samples ? nextSample() : await fetch('/api/capture', { method: 'POST', headers: headers(), signal: AbortSignal.timeout(20000) })
    if (!res.ok) {
      error = (await res.json()).error || 'failed'
      return
    }
    const blob = await res.blob()
    next = URL.createObjectURL(blob)
    const preview = new Image()
    preview.src = next
    await preview.decode()
    if (url) URL.revokeObjectURL(url)
    url = next
    $('frame').src = url
    $('frame').hidden = $('badge').hidden = false
    $('empty').hidden = true
    $('number').textContent = '#' + String(++count).padStart(4, '0')
    $('resolution').textContent = preview.naturalWidth + ' × ' + preview.naturalHeight
    $('size').textContent = (blob.size / 1024).toFixed(1) + ' KiB'
    $('latency').textContent = samples ? currentCode() : res.headers.get('X-Capture-Ms') + ' ms'
    $('time').textContent = new Date().toTimeString().slice(0, 8)
    $('rotateBtn').disabled = $('download').disabled = $('expandBtn').disabled = false
    $('flash').classList.remove('snap')
    fit()
    $('flash').classList.add('snap')
  } catch {
    if (next && next !== url) URL.revokeObjectURL(next)
    error = 'failed'
  } finally {
    capturing = false
    update()
    if (!samples) void poll()
  }
}

$('capture').onclick = capture
$('rotateBtn').onclick = () => { angle = (angle + 90) % 360; fit() }
$('expandBtn').onclick = () => {
  const zoom = $('viewport').classList.toggle('zoom')
  $('expandBtn').querySelector('use').setAttribute('href', zoom ? '#close' : '#expand')
  document.querySelector('aside').inert = document.querySelector('header').inert = zoom
  update()
}
$('download').onclick = () => {
  const link = document.createElement('a')
  link.download = 'OpenPhoneRig-' + Date.now() + '.jpg'
  link.href = url
  link.click()
}
if (!samples) $('pair').onsubmit = event => {
  event.preventDefault()
  token = $('token').value.trim()
  $('token').value = ''
  void poll()
}
for (const lang of ['en', 'zh']) $(lang).onclick = () => {
  language = lang
  try { localStorage.setItem('rig-language', lang) } catch { /* Session-only preference. */ }
  if (samples) location.hash = 'lang=' + lang
  update()
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('viewport').classList.contains('zoom')) $('expandBtn').click()
  if (event.code !== 'Space' || event.target.closest('input,button,a') || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  if (!event.repeat) void capture()
})
if (samples) {
  demo = true
  status = 'online'
  update()
  void capture()
} else {
  update()
  void poll()
}
