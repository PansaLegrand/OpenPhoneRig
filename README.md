# OpenPhoneRig — ESP32-S3 camera for physical phone automation

[中文说明](README.zh-CN.md) · [Illustrated guide](OpenPhoneRig-Guide.html) · [API & device protocol](docs/protocol.md) · [MIT license](LICENSE)

**Point an ESP32-S3 camera at a phone and request a fresh JPEG from a browser or an agent.** The phone needs no app, debug connection, screen sharing or jailbreak. Use a phone you own or have permission to test.

Version 0.1 implements the camera stage. An OV2640 photographs the screen, the ESP32-S3 connects to a Node.js server over Wi-Fi, and the server returns the original JPEG to the caller. You can develop against a simulated camera before buying hardware. Physical touch and motion are future work.

![OpenPhoneRig console showing a simulated phone, capture controls and the original JPEG dimensions](docs/console-en.png)

## Try it without hardware

Use Node.js 22 or 24 and npm. In the project root, run

```sh
npm ci
npm run demo
```

Open [the local console](http://127.0.0.1:3000). The first demo frame appears automatically. Press **Space** or **Capture frame** to alternate between codes `101` and `202`. Rotate and expand the preview, then download the untouched JPEG. Press Ctrl+C in the terminal to stop the demo.

Demo mode binds only to 127.0.0.1 and runs a synthetic camera through the same WebSocket and JPEG validation path as the board. No camera, API key or pairing files are needed. Use `PORT=3100 npm run demo` if port 3000 is busy.

```mermaid
flowchart LR
  Phone["Phone screen"] -. light .-> Board["OV2640 + ESP32-S3"]
  Board <-->|"WS or WSS"| Server["Node.js"]
  Simulator["Simulated camera"] <-->|"Demo only"| Server
  UI["Browser"] <-->|"HTTP or HTTPS"| Server
  Agent["Your agent"] <-->|"POST /api/capture"| Server
  Agent -. optional upload .-> Model["Vision model"]
```

One authenticated camera and one in-flight request per server. A JPEG is held in memory while the request is active. The browser displays its latest successful capture. The server keeps no image history. Capture time measures server request through image validation and excludes browser transfer and display.

## What to buy

| Part | Suggested configuration | Estimate |
| --- | --- | ---: |
| Camera board | [ElectroDragon NWI1249](https://www.electrodragon.com/product/esp32-s3-mini-cam-development-board-ov2640-n16r8/), ESP32-S3 Mini CAM N16R8 with OV2640 | $10.80 |
| Cable | USB-C data and power | $2–5 |
| Mount | Adjustable overhead clamp or stand | $5–10 |
| Power | Computer USB for setup, stable 5 V USB supply for standalone use | Reuse |

Budget about **US$18–26** before shipping and tax, assuming an existing phone, computer and network. The board price comes from the vendor listing. The other amounts are estimates. No Raspberry Pi, SD card, motor or stylus is needed for this stage.

N16R8 describes 16 MB flash and 8 MB PSRAM. Check the [vendor pin map](https://w2.electrodragon.com/Board-dat/NWI/NWI1249-dat/NWI1249-dat.md) against [the sketch](firmware/PhoneRig/PhoneRig.ino) before substituting a board. The OV2640 profile requests 1600 × 1200 JPEGs.

## Pair a real camera

1. Stop the demo. Put the board and server on a trusted isolated network with 2.4 GHz Wi-Fi for the board. Reserve the computer's LAN IPv4 address if possible. On a Mac try `ipconfig getifaddr en0` or look in Wi-Fi settings.
2. Run `npm run setup`. Enter the **server LAN IPv4**, Wi-Fi name and password. For a different port run `PORT=3100 npm run setup`. Setup writes `.env` for Node and `firmware/PhoneRig/config.h` for the board. It refuses to overwrite either file.
3. Run `npm start`. Open the URL printed by the server. Copy only the value of `OPERATOR_TOKEN` from `.env` into the console. The browser keeps the token in memory for this page. The board uses a separate device token. Expect an offline indicator until the board connects.

Default HTTP/WS carries tokens and photos in plaintext. Keep this configuration inside an isolated trusted test network. Do not expose the port to the internet. For HTTPS/WSS, follow [TLS setup](docs/protocol.md#tls) **before** pairing. Never share your local configuration files or compiled firmware. To rotate credentials, move both files to secure storage outside the project, pair again, reflash and restart.

## Flash the ESP32-S3

Install [Arduino IDE](https://www.arduino.cc/en/software/) and follow [Espressif's setup guide](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html). Add this URL to Additional Boards Manager URLs in Preferences.

```text
https://espressif.github.io/arduino-esp32/package_esp32_index.json
```

Install [esp32 by Espressif Systems 3.3.13](https://github.com/espressif/arduino-esp32/releases/tag/3.3.13) in Boards Manager and [WebSockets by Markus Sattler 2.7.2](https://github.com/Links2004/arduinoWebSockets/releases/tag/2.7.2) in Library Manager. The ESP32 package includes the camera driver.

Use the **TTL / CH340** USB port, select the corresponding serial device and open `firmware/PhoneRig/PhoneRig.ino` with the generated `config.h` alongside it.

| Arduino IDE setting | Selection |
| --- | --- |
| Board | ESP32S3 Dev Module |
| Flash Size | 16MB |
| PSRAM | OPI PSRAM |
| USB CDC On Boot | Disabled |
| Upload Mode | UART0 / Hardware CDC |
| Partition Scheme | 16M Flash (3MB APP/9.9MB FATFS) |

Click **Upload**, open Serial Monitor at **115200** and reset the board. Expected log sequence

```text
OpenPhoneRig | camera
[camera] ready 1600x1200 JPEG
[wifi] connected
[ws] connected
```

Once flashed, the board can run on USB power. The host must keep running Node.js. The board initiates its network connection and retries after disconnection.

### Verify with a phone

Write `101` in a note. Capture it, change it to `202` and capture again. Inspect the originals for the correct code, legible text, all four corners and glare. Power cycle the board and try again. Use non-sensitive content. The on-screen example above is simulated.

| Symptom | Check |
| --- | --- |
| No serial port | USB data cable, TTL port, CH340 and OS port selection |
| Camera initialization fails | OPI PSRAM, board revision, pin mapping, ribbon connection and power |
| Wi-Fi connects but camera stays offline | IP, port, firewall, client isolation, current device token and `npm start` |
| 401 / 409 / 504 | Check the operator token / let the current request finish / wait for reconnection |
| Blurry or banded picture | Adjust camera height, focus, display brightness and reflections |

## Capture from your own agent

In a local ES module, run this with `node --env-file=.env example.js` while the paired server is running.

```js
import { capture } from './src/inspect.js'

const jpeg = await capture(process.env)
console.log(jpeg.length)
```

The helper posts to `/api/capture` and returns a Buffer. The [protocol](docs/protocol.md) describes status, timing, size limits and failure recovery.

### Optional image understanding

Set `OPENAI_API_KEY` and an image-capable `OPENAI_MODEL` on the server machine. Hide notifications and sensitive information before running

```sh
npm run inspect -- --allow-upload
```

This **takes a fresh picture and sends it to the [OpenAI Responses API](https://developers.openai.com/api/docs/guides/images-vision)**. Charges may apply. The command checks the flag and model configuration before requesting a frame. It prints text only. The browser never calls the model.

## Development

| Path | Responsibility |
| --- | --- |
| [src/server.js](src/server.js) and [src/camera.js](src/camera.js) | HTTP routes, device authentication, request matching and JPEG checks |
| [src/simulator.js](src/simulator.js) | Synthetic camera with alternating test codes |
| [web](web) | English and Chinese console, rotation, downloads and status |
| [firmware/PhoneRig](firmware/PhoneRig) | ESP32-S3 Arduino sketch |
| [scripts](scripts) | Pairing, image inspection and isolated firmware builds |

```sh
npm ci
npm test
npx playwright install chromium
npm run test:ui
```

The TLS integration test uses OpenSSL with `-addext`. On a Mac with Chrome installed you can skip the Chromium download and use `PW_CHANNEL=chrome npm run test:ui`. See [firmware build instructions](docs/protocol.md#compile) for `npm run firmware:check`. CI is defined in [checks.yml](.github/workflows/checks.yml).

**Provenance.** This is a fresh implementation based on the OpenPhoneRig design conversation. It starts a separate Git history. The earlier commit `0ff0a20` was unavailable. Both firmware variants have been cross-compiled. The physical board, optics, Wi-Fi transfer and live model results still need validation.

## Roadmap

| Stage | Goal | Status |
| --- | --- | --- |
| 0.1 Vision | Single-frame capture, simulator, browser and agent API | Software tested, hardware pending |
| 0.2 Understanding | Locate screen corners, calibrate coordinates and read UI elements | Planned |
| 0.3 Motion | Home and position an XY carriage | Planned |
| 0.4 Touch | Verify taps, holds and swipes with a stylus | Planned |
| 0.5 Typing | Enter text using the on-screen keyboard | Planned |
| 0.6 Audio | Explore microphone and speaker hardware | Planned |
| 1.0 Physical agent | Observe, act and verify on an authorized phone | Planned |
