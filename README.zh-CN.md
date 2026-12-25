# OpenPhoneRig

**在电脑上点一下，就能拍下手机屏幕。** 把一个小型无线摄像头固定在手机上方，在电脑浏览器里点击「拍摄画面」，就能看到手机此刻的样子。iPhone 和安卓手机都可以，手机上无需安装应用。

**[直接体验在线演示](https://pansalegrand.github.io/OpenPhoneRig/#lang=zh)** · [动手搭建](docs/setup.zh-CN.md) · [English](README.md)

## 不买硬件，先试一下

1. 用手机或电脑[打开演示](https://pansalegrand.github.io/OpenPhoneRig/#lang=zh)。画面里有一部示例手机，测试码是 **101**。
2. 点击**拍摄画面**，测试码会变成 **202**。接上真实摄像头后，这个按钮就能拍下桌上手机的新画面。
3. 点击**旋转**调整预览方向，或者点击**下载原图**把照片保存到本机。

演示只用两张内置图片。无需登录、安装软件、开放摄像头权限或申请 AI 账号。

[![点击体验在线演示。示例手机显示测试码 101，橙色的「拍摄画面」按钮可以切换到下一张图。](docs/preview-zh.png)](https://pansalegrand.github.io/OpenPhoneRig/#lang=zh)

## 可以用来做什么？

- **记录新手机的设置过程。** 哪怕还没装应用，也可以把每一步拍下来，做成操作说明。
- **拍下报错信息。** 手机固定在支架上，电脑上点一下就能拍下出错时的画面，无需碰手机。
- **对比操作前后的变化。** 在测试手机上操作前后各拍一张，下载后对照查看。

这个版本**每次拍一张照片**。手机仍由你自己操作，目前没有实时视频、自动点击、滑动或输入功能。

## 拍自己的手机要准备什么？

![手机平放在支架下方，摄像头通过 Wi-Fi 将照片传到电脑。](docs/desk.svg)

需要一台电脑、一块带摄像头的开发板、一根 USB 数据线、一个支架和可信的无线网络。开发板、线缆和支架合计约 **18–26 美元**，运费和税费另计。首次搭建要在电脑上安装两个程序，再通过 USB 把拍照程序写入开发板。之后开发板接上 USB 电源即可，电脑上的服务需要一直运行。

**[查看图文搭建指南](docs/setup.zh-CN.md)**，里面有购物清单、Mac 和 Windows 的操作步骤，以及第一张实拍照片的验收方法。软件已通过自动化测试，实物摄像头的对焦、清晰度和无线传输稳定性仍待验证。购买前建议先读指南。

## 照片会传到哪里？

本地模式通过你的网络把照片传给电脑。服务端不保存历史照片，点击「下载原图」才会在本机保存文件。默认连接未加密，请只在可信、隔离的局域网中使用，不要把服务开放到公网。请只拍摄你有权查看和保存的内容。

AI 识图是可选功能。只有单独执行[允许上传的命令](docs/protocol.md#optional-image-description)，程序才会新拍一张照片并发送给 OpenAI 生成文字描述，可能产生费用。

## 接下来可以做什么？

| 我想… | 从这里开始 |
| --- | --- |
| 不装软件，先试按钮 | [在线演示](https://pansalegrand.github.io/OpenPhoneRig/#lang=zh) |
| 在自己的电脑上运行完整模拟器 | [安装与本地运行](docs/setup.zh-CN.md#在电脑上试拍) |
| 搭建摄像头，或排查连接问题 | [连接摄像头](docs/setup.zh-CN.md#连接摄像头) · [常见问题](docs/setup.zh-CN.md#常见问题) |
| 用自己的程序拍照 | [Node.js 示例和接口说明](docs/protocol.md#operator-api) |
| 提问或反馈实物测试结果 | [选择问题类型，可用中文填写](https://github.com/PansaLegrand/OpenPhoneRig/issues/new/choose) |

[下载最新版本](https://github.com/PansaLegrand/OpenPhoneRig/releases/latest) · [更新记录](CHANGELOG.md) · [参与贡献](CONTRIBUTING.md) · [安全问题](SECURITY.md) · [MIT 许可证](LICENSE) · [自动化测试](https://github.com/PansaLegrand/OpenPhoneRig/actions/workflows/checks.yml)
