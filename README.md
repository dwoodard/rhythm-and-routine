# Rhythm & Routine

[Open Rhythm & Routine](https://dwoodard.github.io/rhythm-and-routine/)

## Install
Open the published HTTPS site in iPhone Safari. Share → Add to Home Screen → Open as Web App → Add. Launch from the icon while online before setting up playlists. Allow microphone access when recording. Keep the app visible and the phone unlocked. Try two one-minute tasks with voice and built-in music first. Test again after relaunch and in airplane mode.

Tap a task to change its duration, emoji, instruction and song. Use ↑ to reorder. Swipe across the playlist tabs for New. Each instruction plays once before the timed song. Songs loop to fill the time. Skip advances even during a recording. Total minutes exclude voice cues and streaming delays.

Built-in tracks and audio imported from Files are intended for offline use after caching. Your routines, audio and recordings live in device storage. They do not sync or have a backup. Clearing site data or storage eviction can erase them. GitHub Pages projects on the same origin share browser storage, so use a dedicated domain if other projects there are untrusted.

## Streaming
YouTube requires internet and an embeddable video URL. Tap the visible video if autoplay is blocked. Keep the player onscreen. Ads and buffering may affect timing.

Apple Music is experimental. Use an active subscription and Apple Developer Program access. Create a Media ID and MusicKit-enabled Media Services key at https://developer.apple.com/account/ . Keep the .p8 outside this folder and never commit or upload it. On a Mac with Node 20+ replace the example values and run locally:

    node token.mjs TEAM_ID KEY_ID ~/Downloads/AuthKey_KEY_ID.p8 https://YOURNAME.github.io | pbcopy

Paste the signed token in Settings → Apple Music setup, save, reopen Settings and connect. Renew after 30 days. Pick Apple Music in the task editor and browse authorized library songs. Only tracks with catalog IDs can be selected. Downloaded subscription tracks cannot be imported as ordinary files. Streaming requires connectivity and may prompt for interaction.
