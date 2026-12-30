# Roadmap

## Implemented in v1.1

- Standalone offline Chromebook/USB HTML player.
- Local file and folder import, metadata indexing, search, artist and album views, and embedded artwork for the selected track.
- Playlists, favorites, queue, shuffle, repeat and portable JSON import/export.
- Published Windows x64 installer and portable EXE, Linux x86-64 AppImage and DEB, and experimental macOS Apple Silicon and Intel ZIP archives containing .app bundles.

## Next priorities

- Complete installation, playback and compatibility checks on each target platform.
- Verify macOS app bundles on actual Apple Silicon and Intel Macs.
- Improve reproducibility and reliability of future desktop builds.
- Address confirmed bugs and accessibility issues before adding new features.
- Consider release checksums and trusted code signing as the project matures.

No iOS or Android releases are currently planned. Keep the original interface and offline-first behavior. All runtime dependencies must be local, with no server or network requirement. Never commit personal music, playlist exports or credentials.
