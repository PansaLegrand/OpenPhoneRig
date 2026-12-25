import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { renderFrame } from '../src/simulator.js'

// Only these four browser assets and two generated frames go into the public page.
// No local configuration, phone photos or server directories are copied.
const asset = file => readFile(new URL('../web/' + file, import.meta.url), 'utf8')
const [template, css, script, logo] = await Promise.all(
  ['index.html', 'style.css', 'app.js', 'icon.svg'].map(asset)
)
const icon = 'data:image/svg+xml;base64,' + Buffer.from(logo).toString('base64')
const sampleTime = new Date(2026, 0, 1, 9, 41)
const frames = await Promise.all([1, 2].map(n => renderFrame(n, sampleTime)))
const data = JSON.stringify(frames.map(frame => frame.toString('base64')))
const digest = createHash('sha256').update(script).digest('base64')
const policy = `default-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; img-src blob: data:; connect-src 'none'; base-uri 'none'; form-action 'none'`
const html = template
  .replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">`)
  .replace('OpenPhoneRig · Camera console', 'OpenPhoneRig · Browser demo')
  .replaceAll('/icon.svg', icon)
  .replace('<link rel="stylesheet" href="/style.css">', () => `<style>${css}</style>`)
  .replace('<script src="/app.js" type="module"></script>', () =>
    `<script id="samples" type="application/json">${data}</script><script type="module">${script}</script>`)
  .replace(/<form id="pair"[\s\S]*?<\/form>/, '<noscript>Enable JavaScript to try the sample phone. 请启用 JavaScript 体验模拟手机。</noscript>')
  .replace('id="latency"', 'id="latency" class="test-code"')
  .replace('href="/guide"', 'href="https://github.com/PansaLegrand/OpenPhoneRig"')

if (html.includes('<form') || html.includes('src="/') || !html.includes('id="samples"')) {
  throw new Error('Console markup changed. Check the standalone demo before publishing.')
}
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
console.log('Built standalone demo in dist/index.html')
