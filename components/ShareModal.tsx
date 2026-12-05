"use client";

import React, { useState } from "react";
import { X, Send, Copy, Download, Check, ExternalLink } from "lucide-react";
import { StickerItem } from "@/types/sticker";

interface ShareModalProps {
  sticker: StickerItem | null;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ sticker, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  if (!sticker) return null;

  const handleNativeShare = async () => {
    if (!navigator.share) {
      handleWhatsAppWeb();
      return;
    }

    try {
      setSharing(true);
      // Fetch WebP file as Blob to share file directly
      const response = await fetch(sticker.webpUrl);
      const blob = await response.blob();
      const file = new File([blob], `${sticker.id}.webp`, { type: "image/webp" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: sticker.title,
          text: `Check out this Tamil audio sticker: "${sticker.title}"!`,
          files: [file],
        });
      } else {
        await navigator.share({
          title: sticker.title,
          text: `Check out this Tamil audio sticker: "${sticker.title}"! ${window.location.origin}`,
          url: window.location.href,
        });
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Share error:", err);
      }
    } finally {
      setSharing(false);
    }
  };

  const handleWhatsAppWeb = () => {
    const text = encodeURIComponent(
      `Check out this Tamil sound sticker: "${sticker.title}"!\nListen & download: ${window.location.origin}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.origin + sticker.webpUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl flex flex-col gap-4 text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <h2 className="text-base font-semibold">Share Sound Sticker</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sticker preview snippet */}
        <div className="flex items-center gap-3 bg-zinc-800/60 p-3 rounded-xl border border-zinc-700/50">
          <img
            src={sticker.webpUrl}
            alt={sticker.title}
            className="w-16 h-16 object-contain rounded-lg bg-black/40 p-1"
          />
          <div className="flex flex-col overflow-hidden">
            <span className="text-xs uppercase font-bold text-emerald-400">{sticker.category}</span>
            <span className="font-semibold text-sm truncate">{sticker.title}</span>
            <span className="text-[11px] text-zinc-400">
              WhatsApp Sticker Compatible (512x512)
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          {/* Direct WhatsApp / File share */}
          <button
            onClick={handleNativeShare}
            disabled={sharing}
            className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] rounded-xl font-semibold text-sm text-white shadow-lg shadow-emerald-950/40 transition disabled:opacity-50"
          >
            <Send size={16} />
            <span>{sharing ? "Preparing file..." : "Share to WhatsApp / Apps"}</span>
          </button>

          {/* WhatsApp Direct link */}
          <button
            onClick={handleWhatsAppWeb}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700/80 rounded-xl font-medium text-xs text-zinc-200 transition"
          >
            <ExternalLink size={14} />
            <span>Open WhatsApp Chat</span>
          </button>

          {/* Copy Direct Link */}
          <button
            onClick={handleCopyLink}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700/80 rounded-xl font-medium text-xs text-zinc-200 transition"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            <span>{copied ? "Link Copied!" : "Copy Sticker URL"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
