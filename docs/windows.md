# Desktop editions (Windows, macOS and Linux)

The desktop edition opens Pocket Player in a dedicated application window using Electron, with the same local music interface as the Chromebook version. It bundles the HTML player and Chromium runtime. No browser tab, network access, login or Node.js installation is needed by the finished app.

## Build status

The desktop source and packaging configuration are available, but binaries are not yet verified or released. Check the repository's [Actions](https://github.com/Clayyyyyyyy1/offline-usb-music-player/actions/workflows/build-desktop.yml) and [Releases](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases) pages for completed builds. Do not treat a source archive as an installer.

| Platform | Planned package | Architecture |
| --- | --- | --- |
| Windows | Portable EXE and setup EXE | x64 |
| macOS | DMG | Apple Silicon (arm64) and Intel (x64) |
| Linux | AppImage and DEB (Debian/Ubuntu/Mint) | x64 |

Builds are unsigned unless signing is configured. macOS Gatekeeper and Windows SmartScreen may reject unsigned packages; do not bypass device policies. Linux AppImage compatibility varies by distribution. The player depends on Chromium's audio codecs; actual playback and installation on each OS need testing.

## For developers

Install Node.js 22 or newer on the target platform. In the repository root, open a terminal:

```sh
cd desktop
npm install
npm start
npm run dist
```

npm's prepare script copies the Chromebook-compatible standalone HTML into the desktop project. Build output goes to desktop/dist. Internet access is necessary to obtain build tools, not to use the finished player. The app does not include an updater or any music downloads.

The Chromebook HTML edition is separate and stays installation-free; desktop executables do not run natively on ChromeOS.
