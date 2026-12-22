# ChatGPTOS

A cross-platform AI desktop workspace with a Windows-inspired interface. Run it locally in a browser on ChromeOS, Windows, or Linux, or package it as a desktop app.

## Run locally in your browser

You need the project files and Python 3. No npm install or build step is needed for the browser version.

### 1. Get the project

Clone it with Git:

```bash
git clone https://github.com/AIOSssaws/ChatGPTOs.git
cd ChatGPTOs
```

Or use **Code → Download ZIP** on GitHub, extract the ZIP, and open a terminal in the extracted `ChatGPTOs` folder.

### 2. Start the local server

**ChromeOS / Chromebook**

1. Open **Settings → Developers → Linux development environment** and turn it on if it is not already enabled.
2. Open the **Terminal** app.
3. If you cloned the project into your Linux home folder, run:

```bash
cd ~/ChatGPTOs
python3 -m http.server 8000
```

**Windows 10/11 (PowerShell or Command Prompt)**

Open a terminal in the folder containing `index.html`, then run:

```powershell
py -m http.server 8000
```

If `py` is not recognized, try `python -m http.server 8000`. If you cloned the repository from a different folder, first use `cd` to move into that folder.

**Linux**

Open a terminal in the project folder and run:

```bash
python3 -m http.server 8000
```

### 3. Open ChatGPTOS

Keep the terminal window open. In Chrome, Edge, Firefox, or another modern browser, visit:

**http://localhost:8000**

The app is being served by your own computer; `localhost` means this device. To stop the server, return to the terminal and press **Ctrl+C**. If port 8000 is already in use, start the server with port 8001 instead and visit `http://localhost:8001`.

### Quick reference

| Platform | Start command | Browser address |
| --- | --- | --- |
| ChromeOS / Chromebook | `python3 -m http.server 8000` | `http://localhost:8000` |
| Windows | `py -m http.server 8000` | `http://localhost:8000` |
| Linux | `python3 -m http.server 8000` | `http://localhost:8000` |

Run the command from inside the project folder (the folder containing `index.html`).

## Optional: desktop app

The Electron wrapper packages the same web app as a desktop application.

Requirements: Node.js 20 or newer and npm.

Install dependencies and run the desktop app:

```bash
npm install
npm start
```

Build a Windows installer (run on Windows):

```bash
npm run build:win
```

Build Linux AppImage and Debian packages (run on Linux):

```bash
npm run build:linux
```

Build outputs are placed in `dist/`. Windows and Linux builds are best produced on their respective operating systems or matching CI runners. These are build commands, not required for browser localhost use.

## Local AI setup (no API key)

Open **AI Assistant** and select **Download / load model**. ChatGPTOS uses the quantized **Qwen 2.5 0.5B Instruct** model through Transformers.js. Inference runs in your browser on your device using WebGPU when available, with automatic WebAssembly CPU fallback.

- No API key, paid AI account, or hosted inference API is required.
- The current quantized model file is about **786 MB**. Your browser may need additional storage for supporting model files.
- The first download requires internet access. Model files are cached by the browser for later sessions. After loading, text generation itself runs on-device; offline startup also depends on the browser having cached the Transformers.js runtime and its WebAssembly files.
- Keep the ChatGPTOS tab open while loading or generating. Performance depends on available RAM and GPU support.
- This is a real generative language model, not a collection of predefined responses.

## Offline behavior

The service worker caches the app shell for repeat visits where supported. The first local model download requires an internet connection. Once loaded, prompts are processed on-device; offline startup also depends on the browser having cached the Transformers.js runtime and its WebAssembly files. Live Discover stories require an internet connection. Notes and tasks are stored locally in the app/browser profile and are not automatically synced between devices.

## Project files

- `index.html` — app interface and in-app local hosting guide
- `styles.css` — responsive styling
- `app.js` — navigation, notes, tasks, news, AI API integration, and command-copy controls
- `electron-main.cjs` — desktop app entry point
- `manifest.webmanifest` and `service-worker.js` — installable web app support
- `package.json` — desktop packaging scripts

## License

Add a license file if you want to specify reuse and distribution terms.
