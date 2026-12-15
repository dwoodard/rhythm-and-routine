# Rhythm & Routine

[Open the app](https://dwoodard.github.io/rhythm-and-routine/) in Safari. Use Share → Add to Home Screen before importing music or recording instructions. The installed app and Safari can have separate storage.

## My songs

The app includes the compressed MP3 files in `songs/`. They appear automatically in the song picker when adding or editing a task and stream only when played instead of being pre-cached with the app.

The default Morning and Evening examples use songs from this bundled library together with the bundled Hope voice instructions. The former generated `rise` and `drift` example tracks are no longer used.

Open Songs to preview included tracks or import additional audio files. Leave the app open while imported files are decoded and compressed locally. The app encodes mono MP3 at 64 kbps (about 480 KB per minute) and keeps smaller MP3s as they are. Original files are untouched. Each task can select as many included or imported tracks as needed. Imported files never go to GitHub. Keep originals, since deleting site data removes imported songs and recordings.

## Voice instructions

Each task can use one of the bundled Hope voice instructions or a personal recording. Bundled instructions are tiny mono MP3 files cached with the app for offline playback. Choosing Hope replaces a recording for that task, and recording a new instruction replaces the Hope selection.

Older video selections keep their titles until you choose local copies or remove the entries. The app never streams a video or substitutes music. For a routine containing missing files, open each flagged task, select matching songs and save. The time includes your recorded cue followed by each complete song.

## Deployment

Serve the repository root on gh-pages. Update script versions and service worker cache together. Regenerate `bundled-songs.js` when files in `songs/` change. The `music/` directory contains the client-side MP3 encoder.

The encoder uses [LAME](https://lame.sourceforge.net/) via the unmodified [lamejs 1.2.1](https://www.npmjs.com/package/lamejs/v/1.2.1) standalone library under the [LGPL](music/LICENSE.txt). [Source package](https://registry.npmjs.org/lamejs/-/lamejs-1.2.1.tgz).
