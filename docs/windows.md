# Desktop editions (Windows, macOS and Linux)

The desktop edition opens Pocket Player in a dedicated application window using Electron, with the same local music interface as the Chromebook version. It bundles the HTML player and Chromium runtime. No browser tab, network access, login or Node.js installation is needed by the finished app.

## Build status

Windows x64 portable and installer builds and Linux x86-64 AppImage and DEB builds have been compiled locally and published as previews. The Linux packages were built in Ubuntu on WSL2. Apple Silicon and Intel macOS .app bundles were cross-packaged in Ubuntu WSL2 with Electron Packager and published as ZIP archives. They are experimental, not Developer ID signed or notarized, and not validated on real Macs. Manual installation and playback validation remains outstanding. Check the repository's [Actions](https://github.com/Clayyyyyyyy1/offline-usb-music-player/actions/workflows/build-desktop.yml) and [Releases](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases) pages for completed builds. Do not treat a source archive as an installer.

| Platform | Package | Status |
| --- | --- | --- |
| Windows x64 | [Portable EXE](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Windows-Portable-x64.exe) | Published preview |
| Windows x64 | [Setup EXE](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Windows-Setup-x64.exe) | Published preview |
| macOS Apple Silicon | [ARM64 ZIP](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases/download/v1.1.0-windows-preview/Pocket-Player-macOS-arm64.zip) containing .app | Experimental preview |
| macOS Intel | [x64 ZIP](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases/download/v1.1.0-windows-preview/Pocket-Player-macOS-x64.zip) containing .app | Experimental preview |
| Linux x86-64 | [AppImage](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Linux-x86_64.AppImage) | Published preview |
| Linux amd64 | [DEB](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Linux-amd64.deb) (Debian/Ubuntu/Mint) | Published preview |

Builds are unsigned unless signing is configured. macOS Gatekeeper and Windows SmartScreen may reject unsigned packages; do not bypass device policies. Linux AppImage compatibility varies by distribution. The player depends on Chromium's audio codecs; actual playback and installation on each OS need testing.

## macOS installation

Choose the archive matching the processor shown in About This Mac. Extract using Archive Utility, move Pocket Player.app to Applications and launch normally. These archives are not notarized or validated on actual Macs; if macOS prevents launch, use the HTML edition instead. Do not bypass security policies.

The automated build configuration still targets DMG packages for macOS; these manually published ZIP archives are a separate distribution format.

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
