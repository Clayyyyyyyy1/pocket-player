# Offline USB Music Player

A portable, offline music player for USB storage and browser-based playback, including ChromeOS where local HTML and USB access are permitted.

## Getting started

1. Download or clone this repository to a USB drive.
2. Add your own legally obtained MP3 files to `Music/`.
3. Open `index.html` in Chrome and select the Music folder when prompted.
4. Play a track. No network, installation or administrator access is required by the application.

Managed devices may restrict local pages or removable storage. Follow your school's device and listening policies.

## Architecture

- `index.html`: application shell
- `css/`: local styles
- `js/`: library, metadata, player, playlist and application logic
- `assets/`: local artwork and icons
- `vendor/`: optional locally bundled dependencies
- `Music/`: personal music files (excluded from Git)
- `Playlists/`: exported playlist files (excluded from Git)
- `docs/`: compatibility testing and roadmap

The application uses ordinary browser file input and object URLs; it does not attempt to bypass browser security restrictions. File access is user-selected each session. No telemetry or remote assets.

## Status

Initial scaffold. Chromebook playback and removable-storage compatibility must be tested on the target device.
