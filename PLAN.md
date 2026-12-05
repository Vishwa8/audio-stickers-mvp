# Plan: WhatsApp Audio Stickers MVP

## Directory
`/mnt/1.9TB/Dev/audio-stickers-mvp`

---

## 1. Goal
Build a high-performance, mobile-first PWA for WhatsApp Sound Stickers (512x512 Animated WebP + 48kHz Opus) focused on viral Tamil punchlines and reaction memes. Enable users to preview animated stickers with synchronous audio visualization before adding or sharing them to WhatsApp.

---

## 2. Tech Stack
- **Framework**: Next.js 16 (App Router, Turbopack)
- **UI / Core**: React 19, Lucide Icons
- **Styling**: Tailwind CSS v4 (dark mode first, mobile shell layout)
- **Audio Engine**: Web Audio API / HTML5 Audio with live CSS/Canvas audio equalizer wave
- **PWA & Offline**: Manifest, Service Worker caching for instant offline playback
- **Storage / Delivery**: Cloudflare R2 / static public assets (zero egress fees)

---

## 3. Project Structure
```
/mnt/1.9TB/Dev/audio-stickers-mvp/
├── assets/
│   ├── sound_stickers/       # 512x512 Animated WebP + 48kHz Opus pairs + stickers_manifest.json
│   └── audio/                # Standalone voice-note Opus clips
├── app/
│   ├── layout.tsx            # Root shell, dark theme, PWA meta
│   ├── page.tsx              # Feed: Search, category chips, sticker grid
│   ├── manifest.json         # PWA installation config
│   └── sw.ts                 # Offline cache service worker
├── components/
│   ├── SoundStickerCard.tsx  # Tap-to-play card with equalizer wave
│   ├── AudioVisualizer.tsx   # Dynamic audio reactive wave
│   ├── SearchBar.tsx         # Instant client-side search
│   ├── CategoryFilter.tsx    # Filter tags (Vadivelu, Goundamani, Reactions)
│   └── ShareModal.tsx        # WhatsApp export / Web Share API modal
├── hooks/
│   ├── useAudioPreview.ts    # Single-instance audio controller (stops previous plays)
│   └── useFavorites.ts       # LocalStorage sticker favorites
├── data/
│   └── catalog.json          # Pre-indexed sound sticker metadata
└── package.json
```

---

## 4. Execution Phases

### Phase 1: Setup & Data Ingestion
1. Initialize Next.js 16 + React 19 + Tailwind v4 project in `/mnt/1.9TB/Dev/audio-stickers-mvp`.
2. Link the processed `assets/sound_stickers/` into `public/stickers/`.
3. Generate static JSON catalog from `stickers_manifest.json`.

### Phase 2: Audio/Visualizer Engine
1. Build `useAudioPreview` hook ensuring only one sound sticker plays at a time.
2. Build `SoundStickerCard` with:
   - Idle state: Animated WebP paused/first frame with speaker icon.
   - Playing state: WebP animated, synchronized Opus audio, pulsating green equalizer waves.

### Phase 3: WhatsApp Export Pipeline
1. Implement Web Share API file-sharing for direct file dispatch into WhatsApp chats.
2. Provide fallback direct download and WhatsApp deep-link action.

### Phase 4: PWA & Offline Experience
1. Configure `manifest.json` for "Add to Home Screen".
2. Set up Service Worker caching for top stickers so audio preview works offline.
