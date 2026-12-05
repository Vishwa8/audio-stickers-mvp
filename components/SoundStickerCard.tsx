"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Volume2, VolumeX, Share2, Download, Check, Sparkles } from "lucide-react";
import { StickerItem } from "@/types/sticker";
import { AudioVisualizer } from "./AudioVisualizer";

interface SoundStickerCardProps {
  sticker: StickerItem;
  isPlaying: boolean;
  onTogglePlay: (id: string, audioUrl: string) => void;
  onShare: (sticker: StickerItem) => void;
}

export const SoundStickerCard: React.FC<SoundStickerCardProps> = ({
  sticker,
  isPlaying,
  onTogglePlay,
  onShare,
}) => {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(sticker.webpUrl);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sticker.id}.webp`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2000);
    } catch (err) {
      console.error("Download failed:", err);
    }
  };

  return (
    <div
      onClick={() => onTogglePlay(sticker.id, sticker.opusUrl)}
      className={`relative group rounded-2xl p-3 flex flex-col justify-between transition-all duration-300 cursor-pointer select-none border backdrop-blur-md ${
        isPlaying
          ? "bg-zinc-800/90 border-emerald-500/80 shadow-[0_0_24px_rgba(16,185,129,0.25)] scale-[1.02]"
          : "bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700/80 hover:bg-zinc-800/50"
      }`}
    >
      {/* Top badges */}
      <div className="flex items-center justify-between mb-2 z-10">
        <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50">
          {sticker.category}
        </span>
        <div className="flex items-center gap-1">
          <AudioVisualizer isPlaying={isPlaying} />
        </div>
      </div>

      {/* Visual media preview container */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/40 flex items-center justify-center p-2 mb-3">
        {/* Play indicator pulse ring */}
        {isPlaying && (
          <div className="absolute inset-0 rounded-xl border-2 border-emerald-400/40 animate-ping pointer-events-none" />
        )}

        <img
          src={sticker.webpUrl}
          alt={sticker.title}
          className={`w-full h-full object-contain transition-transform duration-300 ${
            isPlaying ? "scale-105" : "group-hover:scale-102"
          }`}
          loading="lazy"
        />

        {/* Center overlay button for tap hint */}
        <div
          className={`absolute bottom-2 right-2 p-2 rounded-full transition-all duration-200 ${
            isPlaying
              ? "bg-emerald-500 text-black shadow-lg"
              : "bg-black/60 text-white/90 backdrop-blur-sm group-hover:bg-black/80"
          }`}
        >
          {isPlaying ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </div>
      </div>

      {/* Sticker title & file size info */}
      <div className="flex flex-col gap-1 mb-2">
        <h3 className="font-semibold text-sm text-zinc-100 line-clamp-1 group-hover:text-emerald-400 transition-colors">
          {sticker.title}
        </h3>
        <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
          <span>{sticker.webpKb} KB WebP</span>
          <span>•</span>
          <span>{sticker.opusKb} KB Opus</span>
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-zinc-800/80">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onShare(sticker);
          }}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 active:scale-95 transition-all"
        >
          <Share2 size={13} />
          <span>WhatsApp</span>
        </button>

        <button
          onClick={handleDownload}
          title="Download sticker"
          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 active:scale-95 transition-all"
        >
          {downloaded ? <Check size={14} className="text-emerald-400" /> : <Download size={14} />}
        </button>
      </div>
    </div>
  );
};
