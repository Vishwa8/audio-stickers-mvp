"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";

interface VideoTrimmerProps {
  videoSrc: string;
  duration: number; // total video duration in seconds
  currentTime: number;
  startTime: number;
  endTime: number;
  maxDuration?: number; // max allowed segment (default 10s)
  minDuration?: number; // min allowed segment (default 0.5s)
  onTrimChange: (start: number, end: number) => void;
  onSeek: (time: number) => void;
}

export const VideoTrimmer: React.FC<VideoTrimmerProps> = ({
  videoSrc,
  duration,
  currentTime,
  startTime,
  endTime,
  maxDuration = 10,
  minDuration = 0.5,
  onTrimChange,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollWrapperRef = useRef<HTMLDivElement | null>(null);

  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [activeDrag, setActiveDrag] = useState<"left" | "right" | "window" | null>(null);
  const dragStartX = useRef<number>(0);
  const dragStartTimes = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  // Zoom level state: 1x, 2x, 4x, 8x, 16x (expanded zoom)
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Generate thumbnail filmstrip from video element
  useEffect(() => {
    if (!videoSrc || !duration || duration <= 0) return;

    let isMounted = true;
    const count = Math.min(24, Math.max(10, Math.round(duration * 2)));
    const thumbs: string[] = [];
    const hiddenVideo = document.createElement("video");
    hiddenVideo.src = videoSrc;
    hiddenVideo.crossOrigin = "anonymous";
    hiddenVideo.muted = true;
    hiddenVideo.preload = "metadata";

    const canvas = document.createElement("canvas");
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");

    let currentThumbIdx = 0;

    const captureNext = () => {
      if (!isMounted) return;
      if (currentThumbIdx >= count) {
        setThumbnails([...thumbs]);
        return;
      }
      const targetTime = (currentThumbIdx / (count - 1 || 1)) * duration;
      hiddenVideo.currentTime = Math.min(duration, Math.max(0, targetTime));
    };

    hiddenVideo.onseeked = () => {
      if (!isMounted || !ctx) return;
      try {
        ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
        thumbs.push(canvas.toDataURL("image/jpeg", 0.6));
      } catch (err) {
        // fallback
      }
      currentThumbIdx++;
      captureNext();
    };

    hiddenVideo.onloadedmetadata = () => {
      captureNext();
    };

    return () => {
      isMounted = false;
      hiddenVideo.src = "";
    };
  }, [videoSrc, duration]);

  // Auto-scroll timeline to follow the active crop box during drag & zoom
  const keepCropInView = useCallback((start: number, end: number, smooth: boolean = false) => {
    if (!scrollWrapperRef.current || !containerRef.current || !duration) return;
    const scrollEl = scrollWrapperRef.current;
    const containerW = containerRef.current.scrollWidth;

    const startPx = (start / duration) * containerW;
    const endPx = (end / duration) * containerW;
    const midPx = (startPx + endPx) / 2;

    const viewLeft = scrollEl.scrollLeft;
    const viewRight = viewLeft + scrollEl.clientWidth;
    const margin = 30; // buffer edge margin

    // If active box is near or past scroll boundaries, shift viewport immediately
    if (startPx < viewLeft + margin) {
      scrollEl.scrollTo({
        left: Math.max(0, startPx - margin),
        behavior: smooth ? "smooth" : "auto",
      });
    } else if (endPx > viewRight - margin) {
      scrollEl.scrollTo({
        left: Math.min(containerW - scrollEl.clientWidth, endPx - scrollEl.clientWidth + margin),
        behavior: smooth ? "smooth" : "auto",
      });
    }
  }, [duration]);

  // Global window pointer listeners to prevent drag loss outside container
  useEffect(() => {
    if (!activeDrag) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!containerRef.current || !duration) return;

      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;

      const deltaPx = e.clientX - dragStartX.current;
      const deltaSec = (deltaPx / rect.width) * duration;

      const origStart = dragStartTimes.current.start;
      const origEnd = dragStartTimes.current.end;
      const winLen = origEnd - origStart;

      let nextStart = origStart;
      let nextEnd = origEnd;

      if (activeDrag === "left") {
        nextStart = origStart + deltaSec;
        nextStart = Math.max(0, Math.min(nextStart, origEnd - minDuration));
        if (origEnd - nextStart > maxDuration) {
          nextStart = origEnd - maxDuration;
        }
        onTrimChange(nextStart, origEnd);
        onSeek(nextStart);
        keepCropInView(nextStart, origEnd, false);
      } else if (activeDrag === "right") {
        nextEnd = origEnd + deltaSec;
        nextEnd = Math.min(duration, Math.max(nextEnd, origStart + minDuration));
        if (nextEnd - origStart > maxDuration) {
          nextEnd = origStart + maxDuration;
        }
        onTrimChange(origStart, nextEnd);
        onSeek(nextEnd);
        keepCropInView(origStart, nextEnd, false);
      } else if (activeDrag === "window") {
        nextStart = origStart + deltaSec;
        nextEnd = origEnd + deltaSec;

        if (nextStart < 0) {
          nextStart = 0;
          nextEnd = winLen;
        } else if (nextEnd > duration) {
          nextEnd = duration;
          nextStart = duration - winLen;
        }
        onTrimChange(nextStart, nextEnd);
        onSeek(nextStart);
        keepCropInView(nextStart, nextEnd, false);
      }
    };

    const onPointerUp = () => {
      setActiveDrag(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [activeDrag, duration, minDuration, maxDuration, onTrimChange, onSeek, keepCropInView]);

  // Keep crop box centered whenever zoom level changes
  useEffect(() => {
    if (zoomLevel > 1) {
      keepCropInView(startTime, endTime, true);
    }
  }, [zoomLevel, keepCropInView, startTime, endTime]);

  const handlePointerDown = (type: "left" | "right" | "window", e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveDrag(type);
    dragStartX.current = e.clientX;
    dragStartTimes.current = { start: startTime, end: endTime };
  };

  // Convert seconds to percentage relative to total duration
  const total = Math.max(duration, 0.1);
  const leftPct = Math.max(0, Math.min(100, (startTime / total) * 100));
  const rightPct = Math.max(0, Math.min(100, (1 - endTime / total) * 100));
  const playheadPct = Math.max(0, Math.min(100, (currentTime / total) * 100));

  // Handle user manual scroll on timeline: shifts trim selection window along with scroll
  const handleScrollWrapperScroll = () => {
    if (activeDrag || !scrollWrapperRef.current || !containerRef.current || !duration || zoomLevel <= 1) return;
    const scrollEl = scrollWrapperRef.current;
    const containerW = containerRef.current.scrollWidth;
    if (containerW <= scrollEl.clientWidth) return;

    const startPx = (startTime / duration) * containerW;
    const endPx = (endTime / duration) * containerW;
    const winLenSec = endTime - startTime;

    const viewLeft = scrollEl.scrollLeft;
    const viewRight = viewLeft + scrollEl.clientWidth;
    const margin = 20;

    // If scrollbar moves away from crop window, reposition crop window smoothly into view
    if (startPx < viewLeft + margin) {
      const newStart = Math.max(0, ((viewLeft + margin) / containerW) * duration);
      const newEnd = Math.min(duration, newStart + winLenSec);
      onTrimChange(newStart, newEnd);
      onSeek(newStart);
    } else if (endPx > viewRight - margin) {
      const newEnd = Math.min(duration, ((viewRight - margin) / containerW) * duration);
      const newStart = Math.max(0, newEnd - winLenSec);
      onTrimChange(newStart, newEnd);
      onSeek(newStart);
    }
  };

  return (
    <div className="flex flex-col gap-2 w-full select-none py-1">
      {/* Zoom Toolbar Controls */}
      <div className="flex items-center justify-between text-xs px-1">
        <span className="text-zinc-400 font-medium flex items-center gap-1.5">
          <span>Timeline Zoom</span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-300 font-mono font-bold">
            {zoomLevel}x
          </span>
        </span>

        {/* Zoom In / Out Buttons up to 16x */}
        <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(1, z > 4 ? z - 4 : z > 2 ? z - 2 : z - 1))}
            disabled={zoomLevel <= 1}
            title="Zoom Out"
            className="p-1 rounded text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition"
          >
            <ZoomOut size={13} />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(1)}
            title="Reset Zoom (Fit)"
            className="px-1.5 py-0.5 rounded text-[10px] font-medium text-zinc-400 hover:text-white transition"
          >
            Fit
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(16, z < 2 ? 2 : z < 4 ? 4 : z < 8 ? 8 : 16))}
            disabled={zoomLevel >= 16}
            title="Zoom In"
            className="p-1 rounded text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition"
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Wrapper for Zooming */}
      <div
        ref={scrollWrapperRef}
        onScroll={handleScrollWrapperScroll}
        className="w-full overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 pb-1"
      >
        {/* Filmstrip container with handles scaled by zoom level */}
        <div
          ref={containerRef}
          style={{ width: `${zoomLevel * 100}%`, minWidth: "100%" }}
          className="relative h-16 rounded-xl overflow-hidden bg-zinc-950 flex items-stretch select-none"
        >
          {/* Filmstrip frame background */}
          <div className="absolute inset-0 flex items-stretch pointer-events-none">
            {thumbnails.length > 0 ? (
              thumbnails.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt="thumb"
                  className="flex-1 h-full object-cover opacity-80 pointer-events-none"
                />
              ))
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-600 bg-zinc-900/80">
                Generating filmstrip...
              </div>
            )}
          </div>

          {/* Dimmed left overlay (outside crop) */}
          <div
            style={{ width: `${leftPct}%` }}
            className="absolute left-0 top-0 bottom-0 bg-black/75 z-10 pointer-events-none"
          />

          {/* Dimmed right overlay (outside crop) */}
          <div
            style={{ width: `${rightPct}%` }}
            className="absolute right-0 top-0 bottom-0 bg-black/75 z-10 pointer-events-none"
          />

          {/* Active Selected Trim Window (White Frame with Grab Cursor) */}
          <div
            style={{ left: `${leftPct}%`, right: `${rightPct}%` }}
            onPointerDown={(e) => handlePointerDown("window", e)}
            className={`absolute top-0 bottom-0 border-y-[3px] border-white z-20 flex items-center justify-between ${
              activeDrag === "window" ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* Center grab area */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/70 text-white/90 shadow">
                Drag Segment
              </span>
            </div>

            {/* Left Pill Handle */}
            <div
              onPointerDown={(e) => handlePointerDown("left", e)}
              className="relative -ml-[2px] w-6 h-full bg-white rounded-l-md flex items-center justify-center cursor-ew-resize active:scale-95 shadow-xl z-30 touch-none"
            >
              <div className="flex flex-col gap-1 items-center pointer-events-none">
                <span className="w-1 h-3.5 bg-zinc-800 rounded-full" />
              </div>
            </div>

            {/* Right Pill Handle */}
            <div
              onPointerDown={(e) => handlePointerDown("right", e)}
              className="relative -mr-[2px] w-6 h-full bg-white rounded-r-md flex items-center justify-center cursor-ew-resize active:scale-95 shadow-xl z-30 touch-none"
            >
              <div className="flex flex-col gap-1 items-center pointer-events-none">
                <span className="w-1 h-3.5 bg-zinc-800 rounded-full" />
              </div>
            </div>
          </div>

          {/* Playhead indicator bar */}
          <div
            style={{ left: `${playheadPct}%` }}
            className="absolute top-0 bottom-0 w-[2px] bg-emerald-400 z-30 pointer-events-none shadow-[0_0_8px_rgba(52,211,153,0.8)]"
          />
        </div>
      </div>

      {/* Timing readouts badge */}
      <div className="flex items-center justify-between text-[11px] px-1 text-zinc-400">
        <span>
          Start: <strong className="text-white font-mono">{startTime.toFixed(1)}s</strong>
        </span>
        <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-bold text-[10px]">
          {(endTime - startTime).toFixed(1)}s selected (max {maxDuration}s)
        </span>
        <span>
          End: <strong className="text-white font-mono">{endTime.toFixed(1)}s</strong>
        </span>
      </div>
    </div>
  );
};
