# Pocket Player compatibility checklist

Test on the target Chromebook only where school policies permit USB and local playback.

- [ ] Open Pocket Player.html directly from USB in Chrome.
- [ ] Confirm embedded styles and scripts load from the standalone file.
- [ ] Select Music folder using the folder picker.
- [ ] If folder selection is unavailable, test the ordinary audio file picker.
- [ ] Play, pause, seek, change volume, and advance tracks.
- [ ] Verify playback and search with Wi-Fi off.
- [ ] Test a large library and USB removal behavior.
- [ ] Check keyboard navigation and media controls.

No developer mode, flags, extensions or policy changes are required or intended. File and folder permissions are selected by the user. No claim of target-device compatibility until these checks pass.

## Desktop preview validation

Published packages are available in the [release listing](https://github.com/Clayyyyyyyy1/offline-usb-music-player/releases). Packaging success alone is not proof of runtime compatibility.

| Edition | Packaging status | Runtime validation |
| --- | --- | --- |
| Windows x64 portable EXE | Published | Pending documented playback test |
| Windows x64 setup EXE | Published | Pending documented installation/playback test |
| Linux x86-64 AppImage | Published, built in WSL2 | Pending on native Linux |
| Linux amd64 DEB | Published, built in WSL2 | Pending on native Linux |
| macOS Apple Silicon ZIP | Published, experimental | Pending on actual Apple Silicon Mac |
| macOS Intel ZIP | Published, experimental | Pending on actual Intel Mac |

For each desktop edition:

- [ ] Verify normal startup and installation, where applicable.
- [ ] Load a local music folder and play representative supported audio files.
- [ ] Test seek, volume, shuffle, repeat, queue and playlists.
- [ ] Verify offline operation, collection persistence and JSON import/export.
- [ ] Check USB removal and unsupported audio behavior.
- [ ] Confirm normal application exit and relaunch.

macOS previews are not Developer ID signed or notarized. Do not bypass operating-system or managed-device security policies; use the HTML edition if the desktop app cannot run normally.
