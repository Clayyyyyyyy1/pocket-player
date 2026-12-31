# Pocket Player — Rust desktop 1.2.0 preview

This is the current desktop preview source. The shared redesigned UI is copied into a generated desktop frontend. The standalone HTML is a separate browser edition; Electron remains legacy source. See the root README and changelog for release and runtime status.

## Architecture

- Tauri 2 with platform WebView, native Rust file catalog and SQLite remembered folder.
- Lofty metadata parsing and persistent size/mtime-keyed SQLite tag cache. Artwork is extracted on demand and uses the existing UI thumbnail cache. Unsupported tags fall back to the original parser.
- Rodio/CPAL/Symphonia native playback for tracks in selected music folders: play, pause, volume, duration, seek and completion. Queue, shuffle and repeat remain in shared JavaScript. Individual files selected through the browser file picker use webview playback. Some codecs (notably Opus/WebM/WMA) and output-device hot swapping need additional validation; unsupported audio reports a playback error rather than silently playing something else.
- Offline CSP, opaque read-only file tokens, no arbitrary frontend filesystem access. No lyrics, network services or accounts. Existing collections may be transferred through export/import.
- Six local packaging targets: Windows NSIS + executable, macOS ARM64/Intel DMG, Linux DEB/AppImage. Desktop build identifier remains isolated from Electron. No commercial signing or automatic upload from the local packaging script. The portable Windows executable requires WebView2 already available; no runtime installer is bundled.

## Compile and test locally

Install current stable Rust, Node.js 22+, and platform prerequisites: https://v2.tauri.app/start/prerequisites/
Linux additionally needs libasound2-dev for CPAL; use compatible WebKitGTK development libraries per Tauri documentation. On Windows install the MSVC C++ build tools and WebView2; on macOS use Xcode Command Line Tools.

From the repository checkout:

    cd rust-desktop
    npm install
    npm run check
    npm test
    npm run dev

The first commands can download dependencies. Commit actual generated Cargo.lock and package-lock.json after resolving dependencies; neither is fabricated here. All six desktop package targets have compiled; native runtime coverage is incomplete.

## Local packaging (only after runtime testing)

    npm run package

On a matching host, specify an architecture as needed:

    npm run package -- x86_64-pc-windows-msvc
    npm run package -- aarch64-apple-darwin
    npm run package -- x86_64-apple-darwin
    npm run package -- x86_64-unknown-linux-gnu

Install matching Rust targets first (rustup target add TARGET). Outputs are copied to local-packages/TARGET; these are unsigned development artifacts. The local packaging command does not run GitHub Actions or upload files. macOS DMGs replace the older release ZIP format. Generated icons are created by stage.mjs.

## Acceptance tests before release

- Cold launch and automatic folder restore, disconnected drive and reconnect, refresh with additions/removals, duplicate track IDs, playlists/favorites export/import.
- MP3/FLAC/M4A/AAC/WAV/Vorbis/AIFF samples, unsupported codec messaging, embedded art, seek, pause/resume, repeat and shuffled queue, fast track changes, volume, output-device disconnects.
- Light/dark/device/schedule behavior and responsive home/library on all platforms.
- 1,000+ and 10,000+ track scans; compare cold/warm startup, RAM, CPU, installation size and playback to Electron. SQLite stores tags but still enumerates the selected folder on startup. Cover thumbnails currently cache in memory.
- Verify local packaging and unsigned app behavior on actual Windows, macOS and Linux. Audit and update dependencies, fix compilation/runtime defects, add platform tests and resolve any codec gaps before release.

GitHub Actions build records are available for Intel macOS and ARM64 cross-compilation.

## Desktop efficiency benchmark (Windows)

The staged Rust frontend now uses a 64-entry artwork cache, 224px thumbnails, two decoding workers, immediate canvas release, coalesced player-triggered rendering, and no native state polling after pause/finish. The root HTML is unchanged. Memory results vary by workload; the system webview remains a source of fixed overhead.

Before updating, copy the existing portable executable to `local-packages/x86_64-pc-windows-msvc/Pocket-Player-Baseline.exe`. Build locally with `npm.cmd run package` and, from `rust-desktop`, run `& ([scriptblock]::Create((Get-Content .\benchmark-windows.ps1 -Raw)))` in PowerShell. This launches each executable separately, samples total and private working sets and committed private bytes, and attempts to invoke the exact accessible Play button. If unavailable it prompts for playback. Use a settled library, no other player instances, and the same song; verify audible playback. Startup is window appearance only. Shared memory, WMI sampling delays and short-lived processes can affect estimates. No benchmarks are uploaded.
