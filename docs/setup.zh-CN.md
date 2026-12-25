# 第一次搭建手机拍摄装置

[返回项目介绍](../README.zh-CN.md) · [English](setup.md) · [直接在线体验](https://pansalegrand.github.io/OpenPhoneRig/#lang=zh)

第一部分只需要一台电脑。想拍摄自己的手机时再考虑购买摄像头。目前开发板程序已经编译通过，实物效果仍待验证。

## 在电脑上试拍

[在线演示](https://pansalegrand.github.io/OpenPhoneRig/#lang=zh)只切换两张示例图片。本地模拟器还会运行向摄像头请求照片的程序，用软件模拟摄像头的应答，不会开启电脑摄像头。

### 1. 下载软件和项目

1. [下载 Node.js](https://nodejs.org/en/download)，选择 **24 LTS** 或 **22 LTS**，使用对应系统的安装程序，按默认选项安装。它能让电脑运行这个项目，也包含下一步要用的 `npm`。
2. [下载 OpenPhoneRig 压缩包](https://github.com/PansaLegrand/OpenPhoneRig/archive/refs/heads/main.zip)。Mac 上双击 ZIP，Windows 上右键选择「全部解压」。打开解压后的文件夹，直到能同时看到 `package.json` 和 `README.md`。可以把整个文件夹移到「文稿」或「文档」中。

### 2. 在项目文件夹打开命令窗口

命令窗口可以让你通过粘贴几行文字启动程序。按你的电脑系统操作即可，无需管理员权限。

- **Mac**　按 Command + 空格，输入「终端」并回车。输入 `cd` 后按一次空格，把**包含 package.json 的文件夹**从访达拖进终端，按回车。
- **Windows**　在文件资源管理器里打开包含 `package.json` 的文件夹。点击顶部地址栏，输入 `cmd` 并回车。

### 3. 运行模拟器

依次复制下面两行，每行粘贴后按回车。等第一行执行完毕再输入第二行。第一行负责安装项目需要的软件，首次安装时运行一次即可。

```sh
npm ci
npm run demo
```

保持命令窗口打开。在**这台电脑**的浏览器地址栏输入 `http://127.0.0.1:3000`，右上角可切换中文。看到「设备在线」和「模拟摄像头」后，点击「拍摄画面」，观察测试码是否发生变化。还可以试试旋转、放大预览和下载原图。

![本地模拟器显示模拟手机画面、拍摄和下载按钮以及最新照片的尺寸](console-zh.png)

**只想试用的话，到这里就完成了。** 回到命令窗口按 Ctrl+C 停止。Windows 如提示确认，请按提示操作。下次在同一文件夹打开命令窗口，运行 `npm run demo` 即可。

## 购物清单

![1. 手机平放在桌上。2. 供电的摄像头朝下拍摄。3. 电脑通过无线网络接收照片。](desk.svg)

1. **手机**屏幕朝上放在桌面，无需给手机接线或装应用。
2. **摄像头开发板**固定在支架上，镜头朝下。图中的 USB 线给开发板供电。
3. **电脑**通过 Wi-Fi 请求和显示照片。使用时请保持电脑运行。

| 需要的东西 | 购买时看什么 | 参考预算 |
| --- | --- | ---: |
| 摄像头开发板一块 | [ElectroDragon NWI1249](https://www.electrodragon.com/product/esp32-s3-mini-cam-development-board-ov2640-n16r8/)，ESP32-S3 Mini CAM N16R8，带 OV2640 摄像头 | US$10.80 |
| USB-C 线一根 | 须支持**数据传输**，只充电的线不能写入程序 | US$2–5 |
| 可调俯拍支架一个 | 能夹稳开发板，镜头无遮挡 | US$5–10 |
| 电源 | 首次用电脑的 USB 口，之后可用稳定的 5 V USB 电源 | 可复用 |

合计约 **18–26 美元**，运费和税费另计。板价来自上面的商品页，其余为估算。当前阶段无需购买树莓派、电机、触控笔或存储卡。

**购买前请核对型号。** N16R8 代表内存配置。同样写着 N16R8 的开发板，接线可能不同。本项目使用 [NWI1249 的接线方式](https://w2.electrodragon.com/Board-dat/NWI/NWI1249-dat/NWI1249-dat.md)。初次搭建建议选择清单中的型号。

## 连接摄像头

### 1. 生成配对信息

使用自己管理的可信、隔离网络。开发板需要 2.4 GHz Wi-Fi，并且要能连接到电脑。默认连接会明文传输照片和控制摄像头的令牌。请避开公共或共享网络，不要把端口开放到公网。如需加密传输，请在配对前阅读 [TLS 配置](protocol.md#tls)。

先在命令窗口按 Ctrl+C 停止模拟器。找到**电脑的局域网 IPv4 地址**，通常是四组数字，例如 `192.168.1.50`。请使用你自己电脑显示的地址。

- **Mac**　进入「系统设置 → Wi-Fi → 当前网络的详细信息 → TCP/IP」，查看 IP 地址。也可以在终端输入 `ipconfig getifaddr en0`。
- **Windows**　在命令窗口中输入 `ipconfig`，查看当前连接的无线或有线网卡下的 IPv4 地址。不要复制默认网关。

在项目文件夹的命令窗口里运行

```sh
npm run setup
```

按顺序输入电脑的局域网地址、Wi-Fi 名称和密码，每项输入后按回车。输入密码时屏幕上不会显示字符。

程序将生成电脑用的 `.env` 和开发板用的 `firmware/PhoneRig/config.h`。这两个文件、已配对的项目文件夹和包含密码的编译产物都不要发给别人。若要重新配对，先将两个文件安全移到项目目录外，再重新生成并写入开发板。

### 2. 启动服务并解锁控制台

```sh
npm start
```

打开终端显示的网址，可能与模拟器地址不同。控制台会要求输入**操作员令牌**，相当于让你请求拍照的密码。

用文本编辑器打开 `.env`。Mac 可以在访达按 Command + Shift + 句号显示隐藏文件。Windows 可以右键用记事本打开。只复制 `OPERATOR_TOKEN=` **后面的值**，粘贴到网页中并点击「连接」。刷新网页后要重新输入。还没写入开发板之前显示「设备离线」是正常的。

### 3. 将程序写入开发板

1. 安装 [Arduino IDE](https://www.arduino.cc/en/software/)，用它把相机程序传给开发板。在设置或首选项的 Additional Boards Manager URLs 中添加以下地址。可参考[乐鑫的安装说明](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html)。

   ```text
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```

2. 在开发板管理器里搜索 **esp32**，安装 [esp32 by Espressif Systems 3.3.13](https://github.com/espressif/arduino-esp32/releases/tag/3.3.13)。在库管理器安装 [WebSockets by Markus Sattler 2.7.2](https://github.com/Links2004/arduinoWebSockets/releases/tag/2.7.2)。
3. 用数据线连接开发板的 **TTL / CH340** 接口和电脑。打开 `firmware/PhoneRig/PhoneRig.ino`，确认旁边有刚才生成的 `config.h`。选择插入数据线后新出现的串口。
4. 在「工具」菜单中选择下表设置，点击 **Upload（上传）**。

| 设置 | 选择 |
| --- | --- |
| Board | ESP32S3 Dev Module |
| Flash Size | 16MB |
| PSRAM | OPI PSRAM |
| USB CDC On Boot | Disabled |
| Upload Mode | UART0 / Hardware CDC |
| Partition Scheme | 16M Flash (3MB APP/9.9MB FATFS) |

打开串口监视器，选择 **115200**，按一下开发板的复位按钮。正常情况下依次看到相机就绪、网络和服务连接成功。

```text
[camera] ready 1600x1200 JPEG
[wifi] connected
[ws] connected
```

### 4. 检查第一张实拍照片

- [ ] 在手机备忘录写下 **101**，隐藏私人通知，手机屏幕朝上放在摄像头下方。
- [ ] 看到「设备在线」后点击「拍摄画面」，下载原图。数字是否清楚？手机屏幕四角是否完整？
- [ ] 把数字改成 **202** 再拍一次，确认第二张图已经更新。
- [ ] 拔掉开发板电源后重新接通，保持电脑服务运行，再试一次拍照。

以后只需给开发板供电，在电脑项目文件夹运行 `npm start`。电脑的局域网地址、无线密码、设备令牌或硬件配置发生变化时，才需要重新配对并写入程序。

## 常见问题

| 遇到的问题 | 先试试这个方法 |
| --- | --- |
| 找不到 `npm` | 安装 Node.js，关闭并重新打开命令窗口。 |
| 提示缺少 `package.json` 或锁文件 | Mac 输入 `ls`，Windows 输入 `dir`。确认列表里同时有 `package.json` 和 `package-lock.json`。 |
| 地址已被占用 | 检查另一个命令窗口是否还开着模拟器，按 Ctrl+C 停止。 |
| 浏览器连不上 | 保持命令窗口打开，复制窗口中显示的完整网址。 |
| 找不到串口 | 换一根支持传输数据的线，确认使用 TTL 口，重新插拔后看是否有新端口。 |
| 摄像头启动失败 | 检查开发板型号、OPI PSRAM 选项、供电和摄像头排线。 |
| Wi-Fi 已连接、设备仍离线 | 确认 `npm start` 正在运行，电脑地址没变，路由器允许设备互相访问。查看最后一条串口信息。 |
| 令牌无效 | 从当前的 `.env` 重新复制操作员令牌，去掉名称和等号。 |
| 画面模糊、有条纹 | 调整支架高度、焦距、屏幕亮度和反光，下载原图后再看。 |

[提交问题或分享实物测试结果](https://github.com/PansaLegrand/OpenPhoneRig/issues/new/choose)。可用中文写明卡在哪一步、看到什么。请先删除密码、令牌、网络信息和私人画面。
