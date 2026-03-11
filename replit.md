# VidMax Player

A full-featured mobile video player app built with Expo + React Native.

## Architecture

- **Frontend**: Expo Router (file-based routing), React Native
- **Backend**: Express.js (minimal, primarily serves landing page and static files)
- **State**: React Context (`context/PlayerContext.tsx`) + AsyncStorage for persistence
- **Video**: `expo-video` with `VideoView` + `useVideoPlayer`

## Key Files

### Context
- `context/PlayerContext.tsx` — Global player state: video player instance, library, history, favorites, settings, queue management

### Utils
- `utils/srtParser.ts` — SRT subtitle parser, time formatting, ID generator

### Components
- `components/VideoCard.tsx` — Library video card with progress bar, favorite, delete
- `components/SeekBar.tsx` — Custom draggable seek bar
- `components/SubtitleOverlay.tsx` — Subtitle text overlay
- `components/MiniPlayer.tsx` — Floating mini player bar

### Screens
- `app/index.tsx` — Library (All / Recent / Favorites tabs, search, sort, FAB to add)
- `app/player.tsx` — Full-screen video player with gesture controls
- `app/settings.tsx` — Settings modal (playback, subtitles, library)

## Features

- **Library**: Add videos via DocumentPicker, sort, search, favorites, delete
- **Player**: Full-screen video with expo-video, custom controls overlay
- **Gestures**: Swipe right = volume, swipe left = brightness, double-tap sides = ±10s
- **Controls**: Play/pause, seek bar, skip 10s, next/prev, repeat (Off/One/All), shuffle
- **Speed**: 0.25× to 2×, long-press for instant 2× speed
- **Subtitles**: Load .srt files, delay adjust, font size/color, position
- **Mini Player**: Floating bar when navigated away from player
- **Resume**: Auto-saves and restores playback position per video
- **Watch History**: Tracks recently watched, can be cleared
- **Settings**: Default speed, hardware decoding, subtitle styling

## Theme

Dark theme with electric blue accent (`#5B8CFF`), midnight navy background.

## Workflows

- `Start Backend` — `npm run server:dev` (port 5000)
- `Start Frontend` — `npm run expo:dev` (port 8081)
