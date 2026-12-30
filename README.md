# Pocket Player — Offline USB Music Player

A lightweight music library and player for a USB drive, designed for standard browser file access and ChromeOS where permitted. No installation, server, build step, account, internet access, or external dependencies.

## Getting started

1. [Download the standalone application](https://github.com/Clayyyyyyyy1/offline-usb-music-player/raw/refs/heads/main/Pocket%20Player.html) and save it directly onto a USB drive. No other repository files are required.
2. Place your legally obtained audio files in the Music folder. Artist/Album folders are recommended.
3. Double-click Pocket Player.html on the USB drive to open the self-contained player in Chrome.
4. Click Music folder and choose the Music directory. If directory selection is unavailable, use Files to select audio files.
5. Select a track or press Play all. You can disconnect from the internet.

On managed Chromebooks, USB storage and local HTML may be restricted. Use this only where your school's policies permit it. This application does not bypass device policies or browser security.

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
- docs/ — roadmap and compatibility checks

## Status

V1.1 multi-format implementation. The standalone launcher contains all six scripts and the stylesheet, with no external resource references. Keep it regenerated when changing the source files. JavaScript syntax and static HTML references checked, plus mock-based library, collections and playback-engine tests. Full browser playback and managed Chromebook compatibility remain unverified. Uncommon ID3 frames, compressed/unsynchronized tags and tags larger than 8 MiB may fall back to filenames. Album grid uses placeholders; embedded artwork appears when a track is selected. No music is bundled.

## Audio formats

Recognized extensions: MP3, FLAC, M4A/M4B, AAC, WAV, OGG/OGA, Opus, WebM, MP4, AIFF/AIF/AIFC and WMA. Playback depends on the browser and the actual codec inside the file. AIFF, WMA, some AAC/MP4 codecs (including ALAC), and unusual WAV codecs may not play; convert unsupported files to MP3 or FLAC. No extra decoder is downloaded or installed. WebM, raw AAC and WMA currently use filename/folder metadata fallback. Files remain local and existing collection identifiers are unchanged.
