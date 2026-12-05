# Progress Tracker: Admin Meme Studio & Dynamic Catalog

- [x] **Phase 0: Git & Remote Setup**
  - [x] Initialized Git repository
  - [x] Created GitHub remote repo `Vishwa8/audio-stickers-mvp`
  - [x] Pushed baseline commit to GitHub

- [x] **Phase 1: Dynamic Data Storage & Sticker Schema**
  - [x] Updated `types/sticker.ts` with `isPublic`, `createdAt`, `sourceType`
  - [x] Implemented `lib/stickers-store.ts` for file-backed storage (`data/stickers-db.json`)
  - [x] Seeded `stickers-db.json` from `data/catalog.json`
  - [x] Created `GET /api/stickers` route supporting public & admin modes

- [x] **Phase 2: Media Processing Pipeline (FFmpeg & yt-dlp)**
  - [x] Created `lib/media-processor.ts` (temp file handling, ffmpeg 512x512 WebP + 48kHz Opus conversion, yt-dlp extraction)
  - [x] Created `POST /api/admin/process` API endpoint supporting FormData and YouTube URLs
  - [x] Created `DELETE` & `PATCH` `/api/admin/stickers/[id]` API endpoints

- [x] **Phase 3: Admin Studio Interface (`/admin`)**
  - [x] Source selection: Local File Upload, YouTube Link, and Instagram Saved Library tabs
  - [x] Instagram integration: connect account, sync saved reels collection, pick video directly into editor
  - [x] Interactive visual filmstrip trimmer directly underneath video player (zero-typing drag handles & sliding window)
  - [x] High-precision timeline zoom engine (1x up to 16x & Fit) with global window pointer capture
  - [x] Dynamic crop box sync: timeline scrollbar auto-scrolls with crop box, and scrolling timeline keeps crop box pinned in viewport
  - [x] Fully on-canvas interactive 1:1 crop box: hand grab drag + corner scale dot + Auto Center Crop button (removed value inputs)
  - [x] Metadata form: Title, Category selector / custom category, Tags, Public toggle
  - [x] Processing indicator & live test preview before finalizing
  - [x] Admin sticker inventory list with toggle visibility and delete action

- [x] **Phase 4: Connect Consumer Feed & Navigation**
  - [x] Updated `/` feed to fetch stickers dynamically from `/api/stickers`
  - [x] Added navigation button to Admin Studio in header
  - [x] Verified category filtering and search with newly created stickers

- [x] **Phase 5: Verification & Push**
  - [x] Tested visibility toggle & API responses
  - [x] Next.js 16 production build passed (`pnpm build`)
  - [x] Pushed changes to GitHub `main` branch

- [x] **Phase 6: Instagram Authorization & Saved Collections Integration**
  - [x] Instagram Connect button triggers authorization (OAuth/session popup window)
  - [x] Instagram saved collections navigator (`/api/admin/instagram/collections`, e.g. "For Audio Stickers")
  - [x] Selection of saved post/reel loads directly into video player, filmstrip trimmer, and 1:1 crop box
  - [x] Multi-collection switching and synced reel thumbnails
  - [x] Verified build and pushed to GitHub repository
