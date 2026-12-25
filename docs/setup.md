# Build your first phone camera

[Back to OpenPhoneRig](../README.md) · [中文版](setup.zh-CN.md) · [Browser demo](https://pansalegrand.github.io/OpenPhoneRig/#lang=en)

You can finish the first section with just a computer. Buy parts only if you want to photograph a real phone. The board software compiles, but the physical setup still needs a hands-on test.

## Try it on your computer

The [online demo](https://pansalegrand.github.io/OpenPhoneRig/#lang=en) shows two sample pictures. The local simulator also runs the software that asks a camera for a new picture. It uses a pretend camera on your computer. Your webcam stays off.

### 1. Download two things

1. Install [Node.js](https://nodejs.org/en/download). Choose **24 LTS** or **22 LTS** and the installer for your computer. Keep the default options. Node.js runs OpenPhoneRig. It includes `npm`, the tool used in the next step.
2. [Download the OpenPhoneRig ZIP](https://github.com/PansaLegrand/OpenPhoneRig/archive/refs/heads/main.zip). On a Mac, double-click the ZIP. On Windows, right-click it and choose **Extract All**. Open the extracted folder until you see `package.json` alongside `README.md`. You can move the whole folder to Documents.

### 2. Open a command window in that folder

A command window lets you paste short instructions into your computer. Use the steps for your system. You do not need an administrator window.

- **Mac** — Press Command + Space, type `Terminal` and press Return. Type `cd` followed by one space. Drag the **folder** that contains `package.json` from Finder into Terminal. Press Return.
- **Windows** — In File Explorer, open the folder containing `package.json`. Click the address bar, type `cmd` and press Enter. A Command Prompt opens in that folder.

### 3. Start the simulator

Paste each line below and press Enter. Wait for the first command to finish before entering the second. The first downloads the required software. You only need to do that once per installation.

```sh
npm ci
npm run demo
```

Leave that window open. Copy `http://127.0.0.1:3000` into the address bar of a browser **on this computer**. If you see **Device online** and **Camera simulator**, click **Capture frame**. Look for the test code to change. Use Rotate, Download and the expand button to explore the picture.

![Local camera simulator with the Capture frame button, Download and latest image details](console-en.png)

**Stop here if you only want to try it.** Press Ctrl+C in the command window to stop. On Windows, confirm if asked. Next time, open a command window in the same folder and run `npm run demo`.

## Shopping list

![1. Lay the phone flat. 2. Aim a powered camera down at it. 3. A computer receives pictures over Wi-Fi.](desk.svg)

1. **Your phone** lies face up on the desk. No app or cable goes on the phone.
2. **The camera board** sits on a stand with its lens facing down. The USB lead powers the camera.
3. **Your computer** requests and displays pictures over Wi-Fi. Keep it awake while using the camera.

| What to get | What to look for | Estimated cost |
| --- | --- | ---: |
| One camera board | [ElectroDragon NWI1249](https://www.electrodragon.com/product/esp32-s3-mini-cam-development-board-ov2640-n16r8/) with ESP32-S3 Mini CAM N16R8 and OV2640 camera included | US$10.80 |
| One USB-C cable | Must support **data** as well as charging | US$2–5 |
| Adjustable overhead stand | A clamp that can hold the board steady while leaving the lens clear | US$5–10 |
| Power | Use your computer's USB port or an existing stable 5 V USB supply after setup | Reuse |

Allow US$18–26 before tax and shipping. The board price is from the linked vendor. The other prices are estimates. Skip the motors, stylus, memory card and Raspberry Pi. The camera board has its own small computer.

**Check the model before buying.** N16R8 describes the memory. Boards with that label can wire the camera differently. This project uses the [NWI1249 wiring](https://w2.electrodragon.com/Board-dat/NWI/NWI1249-dat/NWI1249-dat.md). If you are new to electronics, stick with that exact board.

## Connect your camera

### 1. Pair the computer and board

Use a private, isolated network you control. The board needs 2.4 GHz Wi-Fi and a route to your computer. The default setup sends photos and passwords used to control the camera over an unencrypted connection. Avoid public or shared Wi-Fi and never forward the port on your router. For an encrypted setup, read [TLS instructions](protocol.md#tls) before pairing.

Stop the simulator with Ctrl+C. Find your **computer's local IPv4 address**, a set of four numbers such as `192.168.1.50`. Use your own numbers.

- **Mac** — Open System Settings → Wi-Fi → Details for your network → TCP/IP. Find IP address. You can also try `ipconfig getifaddr en0` in Terminal.
- **Windows** — Type `ipconfig` in Command Prompt. Under the connected Wi-Fi or Ethernet adapter, find IPv4 Address. Skip Default Gateway.

In the project command window run

```sh
npm run setup
```

Enter the computer address, the exact Wi-Fi name and the Wi-Fi password. The password stays hidden as you type. Press Enter after each answer.

Setup creates `.env` for the computer and `firmware/PhoneRig/config.h` for the board. Both are private. Never share these files, a ZIP of your configured folder, or software compiled with your password. If you pair again, move both files to a secure location outside the project first, then repeat the upload below.

### 2. Turn on the local service

```sh
npm start
```

Open the address it prints. This address can differ from the simulator address. The console asks for an **operator token**, a generated password that lets you request photos.

Open `.env` with a text editor. In Finder, press Command + Shift + . to show hidden files. On Windows, right-click the file and open it with Notepad. Copy **only the value after** `OPERATOR_TOKEN=`. Paste it into the browser and click **Connect**. The browser forgets it when you reload. **Device offline** is expected before the next step.

### 3. Install the board software

1. Install [Arduino IDE](https://www.arduino.cc/en/software/). This program transfers the camera instructions to the board. In Settings or Preferences, add the following line to **Additional Boards Manager URLs**. [Espressif's instructions](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html) show where to put it.

   ```text
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```

2. In Boards Manager search for **esp32** and install [esp32 by Espressif Systems 3.3.13](https://github.com/espressif/arduino-esp32/releases/tag/3.3.13). In Library Manager install [WebSockets by Markus Sattler 2.7.2](https://github.com/Links2004/arduinoWebSockets/releases/tag/2.7.2).
3. Use the USB data cable to connect the board's **TTL / CH340** port to your computer. Open `firmware/PhoneRig/PhoneRig.ino`. The `config.h` file created in step 1 must be beside it. Select the serial port that appeared when you plugged the board in.
4. In **Tools**, match these options, then click **Upload**.

| Setting | Value |
| --- | --- |
| Board | ESP32S3 Dev Module |
| Flash Size | 16MB |
| PSRAM | OPI PSRAM |
| USB CDC On Boot | Disabled |
| Upload Mode | UART0 / Hardware CDC |
| Partition Scheme | 16M Flash (3MB APP/9.9MB FATFS) |

Open **Serial Monitor**, select **115200** and press the board's reset button. Look for these lines in order.

```text
[camera] ready 1600x1200 JPEG
[wifi] connected
[ws] connected
```

### 4. Check the first photos

- [ ] Put a note with **101** on your phone. Hide personal notifications. Place it face up under the camera.
- [ ] Wait for **Device online**. Click **Capture frame** and download the photo. Can you read the number and see all four screen corners?
- [ ] Change the note to **202**. Capture again. Check that the new picture shows **202**.
- [ ] Unplug the camera, reconnect power and try again without restarting the computer service.

For future sessions, power the camera and run `npm start` in the project folder. Repeat pairing and uploading only if your network address, password, board configuration or device credentials change.

## Troubleshooting

| What happened? | What to try |
| --- | --- |
| `npm` is missing | Install Node.js, close the command window, then open a new one. |
| Missing `package.json` or lock file | Check the folder. On Mac type `ls`, on Windows type `dir`. Both `package.json` and `package-lock.json` should appear. |
| Address already in use | Stop the previous demo with Ctrl+C. Check for another open terminal. |
| Browser cannot connect | Keep the command window open. Copy its exact printed URL into the browser address bar. |
| No serial port | Try a data cable, check the TTL port and look for a new port after reconnecting. |
| Camera fails to start | Check the board model, OPI PSRAM option, power and camera ribbon connection. |
| Wi-Fi connects but the device stays offline | Check `npm start` is running, your computer's address is unchanged and the router permits devices to talk to one another. Check the last serial message. |
| Token rejected | Copy the operator token from the current `.env`, excluding the name and equals sign. |
| Blurry image or bands | Adjust the stand height, focus, light reflections and screen brightness. Inspect the downloaded original. |

[Get help or share a test result](https://github.com/PansaLegrand/OpenPhoneRig/issues/new/choose). Include the step number and what you saw. Remove passwords, tokens, network details and private screen content first.
