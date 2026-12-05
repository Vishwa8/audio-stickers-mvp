# Architecture & Implementation Plan: Admin Meme Studio & Dynamic Catalog

## 1. Overview
Extend WhatsApp Sound Stickers MVP with an in-browser Admin Studio (`/admin`) capable of:
1. Ingesting media from either local device (video/gif/audio) or YouTube URL.
2. Trimming time segment (start/end duration controls).
3. 1:1 aspect ratio square cropping and resizing to WhatsApp standard (512x512).
4. Generating twin assets via server-side `ffmpeg`:
   - Animated 512x512 WebP (lossy compression optimized for < 500KB sticker limits).
   - 48kHz Opus audio stream.
5. Tagging, categorization, and visibility control (`isPublic` boolean).
6. Storing records dynamically in JSON/SQLite storage so public items instantly populate the main consumer feed under their respective categories.

---

## 2. Technical Prerequisites
- `ffmpeg` (already installed: v6.1.1)
- `yt-dlp` (already installed: v2026.08.19)
- Local directory paths:
  - Temp workspace: `/tmp/opencode/stickers-processing/`
  - Output files: `public/stickers/`
  - Dynamic store: `data/stickers-db.json`

---

## 3. Core Modules & Endpoints

### A. Dynamic Storage & API Layer
- **File**: `lib/stickers-store.ts`
  - Loads initial seed from `data/catalog.json`.
  - Persists new stickers to `data/stickers-db.json`.
  - CRUD operations: `getStickers({ publicOnly: boolean })`, `addSticker(item)`, `deleteSticker(id)`.
- **API Endpoints**:
  - `GET /api/stickers`: Returns stickers list. By default filters `isPublic !== false` for public feed; parameter `all=true` for admin view.
  - `POST /api/admin/process`: Handles file or YouTube URL extraction, trimming, converting to 512x512 WebP + 48kHz Opus, saving files, and registering in DB.
  - `DELETE /api/admin/stickers/[id]`: Removes sticker files and database record.

### B. YouTube & Media Processing Engine
- **Endpoint**: `/api/admin/process`
  - Inputs:
    - Mode: `"upload"` (FormData with video/gif/audio file) or `"youtube"` (URL string).
    - `startTime`: seconds (e.g. `12.5`).
    - `duration`: seconds (e.g. `3.0`, capped at 10.0s).
    - `crop`: JSON object with `{ x, y, size }` percentages representing the 1:1 square crop area relative to source dimensions.
    - Metadata: `title`, `category`, `tags`, `isPublic`.
  - Processing Pipeline:
    1. If YouTube: `yt-dlp -f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" --download-sections "*${start}-${end}" -o "/tmp/.../source.mp4" [url]`
    2. Convert video to 512x512 Animated WebP with 1:1 square crop filter:
       `ffmpeg -ss {start} -t {duration} -i {source} -vf "crop=w='min(in_w,in_h)*{size}':h='min(in_w,in_h)*{size}':x='in_w*{x}':y='in_h*{y}',scale=512:512,fps=15" -c:v libwebp -lossless 0 -compression_level 4 -q:v 60 -loop 0 {dest_webp}`
    3. Extract audio to 48kHz Opus:
       `ffmpeg -ss {start} -t {duration} -i {source} -vn -c:a libopus -b:a 48k -ar 48000 -ac 2 {dest_opus}`
    4. Register record in `stickers-db.json` and respond with generated preview.

### C. Admin Studio UI (`/admin`)
- **Header**: Navigation bar, quick switch to home feed, inventory refresh.
- **Source Picker**:
  - Tab 1: **Upload Media** (drag-and-drop video/mp4/gif/mov/webm).
  - Tab 2: **YouTube Link** (URL input with instant preview fetch).
- **On-Canvas Interactive 1:1 Crop Box**:
  - Zero-typing crop interface: removed manual numeric sliders.
  - Hand cursor (`cursor-grab` / `cursor-grabbing`) to move the 512x512 crop framing anywhere across the video.
  - Interactive bottom-right circular scale handle (`cursor-nwse-resize`) to size the crop box directly on the player.
  - **Auto Center Crop Button**: Single click centers a 1:1 crop box automatically matching the video's aspect ratio.

- **Instagram Saved Library Ingestion (`/admin` & `/api/admin/instagram/*`)**:
  - Connect Instagram account directly from Admin Studio.
  - Sync and display saved reels/videos grid in the editor.
  - Clicking any saved reel automatically downloads the video stream and mounts it directly into the player for instant trimming, 1:1 cropping, and sticker generation.

- **Visual Filmstrip Video Trimmer (`components/VideoTrimmer.tsx`)**:
  - Positioned directly underneath the video preview.
  - Dynamically extracts video frame snapshots across the video duration into a horizontal filmstrip.
  - Zero-typing UI: Draggable white left/right pill handles to pull start and end boundaries directly.
  - Draggable selection window with window-level pointer event listeners (no slipping during fast cursor movement).
  - **Bidirectional Viewport Tracking**:
    - When dragging handles or the window, the scrollbar auto-scrolls to follow the crop box.
    - When manually scrolling the timeline scrollbar at high zoom, the crop selection window stays pinned in view rather than getting lost off-screen.
  - **Timeline Zoom Engine (1x up to 16x & Fit)**: Expands timeline canvas up to 1600% with smooth horizontal scrolling for microsecond-accurate drag trimming on long videos.
  - Live emerald playhead indicator showing real-time playback position.
  - Enforces minimum 0.5s duration and maximum 10s sticker duration limits automatically.
- **Sticker Metadata Form**:
  - Title / Punchline name.
  - Category dropdown (Vadivelu, Goundamani, Akurana Force, Pop Viral, Reactions, or + Add Custom).
  - Tags input.
  - "Public Feed Visible" toggle switch.
- **Render & Save Action**:
  - Progress bar / status spinner during `ffmpeg` processing.
  - Success preview with synchronized audio/visualizer test.
- **Admin Inventory Grid**:
  - List of all generated stickers with visibility badge (`Public` / `Hidden`), play test, and delete button.

### D. Consumer Feed Update (`/`)
- Upgrade `app/page.tsx` from static JSON import to SWR/fetch querying `/api/stickers`.
- Real-time cache refresh when returning from `/admin`.
- Dynamic categories list derived from all active public stickers.

---

## 4. Verification & Testing Steps
1. Test `/api/admin/process` with a local sample video/gif file.
2. Test `/api/admin/process` with a real YouTube URL.
3. Verify output files in `public/stickers/`:
   - WebP exists, dimensions 512x512, loops smoothly.
   - Opus file exists, plays 48kHz stereo.
4. Verify dynamic listing:
   - Setting `isPublic: true` displays item in public feed `/` under selected category.
   - Setting `isPublic: false` hides item from public feed `/`, still visible in `/admin`.
5. Run `pnpm build` to ensure all Next.js routes and TypeScript typings pass.
