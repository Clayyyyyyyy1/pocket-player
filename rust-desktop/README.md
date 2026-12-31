# Pocket Player — experimental Rust desktop

This is the first migration milestone, not a release or a replacement for the working Electron/HTML editions. All files are isolated in this directory. The root standalone HTML is deliberately byte-for-byte unchanged. The stage script copies the existing redesigned modular frontend and changes only its desktop bridge in the generated dist folder.

## Implemented

- Tauri 2 application shell using the platform WebView; no bundled Chromium.
- Native Rust folder selection, recursion, audio-extension filtering, refresh, and SQLite persistence of the selected folder and file catalog. A complete successful scan commits the catalog; unavailable folders leave the previous catalog intact. No music files are modified.
- Read-only file access using opaque per-session IDs; no general file, shell, updater or network API exposed to the renderer. Symlinks and escaping canonical paths are excluded. Metadata reads are limited to 8 MiB per request.
- Local media URI handler with byte-range and HEAD responses. This is transitional webview playback, not the final Rust audio engine. Non-range GET requests exceeding 64 MiB are rejected; cross-platform custom-scheme playback, seeking and codec support must be validated before shipping.
- Existing home, artwork, collections, refresh, and system/scheduled appearance UI reused without changes to the browser edition.
- Separate development app identifier and data directory. Existing Electron settings are not automatically imported; export/import collections remains available.
- Generated transparent development-only system icon, not a product logo.

## Local development (no GitHub Actions)

Install the current stable Rust toolchain, Node.js 22+, and the Tauri prerequisites for your operating system: https://v2.tauri.app/start/prerequisites/

From this directory:

    npm run stage
    npm run check
    npm test
    npm run dev

These are local commands; Cargo may download build dependencies on the first run. The player itself is intended to be offline. The Rust compiler, system WebView development libraries and native audio/runtime tests are required before claiming compatibility. No Cargo.lock is fabricated; generate and commit it after a real dependency resolution. The Tauri configuration intentionally disables packaging.

## Remaining milestones

1. Compile and run on Windows, macOS and Linux; exercise native folder persistence, ranges, disconnected drives, metadata, themes, and 1,000+ track performance.
2. Replace JavaScript metadata parsing with Rust (evaluate Lofty) and implement a persistent tag/artwork cache. The current SQLite catalog stores file inventory, not parsed tags; startup still scans the folder and the UI reads tags.
3. Implement a native Rust audio engine (evaluate Rodio/CPAL and Symphonia), test output-device changes, playback/seek/pause, shuffle/repeat, volume and codec parity. Preserve the browser audio backend for standalone HTML.
4. Add opt-in local package scripts and verify six outputs: Windows installer and portable executable, macOS ARM64 and Intel, Linux DEB and AppImage. A portable Windows executable may require installed WebView2; Linux requires compatible WebKitGTK/GStreamer until native decoding is complete.
5. Compare installer size, startup, RAM, CPU and scanning against Electron on actual machines. Audit dependency licenses and offline security, pin resolved dependencies, and test unsigned platform distribution.
6. Only after explicit approval, enable packaging/publishing and update the distribution website.

No GitHub workflows have been added, dispatched or modified.
