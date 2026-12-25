# OpenPhoneRig

**Take a photo of your phone screen from your computer.** Place a small Wi-Fi camera above an iPhone or Android phone. Click **Capture frame** in your browser to see what the camera sees. You can leave the phone exactly where it is, with no app to install on it.

**[Try it in your browser](https://pansalegrand.github.io/OpenPhoneRig/#lang=en)** · [Build your own](docs/setup.md) · [中文说明](README.zh-CN.md)

## Try it before buying anything

1. **[Open the demo](https://pansalegrand.github.io/OpenPhoneRig/#lang=en)** on a phone or computer. You should see a sample phone with the code **101**.
2. Select **Capture frame**. The code changes to **202**. With a real camera, this button would take a new photo of the phone on your desk.
3. Select **Rotate** to turn the preview or **Download** to save the original picture.

The demo uses two built-in pictures. It needs no login, installation, camera access or AI account.

[![Try the browser demo. The sample phone shows 101. The orange Capture frame button switches to the next picture.](docs/preview-en.png)](https://pansalegrand.github.io/OpenPhoneRig/#lang=en)

## When would I use this?

- **Document a phone setup.** Save a picture of each step, even before you can install an app on the phone.
- **Show someone an error.** Keep the phone on a stand and capture the message from your computer without touching the screen.
- **Check what changed.** Take a photo before and after an action on a test phone. Compare the two saved pictures.

OpenPhoneRig takes **one picture per click**. You still operate the phone yourself. This version has no live video, tapping, swiping or typing.

## What do I need for a real phone?

![A phone lies under a camera on a stand. The camera sends each picture to a computer over Wi-Fi.](docs/desk.svg)

You’ll need a computer, a small camera board, a USB data cable, a stand and private Wi-Fi. Allow about **US$18–26** for the board, cable and stand, before tax and shipping. You’ll install two programs on your computer and use a USB cable once to put the camera software on the board. After that the board needs USB power, and the computer needs to stay on.

**[Follow the illustrated setup guide](docs/setup.md)** for the shopping list, Mac and Windows instructions, and a first-photo checklist. The software has passed automated tests. We still need to verify focus, picture quality and Wi-Fi reliability on the physical board. Please read the guide before ordering parts.

### Where do my pictures go?

The local setup sends each photo to your computer over your network. The server keeps no photo history. Download saves a copy on your device. The default connection is unencrypted, so use a trusted, isolated network and keep the server off the public internet. Only photograph screens you have permission to capture.

AI is optional. A [separate command](docs/protocol.md#optional-image-description) can send a new photo to OpenAI for a text description. This requires explicit permission and may cost money.

## Choose your next step

| I want to… | Start here |
| --- | --- |
| Try the controls without installing anything | [Open the browser demo](https://pansalegrand.github.io/OpenPhoneRig/#lang=en) |
| Run the full simulator on my computer | [Install and run locally](docs/setup.md#try-it-on-your-computer) |
| Build a camera or fix a connection problem | [Set up the board](docs/setup.md#connect-your-camera) · [Troubleshooting](docs/setup.md#troubleshooting) |
| Take a picture from my own program | [Node.js example and API](docs/protocol.md#operator-api) |
| Get help or share hardware results | [Ask a question or file a report](https://github.com/PansaLegrand/OpenPhoneRig/issues/new/choose) |

[Latest release](https://github.com/PansaLegrand/OpenPhoneRig/releases/latest) · [Changes](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE) · [Automated checks](https://github.com/PansaLegrand/OpenPhoneRig/actions/workflows/checks.yml)
