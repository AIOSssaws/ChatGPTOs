# ChatGPTOS

A lightweight, Apple-inspired browser desktop for Chromebook and other devices.

## Features

- Minimal desktop-style workspace and app navigation
- AI assistant connected to the OpenAI API using your own API key
- Discover page with live Hacker News top stories
- Local notes and task lists
- Responsive layout for desktop and mobile screens
- No build step or package installation required

## Run on your Chromebook

1. Open the repository in GitHub.
2. Download the repository ZIP, or clone it in the Chromebook Linux terminal:
   ```bash
   git clone https://github.com/AIOSssaws/ChatGPTOs.git
   cd ChatGPTOs
   ```
3. Open `index.html` in Chrome. You can also serve it locally:
   ```bash
   python3 -m http.server 8000
   ```
4. Visit `http://localhost:8000`.

## Connect the AI assistant

1. Create an API key in your OpenAI developer account.
2. In ChatGPTOS, open **Settings**.
3. Paste your key and save the connection.
4. Open **AI Assistant** and start chatting.

API usage may incur charges. The key is stored in this browser's local storage and sent directly from the browser to the OpenAI API. This is intended for personal local use, not a public multi-user deployment. Anyone with access to the browser profile may be able to access the stored key. For a public app, move API requests to a secure server and keep the key there.

## Publish with GitHub Pages

1. Open **Settings → Pages** in the repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select `main` and `/ (root)`, then save.
4. Wait for GitHub Pages to publish the site. The URL will appear in the Pages section.

## Storage and privacy

Notes, tasks, and settings are saved in the browser's local storage on the device. They are not synced between devices. The Discover page retrieves public story data from the Hacker News Firebase API.

## Project files

- `index.html` — app structure
- `styles.css` — responsive interface
- `app.js` — navigation, local data, news, and AI API integration

## License

Add a license file if you want to specify reuse and distribution terms.