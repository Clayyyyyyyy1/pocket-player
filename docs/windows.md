# Desktop installation — 1.2.0 preview

Desktop editions use Rust and Tauri 2, native audio for folder tracks, and platform webviews rather than a bundled Chromium runtime.

| Edition | Download | Size / format |
| --- | --- | --- |
| Windows x64 installer | [Pocket-Player-Windows-Setup-x64.exe](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Windows-Setup-x64.exe) | 3.32 MiB |
| Windows x64 portable | [Pocket-Player-Windows-Portable-x64.exe](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Windows-Portable-x64.exe) | 12.84 MiB |
| Linux amd64 DEB | [Pocket-Player-Linux-amd64.deb](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Linux-amd64.deb) | 4.46 MiB |
| Linux x86-64 AppImage | [Pocket-Player-Linux-x86_64.AppImage](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Linux-x86_64.AppImage) | 83.85 MiB |
| macOS Apple Silicon | [Pocket-Player-macOS-arm64.dmg](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-macOS-arm64.dmg) | DMG |
| macOS Intel | [Pocket-Player-macOS-x64.dmg](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-macOS-x64.dmg) | DMG |
| Chromebook / USB | [Pocket Player.html](https://github.com/Clayyyyyyyy1/pocket-player/raw/refs/heads/main/Pocket%20Player.html) | Standalone HTML |

Windows requires WebView2. The Linux packages were built on Ubuntu 26.04 under WSL2; older distributions may not be compatible. The macOS packages are DMGs, not the previous ZIP archives. Apple Silicon was cross-built on Intel macOS; both DMGs passed executable architecture and image verification, but native playback remains untested.

## Install

- Windows: launch the installer or portable EXE normally.
- Linux: install the DEB using your package manager, or make the AppImage executable and launch it. Some distributions require FUSE support.
- macOS: select the chip type in About This Mac, download the matching DMG, mount it, and move the app to Applications.

Preview packages are not commercially signed or notarized. Follow OS and managed-device policies; use the offline HTML edition if the desktop build cannot launch normally. Select a music folder to begin.

See [Rust build instructions](../rust-desktop/README.md), [compatibility](compatibility.md) and [changelog](../CHANGELOG.md).
