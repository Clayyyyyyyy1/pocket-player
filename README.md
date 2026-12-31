# Pocket Player

**Your music. Your device. No internet required.**

Pocket Player is a free, open-source, offline music library and player for your own audio files. Developed by Farkum Productions, maintained by [Clayyyyyyyy1](https://github.com/Clayyyyyyyy1), and released under the MIT License.

## Download Pocket Player

**Version 1.2.0 Preview** — redesigned interface and Rust/Tauri desktop rebuild.

[Official download website](https://pocket-player.pages.dev/) · [Release and assets](https://github.com/Clayyyyyyyy1/pocket-player/releases/tag/v1.2.0-windows-preview) · [Changelog](CHANGELOG.md) · [Installation notes](docs/windows.md)

| Edition | Download | Size / format |
| --- | --- | --- |
| Windows x64 installer | [Pocket-Player-Windows-Setup-x64.exe](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Windows-Setup-x64.exe) | 3.32 MiB |
| Windows x64 portable | [Pocket-Player-Windows-Portable-x64.exe](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Windows-Portable-x64.exe) | 12.84 MiB |
| Linux amd64 DEB | [Pocket-Player-Linux-amd64.deb](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Linux-amd64.deb) | 4.46 MiB |
| Linux x86-64 AppImage | [Pocket-Player-Linux-x86_64.AppImage](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-Linux-x86_64.AppImage) | 83.85 MiB |
| macOS Apple Silicon | [Pocket-Player-macOS-arm64.dmg](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-macOS-arm64.dmg) | DMG |
| macOS Intel | [Pocket-Player-macOS-x64.dmg](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.2.0-windows-preview/Pocket-Player-macOS-x64.dmg) | DMG |
| Chromebook / USB | [Pocket Player.html](https://github.com/Clayyyyyyyy1/pocket-player/raw/refs/heads/main/Pocket%20Player.html) | Standalone HTML |

The historical release tag is retained to keep existing download URLs working. Desktop builds are unsigned previews (macOS is not Developer ID signed or notarized); verify the source and respect device security policies. Native macOS installation/playback and broad Linux compatibility remain unverified.

## Getting started

- **Windows 10/11 x64:** Download the installer or portable EXE; WebView2 must already be installed. Open Pocket Player, select Music folder, and play a track.
- **Linux x86-64:** For a compatible Debian/Ubuntu-based distribution, install the DEB with the package manager or `sudo apt install ./Pocket-Player-Linux-amd64.deb`. For AppImage, enable execute permission and open it; FUSE or extraction support may be required. Builds were made on Ubuntu 26.04 WSL2; older distributions may not work.
- **macOS:** Check Apple menu > About This Mac, choose the matching ARM64 or Intel DMG, open it, and copy the application to Applications. Launch normally; if security policy prevents startup, use the HTML edition.
- **Chromebook / USB:** Save Pocket Player.html, open it in Chrome or Edge and select your music folder (or individual files). No installation or network connection is required for playback. On managed devices use only if permitted.

## Features

- Local folder import, refresh and remembered library; browser directory-handle restoration depends on permissions and browser support.
- Home with recent listening and newly added tracks, artist and album browsing, embedded artwork, search, and a persistent playback bar.
- Light, dark, device-following and local-time-scheduled appearance.
- Queue, shuffle, repeat, favorites, playlists, portable JSON collection import/export.
- Native desktop metadata cache and folder playback; browser edition uses local file APIs and browser codecs.
- No account, music downloads, telemetry or network requirement during playback. No music is bundled.

Playback depends on the actual codec and platform. Native playback supports common MP3, FLAC, WAV, AAC/MP4, Vorbis and other Symphonia formats; less common codecs and device switching need validation. Browser playback depends on the browser. Unsupported metadata can fall back to filenames.

## Portable collections

Use Export collections to save JSON backups, and Import collections to transfer them. Keep your music folder structure and file names; importing replaces collections after confirmation. Desktop native catalog IDs and browser identifiers may differ, so cross-edition matching needs testing. Browser storage is best-effort; the HTML edition cannot silently write to USB or bypass permission prompts.

## Development

- `Pocket Player.html` — self-contained browser edition.
- `index.html`, `css/`, `js/` — shared redesigned interface.
- `rust-desktop/` — current desktop application, Tauri configuration, native library/audio, tests and local packaging.
- `desktop/` — legacy Electron source, retained for reference.
- `docs/` — compatibility checklist, installation notes and roadmap.

For native builds install stable Rust, Node.js 22+, and [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). See [Rust build instructions](rust-desktop/README.md). From the repository root:

```sh
cd rust-desktop
npm install
npm run check
npm test
npm run dev
npm run package
```

Keep personal music, generated packages, local collection exports and credentials out of Git. Regenerate the standalone HTML when shared browser code changes.

## Status and compatibility

All six desktop variants compiled; Windows was exercised locally, Linux AppImage started in WSL2, and both macOS DMGs passed build and architecture verification. Native Mac playback, wider Linux compatibility, managed Chromebook testing, and comprehensive codec checks remain open. See [compatibility checklist](docs/compatibility.md). This is preview software; no iOS or Android release is planned.

## License

Original source: [MIT License](LICENSE). Third-party components retain their own licenses.
