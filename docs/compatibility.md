# Compatibility checklist — 1.2.0 preview

| Edition | Build status | Runtime validation |
| --- | --- | --- |
| Windows x64 installer and portable | Compiled and published | Windows local playback exercised; complete installation testing pending |
| Linux DEB and AppImage | Compiled and published | AppImage started in Ubuntu 26.04 WSL2; native Linux and DEB testing pending |
| macOS Intel DMG | Compiled, verified | Native installation/playback pending |
| macOS ARM64 DMG | Cross-compiled on Intel macOS, verified | Native Apple Silicon installation/playback pending |
| Chromebook / USB HTML | Self-contained redesigned launcher | Actual target Chromebook playback and permission tests pending |

Check the [release](https://github.com/Clayyyyyyyy1/pocket-player/releases/tag/v1.2.0-windows-preview) and [Actions](https://github.com/Clayyyyyyyy1/pocket-player/actions) for assets and build records.

## Runtime acceptance checklist

- [ ] Launch normally and select a local music folder; test offline playback.
- [ ] Test representative formats, album art, search, queue, seek, volume, shuffle and repeat.
- [ ] Verify folder restoration, refresh, removed/disconnected folders and relaunch.
- [ ] Test favorites, playlists and JSON export/import.
- [ ] Verify appearance modes, keyboard accessibility and large libraries.
- [ ] Test Chromebook local HTML and USB only where permitted; ordinary file picker fallback if directory access is unavailable.

No bypass of OS or managed-device security policies is intended. Packages are preview builds, not commercially signed/notarized. Older Linux distributions may be incompatible with the Ubuntu 26.04 build.
