"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { StickerItem } from "@/types/sticker";
import { useAudioPreview } from "@/hooks/useAudioPreview";
import { SoundStickerCard } from "@/components/SoundStickerCard";
import { SearchBar } from "@/components/SearchBar";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ShareModal } from "@/components/ShareModal";
import { Sparkles, Volume2, PlusCircle, RefreshCw } from "lucide-react";

export default function Home() {
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [shareSticker, setShareSticker] = useState<StickerItem | null>(null);

  const { activeStickerId, isPlaying, play } = useAudioPreview();

  const loadStickers = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/stickers");
      const data = await res.json();
      if (data.stickers) {
        setStickers(data.stickers);
      }
    } catch (err) {
      console.error("Failed to load stickers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStickers();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    stickers.forEach((s) => set.add(s.category));
    return ["All", ...Array.from(set)];
  }, [stickers]);

  const filteredStickers = useMemo(() => {
    return stickers.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [stickers, selectedCategory, search]);

  return (
    <div className="min-h-screen bg-[#090d16] text-zinc-100 flex flex-col items-center pb-20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full max-w-xl bg-[#090d16]/90 backdrop-blur-md border-b border-zinc-800/80 px-4 py-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Volume2 size={18} />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                Sound Stickers{" "}
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                  MVP
                </span>
              </h1>
              <p className="text-[11px] text-zinc-400">Tamil WhatsApp Audio & Memes</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30 font-medium text-xs transition"
            >
              <PlusCircle size={14} />
              <span>Studio</span>
            </Link>
          </div>
        </div>

        {/* Search input */}
        <SearchBar value={search} onChange={setSearch} />

        {/* Category tags */}
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      </header>

      {/* Main sticker grid content */}
      <main className="w-full max-w-xl px-4 mt-4">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-zinc-500 gap-2 text-sm">
            <RefreshCw size={18} className="animate-spin text-emerald-400" />
            <span>Loading sound stickers...</span>
          </div>
        ) : filteredStickers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="p-4 rounded-full bg-zinc-800/60 text-zinc-500 mb-3">
              <Sparkles size={28} />
            </div>
            <p className="text-sm font-semibold text-zinc-300">No stickers found</p>
            <p className="text-xs text-zinc-500 mt-1">Try searching for other Tamil meme dialogues</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {filteredStickers.map((sticker) => (
              <SoundStickerCard
                key={sticker.id}
                sticker={sticker}
                isPlaying={activeStickerId === sticker.id && isPlaying}
                onTogglePlay={play}
                onShare={setShareSticker}
              />
            ))}
          </div>
        )}
      </main>

      {/* Share Modal Dialog */}
      <ShareModal
        sticker={shareSticker}
        onClose={() => setShareSticker(null)}
      />
    </div>
  );
}
