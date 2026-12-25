# Changelog

## [0.1.0](https://github.com/PansaLegrand/OpenPhoneRig/releases/tag/v0.1.0) · 2026-12-25

First public release of OpenPhoneRig.

- Try the controls with two sample pictures in a [browser](https://pansalegrand.github.io/OpenPhoneRig/) or in the downloadable offline demo.
- Use a simulated camera on your computer to test the full request and photo transfer.
- Pair an ESP32-S3 Mini CAM and OV2640 with a Node.js service using separate device and operator credentials. The board software supports plain and TLS connections.
- Capture, rotate, enlarge and download a photo in the English or Chinese console.
- Request the original JPEG from another program, or explicitly allow a new photo to be sent to OpenAI for a text description.
- Follow the illustrated [English](docs/setup.md) or [Chinese](docs/setup.zh-CN.md) setup instructions.

**Validation.** Software tests and firmware compilation cover the camera workflow. Physical optics, Wi-Fi transfer on the board and live AI results still need validation. The current release captures still photos. Touch control and motion are future work.
