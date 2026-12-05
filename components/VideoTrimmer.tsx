"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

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

  // Zoom level state: 1x (fits 100%), 2x (200%), 3x (300%), 4x (400%)
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Generate thumbnail filmstrip from video element
  useEffect(() => {
    if (!videoSrc || !duration || duration <= 0) return;

    let isMounted = true;
    const count = 16;
    const thumbs: string[] = [];
    const hiddenVideo = document.createElement("video");
    hiddenVideo.src = videoSrc;
    hiddenVideo.crossOrigin = "anonymous";
    hiddenVideo.muted = true;
    hiddenVideo.preload = "auto";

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
      ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
      thumbs.push(canvas.toDataURL("image/jpeg", 0.6));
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

  // Handle Drag Start
  const handlePointerDown = (type: "left" | "right" | "window", e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setActiveDrag(type);
    dragStartX.current = e.clientX;
    dragStartTimes.current = { start: startTime, end: endTime };
  };

  // Handle Pointer Move
  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!activeDrag || !containerRef.current || !duration) return;

      const rect = containerRef.current.getBoundingClientRect();
      const deltaPx = e.clientX - dragStartX.current;
      const deltaSec = (deltaPx / rect.width) * duration;

      const origStart = dragStartTimes.current.start;
      const origEnd = dragStartTimes.current.end;
      const winLen = origEnd - origStart;

      if (activeDrag === "left") {
        let newStart = origStart + deltaSec;
        newStart = Math.max(0, Math.min(newStart, origEnd - minDuration));
        if (origEnd - newStart > maxDuration) {
          newStart = origEnd - maxDuration;
        }
        onTrimChange(newStart, origEnd);
        onSeek(newStart);
      } else if (activeDrag === "right") {
        let newEnd = origEnd + deltaSec;
        newEnd = Math.min(duration, Math.max(newEnd, origStart + minDuration));
        if (newEnd - origStart > maxDuration) {
          newEnd = origStart + maxDuration;
        }
        onTrimChange(origStart, newEnd);
        onSeek(newEnd);
      } else if (activeDrag === "window") {
        let newStart = origStart + deltaSec;
        let newEnd = origEnd + deltaSec;

        if (newStart < 0) {
          newStart = 0;
          newEnd = winLen;
        } else if (newEnd > duration) {
          newEnd = duration;
          newStart = duration - winLen;
        }
        onTrimChange(newStart, newEnd);
        onSeek(newStart);
      }
    },
    [activeDrag, duration, minDuration, maxDuration, onTrimChange, onSeek]
  );

  const handlePointerUp = (e: React.PointerEvent) => {
    if (activeDrag) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      setActiveDrag(null);
    }
  };

  // Auto-scroll timeline to keep active drag window visible when zoomed
  useEffect(() => {
    if (zoomLevel > 1 && scrollWrapperRef.current && containerRef.current && duration) {
      const scrollEl = scrollWrapperRef.current;
      const containerW = containerRef.current.scrollWidth;
      const startPx = (startTime / duration) * containerW;
      const endPx = (endTime / duration) * containerW;
      const midPx = (startPx + endPx) / 2;

      // Center around current selection if out of bounds
      const viewLeft = scrollEl.scrollLeft;
      const viewRight = viewLeft + scrollEl.clientWidth;

      if (midPx < viewLeft + 40 || midPx > viewRight - 40) {
        scrollEl.scrollTo({
          left: Math.max(0, midPx - scrollEl.clientWidth / 2),
          behavior: "smooth",
        });
      }
    }
  }, [zoomLevel, startTime, endTime, duration]);

  // Convert seconds to percentage
  const total = Math.max(duration, 0.1);
  const leftPct = Math.max(0, Math.min(100, (startTime / total) * 100));
  const rightPct = Math.max(0, Math.min(100, (1 - endTime / total) * 100));
  const playheadPct = Math.max(0, Math.min(100, (currentTime / total) * 100));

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

        {/* Zoom In / Out Buttons */}
        <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(1, z - 1))}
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
            onClick={() => setZoomLevel((z) => Math.min(4, z + 1))}
            disabled={zoomLevel >= 4}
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
        className="w-full overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 pb-1 scrollbar-thin"
      >
        {/* Filmstrip container with Instagram handles scaled by zoom level */}
        <div
          ref={containerRef}
          style={{ width: `${zoomLevel * 100}%`, minWidth: "100%" }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative h-16 rounded-xl overflow-hidden bg-zinc-950 flex items-stretch cursor-pointer select-none touch-none"
        >
          {/* Filmstrip frame background */}
          <div className="absolute inset-0 flex items-stretch">
            {thumbnails.length > 0 ? (
              thumbnails.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt="thumb"
                  className="flex-1 h-full object-cover pointer-events-none opacity-80"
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
            className="absolute left-0 top-0 bottom-0 bg-black/75 z-10 pointer-events-none transition-all duration-75"
          />

          {/* Dimmed right overlay (outside crop) */}
          <div
            style={{ width: `${rightPct}%` }}
            className="absolute right-0 top-0 bottom-0 bg-black/75 z-10 pointer-events-none transition-all duration-75"
          />

          {/* Active Selected Trim Window (Instagram Yellow/White Frame) */}
          <div
            style={{ left: `${leftPct}%`, right: `${rightPct}%` }}
            onPointerDown={(e) => handlePointerDown("window", e)}
            className="absolute top-0 bottom-0 border-y-[3px] border-white z-20 cursor-grab active:cursor-grabbing flex items-center justify-between"
          >
            {/* Top/Bottom highlight lines */}
            <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_12px_rgba(255,255,255,0.15)]" />

            {/* Left Pill Handle */}
            <div
              onPointerDown={(e) => handlePointerDown("left", e)}
              className="relative -ml-[1px] w-6 h-full bg-white rounded-l-md flex items-center justify-center cursor-ew-resize active:scale-95 shadow-lg z-30"
            >
              {/* White pill center grip lines */}
              <div className="flex flex-col gap-1 items-center">
                <span className="w-1 h-3.5 bg-zinc-700 rounded-full" />
              </div>
            </div>

            {/* Right Pill Handle */}
            <div
              onPointerDown={(e) => handlePointerDown("right", e)}
              className="relative -mr-[1px] w-6 h-full bg-white rounded-r-md flex items-center justify-center cursor-ew-resize active:scale-95 shadow-lg z-30"
            >
              <div className="flex flex-col gap-1 items-center">
                <span className="w-1 h-3.5 bg-zinc-700 rounded-full" />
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
