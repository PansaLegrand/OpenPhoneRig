# OpenPhoneRig · 用 ESP32-S3 拍摄手机屏幕

[English](README.md) · [双语图文指南](OpenPhoneRig-Guide.html#zh) · [接口和通信协议](docs/protocol.md) · [MIT 许可证](LICENSE)

把手机放在摄像头下方，点击网页里的**拍摄画面**，或者让自己的程序调用 `POST /api/capture`，就能得到一张手机屏幕的 JPEG 照片。手机无需装应用、接数据线、开启调试或投屏。适用于观察自己有权测试的 iPhone、Android 手机和其他带屏设备。

**当前版本 v0.1 只负责拍照。** 电脑运行 Node.js 服务，ESP32-S3 负责联网和采集图像。摄像头通过 Wi-Fi 主动连接服务端。可选的 AI 识图由电脑发起。触控、滑动、键盘输入和语音还在规划中。

![中文控制台实测截图，模拟摄像头拍摄了一张测试码为 202 的手机画面](docs/console-zh.png)

## 1. 先试模拟器

推荐 Node.js 22 或 24。进入项目根目录，执行

```bash
npm ci
npm run demo
```

打开 [本机控制台](http://127.0.0.1:3000)，右上角可切换中文。演示模式只监听本机，不读取配对配置，不需要摄像头、Wi-Fi 密码或 API 密钥。端口冲突时可执行 `PORT=3100 npm run demo`。

- 模拟器会拍第一张图。再按一次空格或点击**拍摄画面**，测试码会在 `101` 与 `202` 之间切换。每张图都走同一个 WebSocket 和 HTTP 接口。
- **旋转**只改变预览。点右上角图标放大，按 Esc 退出。**下载原图**保留相机发回的字节。
- **拍摄耗时**从服务端发出请求计到 JPEG 解码校验完成，未包含浏览器下载和渲染。模拟结果无法预测真实 Wi-Fi 延迟。
- 在终端按 Ctrl+C 退出。实机模式需先授权，再手动拍摄。

## 2. 买哪些硬件

| 物品 | 型号或要求 | 参考预算 |
| --- | --- | ---: |
| 摄像头开发板 × 1 | [ElectroDragon NWI1249](https://www.electrodragon.com/product/esp32-s3-mini-cam-development-board-ov2640-n16r8/)，ESP32-S3 Mini CAM N16R8，配 OV2640 | US$10.80 |
| USB-C 线 × 1 | 支持数据传输，用于刷写和供电 | US$2–5 |
| 俯拍支架 × 1 | 可调距离和角度，能固定开发板 | US$5–10 |
| USB 电源 | 可复用电脑 USB 供电，独立运行时使用稳定的 5 V USB 电源 | 可复用 |

合计约 **18–26 美元**，不含运费、税费、手机和电脑。板价来自上方商品页，其余为预算估计。第一阶段无需树莓派、电机、触控笔或 SD 卡。

N16R8 表示 16 MB Flash 和 8 MB PSRAM。相同的内存配置不保证摄像头引脚一致。购买其他版本前请逐项核对 [NWI1249 厂商引脚表](https://w2.electrodragon.com/Board-dat/NWI/NWI1249-dat/NWI1249-dat.md) 和 [固件](firmware/PhoneRig/PhoneRig.ino)。

## 3. 在电脑上配对

让电脑和开发板接入彼此可访问的可信网络，开发板需要 2.4 GHz Wi-Fi。建议给电脑固定一个局域网 IP。先停止模拟器。在 Mac 上可以运行

```bash
ipconfig getifaddr en0
npm run setup
npm start
```

若第一行没有结果，在「系统设置 → Wi-Fi → 详细信息」中查看 IPv4 地址。按提示输入服务器的局域网 IPv4、无线网络名和密码。配置程序会生成两份私有文件，已有文件会阻止覆盖。

| 文件 | 内容和用途 |
| --- | --- |
| `.env` | 服务端监听地址、端口、设备令牌和操作员令牌 |
| `firmware/PhoneRig/config.h` | 编入开发板的 Wi-Fi 配置、服务器地址、端口和设备令牌 |

打开终端显示的地址，例如 `http://192.168.1.50:3000`。在本地打开 `.env`，只复制 `OPERATOR_TOKEN=` 后面的值到控制台。刷新后需重新输入。开发板上线前会显示「设备离线」。如要自定义端口，配对时用 `PORT=3100 npm run setup`，并保持环境变量与配置一致。

**隐私提示**　默认 HTTP/WS 会以明文传输令牌和照片，仅用于可信、隔离的测试网络。不要开放公网端口。使用 HTTPS/WSS 时先阅读[证书配置](docs/protocol.md#tls)。不要提交或分享本地配置、固件二进制文件、设备或屏幕中的私密数据。更换凭证时先将两个配置文件安全移出项目，再重新配对、刷写并重启服务。

## 4. 给 ESP32-S3 烧录固件

1. 安装 [Arduino IDE](https://www.arduino.cc/en/software/)，按照[乐鑫安装说明](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html)，在首选项的 Additional Boards Manager URLs 添加
   ```text
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```
2. 开发板管理器安装 [esp32 by Espressif Systems 3.3.13](https://github.com/espressif/arduino-esp32/releases/tag/3.3.13)，库管理器安装 [WebSockets by Markus Sattler 2.7.2](https://github.com/Links2004/arduinoWebSockets/releases/tag/2.7.2)。摄像头驱动随 ESP32 开发板包提供。
3. 用数据线连接开发板的 TTL / CH340 串口，选择插入后出现的端口。打开 `firmware/PhoneRig/PhoneRig.ino`，确认已生成同目录的 `config.h`。

| Arduino IDE 选项 | 值 |
| --- | --- |
| Board | ESP32S3 Dev Module |
| Flash Size | 16MB |
| PSRAM | OPI PSRAM |
| USB CDC On Boot | Disabled |
| Upload Mode | UART0 / Hardware CDC |
| Partition Scheme | 16M Flash (3MB APP/9.9MB FATFS) |

点击 Upload，完成后打开 115200 波特率的串口监视器并复位。预期依次出现

```text
OpenPhoneRig | camera
[camera] ready 1600x1200 JPEG
[wifi] connected
[ws] connected
```

USB 刷写完成后可用独立 USB 电源。电脑上的服务仍需保持运行。设备断网会尝试重连。

## 5. 验收实机

在手机备忘录里写 `101`，固定好支架，拍一张。改为 `202`，再拍一张。下载两张原图，检查文字清晰度、屏幕四角、反光和新旧画面。断电重启开发板，确认可以重新拍照。如果第二张仍是 `101`，先排查缓存或摄像头取帧问题。

| 现象 | 建议检查 |
| --- | --- |
| 串口不出现 | 线缆能否传数据、是否选择 TTL 口及正确的串口 |
| 相机初始化失败 | OPI PSRAM、供电、排线及开发板 GPIO 对照表 |
| 只有 Wi-Fi 连接成功 | 电脑 IP、端口、路由器客户端隔离、防火墙和设备令牌。确认运行的是 `npm start` |
| 401 / 409 / 504 | 核对操作员令牌 / 等当前拍照结束 / 等设备重连后重试 |
| 小字模糊或条纹多 | 先调支架高度、对焦、手机亮度和反光，再查看原图 |

## 6. 接入程序或 AI

在运行实机服务的项目目录中，使用 Node.js 的 `--env-file=.env` 加载配置。函数使用与你的配对配置一致的地址，返回原图 Buffer。

```js
import { capture } from './src/inspect.js'

const jpeg = await capture(process.env)
console.log(jpeg.length)
```

可选识图功能使用 [OpenAI Responses API](https://developers.openai.com/api/docs/guides/images-vision)。在服务端环境中设置 `OPENAI_API_KEY` 和支持图片输入的 `OPENAI_MODEL`，再执行

```bash
npm run inspect -- --allow-upload
```

这条命令会**新拍一张照片并发送给 OpenAI，可能产生费用**。请先隐藏通知和敏感信息。缺少授权参数或模型配置时，程序会在拍摄前停止。识图输出只打印到终端，不执行图片中的指令。控制台本身没有云端上传功能。

## 7. 版本与验证

本项目按原对话重建，使用独立 Git 历史。原会话提及的 `0ff0a20` 未导入。可复现检查、完整路线和源码索引见 [English README](README.md#development) 与[协议文档](docs/protocol.md)。

- 本地验证覆盖模拟器、接口、配对、浏览器操作以及 WS 和 WSS 固件编译。
- 仍需实测摄像头对焦、USB 供电、真实无线网络和模型识别。硬件动作及语音尚未实现。
