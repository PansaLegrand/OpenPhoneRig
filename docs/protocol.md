# Camera protocol and build notes

[README](../README.md) · [中文说明](../README.zh-CN.md)

The device initiates the connection. No port needs to be opened on the board. One server accepts one device and one pending capture. The local simulator uses the same protocol with an ephemeral device token and a loopback-only console. The public browser demo only displays embedded examples. It has no API.

## Operator API

In hardware mode, use `Authorization: Bearer <OPERATOR_TOKEN>` on **both** routes. Never place credentials in URLs. The server listens on the IPv4 address printed by `npm start`. Use `http://127.0.0.1:3000` for the unauthenticated local demo.

| Route | Success |
| --- | --- |
| `GET /api/status` | `{"online":true,"busy":false,"demo":false}` |
| `POST /api/capture` | Empty request body. Response is `image/jpeg` with `Cache-Control: no-store` |

`X-Frame-Width` and `X-Frame-Height` are decoded pixel dimensions. `Content-Length` is the number of bytes. `X-Capture-Ms` measures server work through receipt and validation of the image. The browser's wall clock supplies the displayed capture time.

For a local demo, run

```sh
curl -fsS http://127.0.0.1:3000/api/status
curl -fsS -X POST http://127.0.0.1:3000/api/capture -o test-frame.jpg
```

For a paired server, save this example as `example.js` in the project root. With the server running, use a second terminal to run `node --env-file=.env example.js`. The helper uses the configured host, port, operator token and optional private CA. It returns a Buffer.

```js
import { capture } from './src/inspect.js'

const jpeg = await capture(process.env)
console.log(jpeg.length)
```

To integrate with another application, use the equivalent request below. Set `serverURL` to the address printed by the server. A private CA may require a dedicated TLS client as in [src/inspect.js](../src/inspect.js).

```js
const response = await fetch(new URL('/api/capture', serverURL), {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + process.env.OPERATOR_TOKEN },
  signal: AbortSignal.timeout(20000)
})
if (!response.ok) throw new Error('Capture HTTP ' + response.status)
const jpeg = Buffer.from(await response.arrayBuffer())
```

### Failure recovery

Failures return `{"error":"code"}`. There is no last-frame fallback.

| HTTP | Code | What to do |
| --- | --- | --- |
| 401 | unauthorized | Re-enter the operator token |
| 403 | forbidden | Use the console on the same origin, use loopback for demos |
| 405 | method | Use POST for capture |
| 409 | busy | Finish the active request before retrying |
| 502 | camera_error | Inspect the serial log. The session stays connected |
| 502 | invalid_frame / disconnected | Wait for reconnection and request a fresh frame |
| 503 | offline | Wait for online status |
| 504 | timeout | The 15-second deadline ended the old session. Check connectivity |

## Optional image description

The local camera works without AI. If you want a description, set `OPENAI_API_KEY` and an image-capable `OPENAI_MODEL` in your private `.env`. Run the following in a second terminal while the paired server is running. Use a harmless test screen and hide notifications.

```sh
npm run inspect -- --allow-upload
```

This requests **a new photo** and sends it to the [OpenAI Responses API](https://developers.openai.com/api/docs/guides/images-vision). It does not use the old preview. Charges may apply. The command checks your permission flag and settings before capture. It prints the model's text and never runs instructions from the picture. Automated tests use a mock response.

可选的 AI 识图功能需要在本地 `.env` 中设置 `OPENAI_API_KEY` 和支持图片输入的 `OPENAI_MODEL`。实机服务运行时，在另一个命令窗口执行上面的命令。它会**重新拍照并把新照片发送给 OpenAI**，可能产生费用。请先隐藏通知和私人信息。未添加授权参数时不会拍摄或上传。自动化测试使用模拟响应。

## Device wire format

The board opens a WebSocket at `/device` with `Authorization: Bearer <DEVICE_TOKEN>` in the upgrade headers. Browser Origin headers are rejected. In arduinoWebSockets, `setExtraHeaders` replaces the default file origin. Compression is disabled. The server pings every 20 seconds and closes unresponsive sessions on the next interval.

1. Server sends a text message `capture:0123456789abcdef`. The suffix is a fresh 16-character lowercase hexadecimal request ID.
2. With one framebuffer, the board discards the queued image before reading another. On failure it sends `error:0123456789abcdef` and no image.
3. On success the device sends `frame:0123456789abcdef` as text, then one binary message containing just the original JPEG. The ID must match.
4. The server checks message order, byte count (at most 2 MiB), JPEG markers, format, dimensions (at most 1,920,000 pixels and 1600 per side) and a bounded decode. It returns the **unchanged bytes**. Invalid sequencing, bad images and expired requests disconnect the peer to prevent stale replies.

Hardware pins follow the [NWI1249 reference](https://w2.electrodragon.com/Board-dat/NWI/NWI1249-dat/NWI1249-dat.md).

| Signal | ESP32-S3 GPIO |
| --- | --- |
| D0…D7 (Y2…Y9) | 11, 9, 8, 10, 12, 18, 17, 16 |
| SIOD / SIOC | 4 / 5 |
| XCLK / PCLK | 15 / 13 |
| VSYNC / HREF | 6 / 7 |
| RESET / PWDN | Unconnected (−1) |

## TLS

使用已有证书时，在第一次配对前运行以下命令。服务器证书的 IP SAN 要包含电脑的局域网 IPv4 地址。浏览器要信任签发机构，开发板要能通过 NTP 对时。根证书仅包含公钥证书，私钥只保存在服务器。不要关闭证书校验。

Before first pairing, prepare a PEM root CA, a server chain with the LAN IPv4 address in the IP subject alternative name, and its matching private key. Keep the key outside the repository. Your browser must trust the CA. The board needs DNS and NTP access for certificate time checks. Use absolute paths.

```sh
npm run setup -- --tls /path/root-ca.pem /path/server-chain.pem /path/server-key.pem
npm start
```

Setup writes `TLS_CA`, `TLS_CERT` and `TLS_KEY` paths to `.env`. Only the public root certificate goes into `config.h`. Flash the resulting sketch. Device traffic uses WSS. Open the printed HTTPS URL with the same address. The inspection helper uses the configured CA. Changing the IP, CA or device token requires re-pairing and reflashing.

The local test exercises a Node WSS client and a verified HTTPS request using a temporary certificate. Hardware TLS handshake, NTP reachability and available heap still require an actual board.

## Compile

Install [Arduino CLI](https://arduino.github.io/arduino-cli/latest/installation/) and Node.js 22 or 24. The following commands install the [ESP32 core](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html) and WebSockets library into your Arduino environment.

```sh
INDEX=https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index --additional-urls "$INDEX"
arduino-cli core install esp32:esp32@3.3.13 --additional-urls "$INDEX"
arduino-cli lib install WebSockets@2.7.2
npm run firmware:check
```

The check copies only the sketch to a temporary directory, generates dummy credentials, and compiles both WS and WSS. It does not read your local configuration or flash any hardware. For a physical board, follow the Arduino IDE instructions in the README.

编译检查使用临时测试凭证，不读取本地配对文件，不会写入硬件。实机烧录需使用配对生成的配置。
