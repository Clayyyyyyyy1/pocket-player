# Pocket Player

**Your music. Your device. No internet required.**

A free, open-source, lightweight offline music library and player for your own audio files. No account, streaming subscription or internet connection required for playback.

Developed by **Farkum Productions**. Free and open-source software released under the MIT License.

Created and maintained by [Clayyyyyyyy1](https://github.com/Clayyyyyyyy1).

## Download Pocket Player

### Chromebook / USB — no installation

[![Download Chromebook version](https://img.shields.io/badge/DOWNLOAD-CHROMEBOOK%20%2F%20USB-39764A?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/raw/refs/heads/main/Pocket%20Player.html)

**[Download Pocket Player.html](https://github.com/Clayyyyyyyy1/pocket-player/raw/refs/heads/main/Pocket%20Player.html)** · Open in Chrome or Edge. Works on other operating systems with compatible browsers, too.

### Windows 10 / 11 — x64

[![Download Windows installer](https://img.shields.io/badge/DOWNLOAD-WINDOWS%20INSTALLER-2864B4?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Windows-Setup-x64.exe)

**[Download Windows installer](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Windows-Setup-x64.exe)** · 121.5 MB · Recommended for normal installation.

[![Download Windows portable](https://img.shields.io/badge/DOWNLOAD-WINDOWS%20PORTABLE-2864B4?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Windows-Portable-x64.exe)

**[Download Windows portable](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Windows-Portable-x64.exe)** · 110.5 MB · No installation wizard required.

These are published, unsigned v1.1.0 preview builds, compiled on Windows. Manual installation and full playback validation are not yet documented.

### Linux — x86-64

[![Download Linux AppImage](https://img.shields.io/badge/DOWNLOAD-LINUX%20APPIMAGE-B87524?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Linux-x86_64.AppImage)

**[Download Linux AppImage](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Linux-x86_64.AppImage)** · 125.6 MB · Portable edition.

[![Download Linux DEB](https://img.shields.io/badge/DOWNLOAD-LINUX%20DEB-B87524?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Linux-amd64.deb)

**[Download Linux DEB](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-Linux-amd64.deb)** · 101.2 MB · Installer for Debian, Ubuntu and Linux Mint.

Both Linux packages were built locally using Ubuntu on WSL2 and are published as v1.1.0 previews. Native Linux installation and playback testing remain outstanding.

### macOS — Apple Silicon and Intel

[![Download macOS Apple Silicon](https://img.shields.io/badge/DOWNLOAD-macOS%20APPLE%20SILICON-555555?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-macOS-arm64.zip)

**[Download macOS Apple Silicon](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-macOS-arm64.zip)** · 120.0 MB · ARM64 ZIP for M-series Macs.

[![Download macOS Intel](https://img.shields.io/badge/DOWNLOAD-macOS%20INTEL-555555?style=for-the-badge)](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-macOS-x64.zip)

**[Download macOS Intel](https://github.com/Clayyyyyyyy1/pocket-player/releases/download/v1.1.0-windows-preview/Pocket-Player-macOS-x64.zip)** · 124.7 MB · x64 ZIP for Intel Macs.

Each ZIP contains a macOS .app bundle, packaged on Ubuntu WSL2 using Electron Packager. These are experimental, not Developer ID signed or notarized, and have not been tested on a Mac. Gatekeeper or architecture-specific signing requirements may prevent startup. The HTML edition remains available as an alternative.

[Automated build history](https://github.com/Clayyyyyyyy1/pocket-player/actions/workflows/build-desktop.yml) · [All releases](https://github.com/Clayyyyyyyy1/pocket-player/releases) · [Desktop installation notes](docs/windows.md)

**Mobile platforms:** No iOS or Android releases are currently planned.

## Getting started

You do not need Git, Node.js, a GitHub account or the repository's source-code ZIP to use the published versions.

### Windows

1. Download either the installer or portable EXE above.
2. For the installer, follow the installation wizard and open Pocket Player from the Start menu or desktop shortcut. For the portable version, open the EXE directly.
3. Click **Music folder** and choose the folder containing your audio files.
4. Select a song to begin playback.

The preview executables are unsigned. Windows may display a security warning. Follow your device's security policies and verify the download source.

### Linux

- **AppImage:** Download the file, enable its execute permission (for example, with `chmod +x Pocket-Player-Linux-x86_64.AppImage`), then open it. Some distributions require additional FUSE support.
- **DEB:** Download the file and install it using your distribution's package installer or run `sudo apt install ./Pocket-Player-Linux-amd64.deb` in its download directory.

Open Pocket Player, choose **Music folder**, and select a track. Linux distribution compatibility and playback still require testing.

### macOS

1. In Apple menu > About This Mac, check whether your Mac uses an Apple chip or Intel processor.
2. Download the corresponding ZIP above and extract it using Archive Utility.
3. Move Pocket Player.app to Applications and open it normally.
4. Choose **Music folder** and select your audio files.

These experimental archives are not Developer ID signed or notarized. If macOS blocks the app or it fails to start, use the standalone HTML edition instead; do not bypass security or device policies.

### Chromebook / USB setup

1. Download **Pocket Player.html** using the link above. If the file opens in a browser, save it as an HTML file.
2. Put it on your USB drive and create a folder named `Music` alongside it.
3. Copy your own audio files into `Music`.
4. Open **Pocket Player.html** in Chrome and select **Music folder**.
5. Select your Music directory and play a track.

The app is entirely offline. On managed Chromebooks, use it only if local HTML and USB access are permitted.

## Features

- Folder and multi-format audio import; incremental metadata scanning.
- Search, album and artist browsing, with composer and genre searchable.
- Common ID3v2.3/v2.4 and ID3v1, FLAC Vorbis comments and pictures, Ogg Vorbis/Opus comments and pictures, MP4/M4A tags and artwork, WAV INFO and AIFF text/ID3 tags. Other or unsupported metadata falls back to filenames.
- Playback queue, shuffle, repeat all/one, previous/next, seek, volume, spacebar playback shortcut.
- Favorites, named playlists, and JSON export/import for transferring collections between devices.
- Responsive dark interface, accessible controls and bounded list rendering.
- Audio reads from selected local files using object URLs; no upload or telemetry.

## Portable collections

Browser storage is best effort and can be unavailable or device-specific with local HTML files. Use Export collections and save the JSON to the USB Playlists folder. Import collections on another device and reselect the same Music folder. Track references are based on relative path and file size, so retain folder structure and file names. Imports replace existing collections after confirmation. The app cannot silently write to your USB or reopen files without a user selection.

## Project structure

- Pocket Player.html — standalone USB launcher, with all CSS and JavaScript embedded and a restrictive content security policy blocking network connections.
- index.html — development entry point
- css/styles.css — responsive styling
- js/metadata.js — bounded ID3 parser
- js/metadata-extra.js — additional audio metadata readers
- js/library.js — indexing and search
- js/player.js — playback engine
- js/playlists.js — collections storage and portable export/import
- js/app.js — interface and orchestration
- Music/ and Playlists/ — personal files (excluded from Git)
- desktop/ — Electron desktop application and packaging configuration
- docs/ — roadmap and compatibility checks

## Status

V1.1 multi-format implementation. All six desktop preview packages are published for Windows, Linux and macOS, alongside the standalone Chromebook/USB HTML. The macOS archives are experimental and runtime validation on actual Macs is outstanding. The standalone launcher contains all six scripts and the stylesheet, with no external resource references. Keep it regenerated when changing the source files. JavaScript syntax and static HTML references checked, plus mock-based library, collections and playback-engine tests. Full browser playback and managed Chromebook compatibility remain unverified. Uncommon ID3 frames, compressed/unsynchronized tags and tags larger than 8 MiB may fall back to filenames. Album grid uses placeholders; embedded artwork appears when a track is selected. No music is bundled.

## Audio formats

Recognized extensions: MP3, FLAC, M4A/M4B, AAC, WAV, OGG/OGA, Opus, WebM, MP4, AIFF/AIF/AIFC and WMA. Playback depends on the browser and the actual codec inside the file. AIFF, WMA, some AAC/MP4 codecs (including ALAC), and unusual WAV codecs may not play; convert unsupported files to MP3 or FLAC. No extra decoder is downloaded or installed. WebM, raw AAC and WMA currently use filename/folder metadata fallback. Files remain local and existing collection identifiers are unchanged.

## License

Pocket Player's original source code is available under the [MIT License](LICENSE). You may use, modify and redistribute it, including commercially, subject to the copyright and license notice requirements. Third-party components remain subject to their respective licenses. No music is included.

### Development branch: remembered music folder and refresh

The development source adds a Refresh button beside Music folder. Desktop editions save the last explicitly selected folder locally in the application's user-data directory and restore it at startup. Refresh reuses unchanged track metadata and does not interrupt current playback. Missing or disconnected folders leave playlists and favorites intact. Browser editions can store a directory handle in IndexedDB when supported; browser permission prompts and file-picker fallback still apply. Previously selected individual files are temporary. Published v1.1.0 installers and the distribution website remain unchanged until a separate build/release is approved.

### Development interface

Light glass-inspired design with a local Home screen, embedded artwork, recent listening and imports, favorites, and a persistent playback bar. Appearance defaults to Follow device and responds to OS changes; Always light, Always dark, and a user-defined local-time schedule are available in Appearance. No location or network access is used. The first import is treated as newly added; subsequent imports retain locally saved first-seen times. No accounts, genres view, notifications or lyrics. No release assets or website changes are included.
