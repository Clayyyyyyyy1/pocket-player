# Changelog

## 1.2.0 — 2026-12-31 (Preview)

### Desktop rebuild
- Migrated desktop editions from Electron to Rust and Tauri 2 with platform webviews.
- Native local library catalog and persistent SQLite metadata cache; Lofty metadata and artwork extraction.
- Native folder playback through Rodio/CPAL/Symphonia, with webview fallback for individually selected files.
- Remembered music folder, startup restoration and incremental refresh.
- Smaller artwork cache, reduced decoding concurrency and coalesced playback rendering.

### Interface (desktop and standalone HTML)
- Redesigned Home, library and persistent playback bar; embedded artwork, favorites, recent listening and newly added tracks.
- Light/dark/device appearance and a user-defined local-time schedule.
- Updated offline Chromebook/USB HTML with all scripts and styles embedded. Directory-handle persistence is browser-dependent.
- No account, streaming service, lyrics, notifications or genres view.

### Distribution
- Windows x64 NSIS installer and portable EXE; Linux amd64 DEB and x86-64 AppImage; macOS Apple Silicon and Intel DMG.
- Windows installer reduced from 121.5 MB to 3.48 MB (97.1% smaller); portable from 110.5 MB to 13.46 MB.
- Linux DEB reduced from 101.2 MB to 4.67 MB; AppImage from 125.6 MB to 87.9 MB.
- Windows local build and playback exercised; Linux AppImage started successfully in WSL. Both macOS packages compiled and passed architecture/DMG verification; ARM64 was cross-built on Intel macOS. Native Mac playback, broader Linux compatibility and comprehensive installation tests remain outstanding.
- Preview builds are not commercially signed or notarized. Windows requires WebView2. The Linux builds were produced on Ubuntu 26.04 under WSL2; older distributions may be incompatible. Use the HTML edition where the desktop application cannot run normally.

## 1.1.0 — Previous preview

- Standalone offline HTML and Electron desktop editions.
- Local music import, metadata, search, artist/album browsing, playback queue, favorites, playlists, and portable JSON backups.
- Windows/Linux packages and experimental macOS ZIP archives remain available in the [previous release](https://github.com/Clayyyyyyyy1/pocket-player/releases/tag/v1.1.0-windows-preview).
