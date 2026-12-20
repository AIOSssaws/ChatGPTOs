# ChatGPTOS

A cross-platform AI desktop workspace. Use it in a browser on ChromeOS, Windows, and Linux, or package it as a desktop app for Windows and Linux.

## Supported platforms

| Platform | How to run |
| --- | --- |
| ChromeOS / Chromebook | Open the hosted site in Chrome, or serve locally with Python |
| Windows 10/11 | Use Chrome, Edge, Firefox, or install the Windows desktop package |
| Linux | Use Chrome, Firefox, or install the Linux AppImage/deb package |
| macOS | Use Safari, Chrome, or Firefox |

## Browser version

No build tools are required for the browser version. Download/clone the repository and serve the folder:

```bash
git clone https://github.com/AIOSssaws/ChatGPTOs.git
cd ChatGPTOs
python3 -m http.server 8000
```

Open http://localhost:8000 in Chrome, Edge, Firefox, or Safari. On ChromeOS, this works in Chrome and can be installed as a browser app when the browser offers the install option.

## Windows and Linux desktop app

The Electron wrapper packages the same web app as a desktop application.

Requirements to build: Node.js 20 or newer and npm.

```bash
npm install
```

Run in development:

```bash
npm start
```

Build packages for the current operating system:

```bash
npm run build
```

Build Windows installers (run on Windows):

```bash
npm run build:win
```

Build Linux AppImage and Debian package (run on Linux):

```bash
npm run build:linux
```

Build outputs are placed in `dist/`. Windows and Linux builds are best produced on their respective operating systems or matching CI runners.

## AI provider setup

Open **Settings** and select a provider preset or **Custom OpenAI-compatible API**. Enter the API base URL, API key (if required), and model ID. ChatGPTOS supports providers that expose the OpenAI-compatible `/chat/completions` endpoint. Not every provider API is compatible.

API usage may cost money. The browser build stores credentials in local storage; the Electron build uses the same client-side storage. Do not use this configuration on shared computers or publish API keys. For a public multi-user deployment, implement a secure backend and keep provider keys server-side.

Some providers block direct browser/Electron renderer requests with CORS or other access policies. If a provider blocks requests, use a secure backend proxy rather than disabling browser security.

## Offline behavior

The service worker caches the app shell for repeat visits where supported. AI chat and live Discover stories require an internet connection. Notes and tasks are stored locally in the app/browser profile and are not automatically synced between devices.

## Project files

- `index.html` — app interface
- `styles.css` — responsive styling
- `app.js` — navigation, notes, tasks, news, and AI API integration
- `electron-main.cjs` — desktop app entry point
- `manifest.webmanifest` and `service-worker.js` — installable web app support
- `package.json` — desktop packaging scripts

## License

Add a license file if you want to specify reuse and distribution terms.
