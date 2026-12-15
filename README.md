# Rhythm & Routine

[Open the app](https://dwoodard.github.io/rhythm-and-routine/) in Safari. Use Share → Add to Home Screen before importing music or recording instructions. The installed app and Safari can have separate storage.

## My songs

Open Songs, choose one or more audio files and leave the app open while each is decoded and compressed locally. The app encodes mono MP3 at 64 kbps (about 480 KB per minute) and keeps smaller MP3s as they are. Original files are untouched. Play a preview from Songs. Each task can select as many tracks as needed from the same on-device collection. Files never go to GitHub. Keep originals, since deleting site data removes songs and recordings.

Older video selections keep their titles until you choose local copies or remove the entries. The app never streams a video or substitutes music. For a routine containing missing files, open each flagged task, select matching songs and save. The time includes your recorded cue followed by each complete song.

## Deployment

Serve the repository root on gh-pages. Update script versions and service worker cache together. The music directory contains the client-side MP3 encoder. It is public. Keep personal music outside the repository.

The encoder uses [LAME](https://lame.sourceforge.net/) via the unmodified [lamejs 1.2.1](https://www.npmjs.com/package/lamejs/v/1.2.1) standalone library under the [LGPL](music/LICENSE.txt). [Source package](https://registry.npmjs.org/lamejs/-/lamejs-1.2.1.tgz).
