import sharp from 'sharp'
import { WebSocket } from 'ws'

// Two synthetic lock screens for the same 101 → 202 check used with a real phone.
// All geometry is local. No screen capture, external assets or network fonts.
export async function renderFrame(n, date = new Date()) {
  const code = n % 2 ? '101' : '202'
  const time = date.toTimeString().slice(0, 5)
  const day = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
    <defs>
      <radialGradient id="desk" cx=".37" cy=".24" r=".87">
        <stop stop-color="#46494b"/><stop offset="1" stop-color="#1c1e21"/>
      </radialGradient>
      <radialGradient id="shadow">
        <stop offset=".47" stop-color="#08090b"/><stop offset="1" stop-color="#08090b" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="steel" x2=".3" y2="1">
        <stop stop-color="#dad9d0"/><stop offset=".1" stop-color="#777776"/>
        <stop offset=".28" stop-color="#484848"/><stop offset=".67" stop-color="#909090"/><stop offset="1" stop-color="#373839"/>
      </linearGradient>
      <linearGradient id="sky" x1=".16" x2=".85" y2="1">
        <stop stop-color="#ffe5af"/><stop offset=".38" stop-color="#ffa257"/>
        <stop offset=".69" stop-color="#ec5024"/><stop offset="1" stop-color="#93221a"/>
      </linearGradient>
      <linearGradient id="ridge" x1=".22" y1=".24" x2=".85" y2=".6">
        <stop stop-color="#ff8d42"/><stop offset="1" stop-color="#ee4623"/>
      </linearGradient>
      <linearGradient id="dune" x1="1" y1="0" x2=".36" y2=".85">
        <stop stop-color="#fb6821"/><stop offset=".5" stop-color="#ee3213"/><stop offset="1" stop-color="#b31e0c"/>
      </linearGradient>
      <linearGradient id="earth" x1=".44" x2=".6" y2="1">
        <stop stop-color="#c32b12"/><stop offset=".6" stop-color="#651828"/><stop offset="1" stop-color="#221628"/>
      </linearGradient>
      <clipPath id="display"><rect x="557" y="98" width="486" height="1004" rx="65"/></clipPath>
    </defs>
    <rect width="1600" height="1200" fill="url(#desk)"/>
    <ellipse cx="829" cy="665" rx="428" ry="676" fill="url(#shadow)" opacity=".78"/>
    <rect x="546" y="94" width="534" height="1066" rx="95" fill="#090909" opacity=".32"/>
    <path stroke="#050506" stroke-width="14" stroke-linecap="round" d="M535 282v32m0 62v77m0 30v77m530-156v124"/>
    <rect x="534" y="75" width="532" height="1050" rx="88" fill="#101113" stroke="url(#steel)" stroke-width="7"/>
    <rect x="540" y="81" width="520" height="1038" rx="81" fill="#07080a" stroke="#242427" stroke-width="3"/>
    <g clip-path="url(#display)" font-family="Arial, Helvetica, sans-serif" text-anchor="middle">
      <rect x="557" y="98" width="486" height="1004" fill="url(#sky)"/>
      <circle cx="902" cy="517" r="94" fill="#ffecad"/>
      <path d="M540 434Q625 452 707 534T1100 700V1120H540Z" fill="url(#ridge)"/>
      <path d="M520 739C656 545 941 662 1075 408V1106H520Z" fill="url(#dune)"/>
      <path d="M500 621C731 632 850 891 1100 838V1120H500Z" fill="url(#earth)"/>
      <path d="M545 981Q686 883 791 880T1070 729V1145H545Z" fill="#1b1827" opacity=".64"/>
      <rect x="720" y="115" width="160" height="46" rx="23" fill="#0b0b0c"/>
      <circle cx="854" cy="138" r="10" fill="#181722"/><circle cx="857" cy="135" r="3.5" fill="#343548"/>
      <g fill="#311b18">
        <path d="M919 146v-6h4v6zm7 0v-10h4v10zm7 0v-14h4v14zm7 0v-18h4v18z"/>
        <rect x="959" y="130" width="29" height="15" rx="4" fill="none" stroke="#311b18" stroke-width="2"/>
        <rect x="962" y="133" width="22" height="9" rx="1.5"/>
        <text x="800" y="235" font-size="27" font-weight="500">${day}</text>
        <text x="795" y="366" font-size="145" font-weight="600" letter-spacing="-6">${time}</text>
      </g>
      <rect x="582" y="767" width="436" height="128" rx="32" fill="#fff6ee" opacity=".91"/>
      <g text-anchor="start" fill="#361e23">
        <rect x="605" y="799" width="64" height="64" rx="17" fill="#fc522a"/>
        <path d="M632 815h-11v11m21-11h11v11m0 10v11h-11m-10 0h-11v-11" stroke="white" stroke-width="3.5" fill="none"/>
        <circle cx="637" cy="831" r="6" fill="#fff"/>
        <text x="688" y="822" font-size="24" font-weight="bold">OpenPhoneRig</text>
        <text x="688" y="855" font-size="22">Test code</text>
        <text x="884" y="850" font-size="51" font-weight="bold">${code}</text>
      </g>
      <rect x="706" y="1076" width="188" height="7" rx="3.5" fill="#fff"/>
    </g>
  </svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toBuffer()
}

export function startSimulator(url, token) {
  let socket, retry
  let count = 0
  let stopped = false
  function connect() {
    const peer = new WebSocket(url, { headers: { Authorization: 'Bearer ' + token } })
    socket = peer
    peer.on('error', () => peer.terminate())
    peer.on('close', () => {
      if (!stopped) retry = setTimeout(connect, 750)
    })
    peer.on('message', async (data, binary) => {
      const match = !binary && /^capture:([a-f0-9]{16})$/.exec(data.toString())
      if (!match) return
      try {
        const bytes = await renderFrame(++count)
        if (peer.readyState !== WebSocket.OPEN) return
        peer.send('frame:' + match[1])
        peer.send(bytes)
      } catch {
        if (peer.readyState === WebSocket.OPEN) peer.send('error:' + match[1])
      }
    })
  }
  connect()
  return () => {
    stopped = true
    clearTimeout(retry)
    socket.terminate()
  }
}
