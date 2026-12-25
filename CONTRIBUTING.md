# Contributing to OpenPhoneRig

**New to GitHub?** A note about where the [setup guide](docs/setup.md) lost you is a useful contribution. [Open a question](https://github.com/PansaLegrand/OpenPhoneRig/issues/new/choose) with the step you tried and what happened. English and Chinese are both welcome. 欢迎用中文提问或反馈实机测试结果。

## Test a physical camera

The most useful result is a first-hand report from a board. Follow the [first-photo checklist](docs/setup.md#4-check-the-first-photos) and choose **Camera test** on the issues page. Tell us the exact board and sensor, whether both codes were legible, whether the corners fit and what happened after reconnecting power. A text report is enough. Never upload a photo with personal information.

## Propose a change

1. Look for an existing issue. For a large hardware or protocol change, describe your idea before investing in parts.
2. Fork the project, start a branch from `main` and keep the change focused. If you change a user-facing step, please update the English and Chinese guides together.
3. Include a test for a changed behavior or describe how you checked it. Say whether you used the sample pictures, local simulator or physical board.
4. Review your diff before opening a pull request. Leave out credentials, Wi-Fi details, private photos, personal logs and binaries built with real credentials.

## Run checks

Use Node.js 22 or 24 with npm and OpenSSL with `-addext` support. From the project directory run

```sh
npm ci
npm test
npx playwright install chromium
npm run test:ui
```

With Chrome already installed on macOS or Linux, skip the browser installation and use `PW_CHANNEL=chrome npm run test:ui`. See the [Arduino CLI instructions](docs/protocol.md#compile) for `npm run firmware:check`. This compiles WS and WSS versions with temporary credentials. It never flashes a board.

| Area | Files |
| --- | --- |
| Local browser console | [web/](web) |
| HTTP service and camera connection | [src/server.js](src/server.js) and [src/camera.js](src/camera.js) |
| Simulated pictures and offline demo | [src/simulator.js](src/simulator.js) and [scripts/build-demo.js](scripts/build-demo.js) |
| Camera firmware | [firmware/PhoneRig/PhoneRig.ino](firmware/PhoneRig/PhoneRig.ino) |
| Tests | [test/](test) and [e2e/](e2e) |

## Releases

Record user-visible changes in [CHANGELOG.md](CHANGELOG.md). Keep the package and console versions consistent. For each release, wait for [checks](https://github.com/PansaLegrand/OpenPhoneRig/actions/workflows/checks.yml) on the target commit and confirm the hosted demo works. Tag that commit with `vMAJOR.MINOR.PATCH`. Attach the tested standalone HTML from `dist/index.html` as `OpenPhoneRig-Demo.html`. GitHub supplies the source archives. Never attach a configured project folder or a paired firmware image.

[Security reports](SECURITY.md) go through the private reporting form.
