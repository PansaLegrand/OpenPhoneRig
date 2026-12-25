# Report a security concern

Use [GitHub's private vulnerability report form](https://github.com/PansaLegrand/OpenPhoneRig/security/advisories/new) for issues involving unauthorized access, exposed camera pictures, credentials or other security risks. Please keep sensitive details out of public issues and pull requests.

Include the version or commit, the mode you used (browser demo, local simulator or board), the expected behavior and what happened. Use sample images and dummy values. Do not include real tokens, passwords, Wi-Fi names or screen contents.

## Keep your setup private

- The web demo uses built-in pictures. It never asks for credentials or access to your camera.
- Run the hardware service on a private, isolated network. Plain HTTP and WS expose pictures and tokens to anyone who can read the traffic. Use [HTTPS and WSS](docs/protocol.md#tls) for encrypted transport. Do not publish the service or open a router port for it.
- Keep `.env`, `firmware/PhoneRig/config.h`, private keys, generated firmware and photos out of public reports. Never share a ZIP of a configured checkout.
- If credentials leak, stop the server. Replace any exposed Wi-Fi password or API key with its provider. Move both configuration files out of the checkout, run `npm run setup` to generate new tokens, upload the new sketch and restart the service.
- The optional image description command sends a new picture to OpenAI with your explicit permission. Hide notifications and sensitive information first.

For ordinary setup questions, [open a public issue](https://github.com/PansaLegrand/OpenPhoneRig/issues/new/choose) with private details removed.
