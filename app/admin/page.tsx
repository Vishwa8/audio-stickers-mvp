"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Upload,
  Video,
  Play,
  Pause,
  Scissors,
  Check,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  RefreshCw,
  Sliders,
  Film,
  Crop,
  Wand2,
  Bookmark,
  Camera,
  LogIn,
  FolderHeart,
  ChevronRight,
  ExternalLink,
  X,
  Plus,
  Volume2,
  VolumeX,
  Maximize2,
  Smartphone,
  Monitor,
} from "lucide-react";
import { StickerItem } from "@/types/sticker";
import { VideoTrimmer } from "@/components/VideoTrimmer";

const PRESET_CATEGORIES = [
  "Vadivelu",
  "Goundamani",
  "Akurana Force",
  "Pop Viral",
  "Reactions",
  "Anime / Gaming",
  "Punchlines",
];

export default function AdminPage() {
  const [sourceMode, setSourceMode] = useState<"upload" | "youtube" | "instagram">("upload");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  // Instagram connection & saved collections state
  const [instaUsername, setInstaUsername] = useState("keerthuvishwa");
  const [instaPassword, setInstaPassword] = useState("");
  const [isConnectingInsta, setIsConnectingInsta] = useState(false);
  const [instaConnected, setInstaConnected] = useState(false);
  const [collections, setCollections] = useState<Array<{ id: string; name: string; count: number; coverThumbnail: string }>>([]);
  const [selectedCollection, setSelectedCollection] = useState<{ id: string; name: string } | null>(null);
  const [savedPosts, setSavedPosts] = useState<Array<{ shortcode: string; title: string; thumbnail: string; videoUrl?: string }>>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [selectedInstaShortcode, setSelectedInstaShortcode] = useState<string | null>(null);
  const [selectedInstaFilePath, setSelectedInstaFilePath] = useState<string | null>(null);
  const [showInstaModal, setShowInstaModal] = useState(false);
  const [modalPendingReel, setModalPendingReel] = useState<{ shortcode: string; title: string; thumbnail: string; videoUrl?: string } | null>(null);
  const [isLoadingYoutube, setIsLoadingYoutube] = useState(false);

  // Time Trimmer & Crop Box
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(3.0);
  const [videoDuration, setVideoDuration] = useState(10);
  const [currentVideoTime, setCurrentVideoTime] = useState(0);
  const [isPlayingSegment, setIsPlayingSegment] = useState(false);
  const [playerAspect, setPlayerAspect] = useState<"landscape" | "portrait">("landscape");
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoBuffering, setIsVideoBuffering] = useState(false);
  const [youtubeAudioUrl, setYoutubeAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const duration = Math.max(0.5, Math.min(10, endTime - startTime));

  // Interactive 1:1 Crop Box state (percentage: 0 - 100)
  type ResizeHandle = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
  const [crop, setCrop] = useState({ x: 25, y: 10, size: 80 });
  const [containerDims, setContainerDims] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [activeResizeHandle, setActiveResizeHandle] = useState<ResizeHandle | null>(null);
  const cropDragStart = useRef<{ clientX: number; clientY: number; cropX: number; cropY: number; cropSize: number }>({
    clientX: 0,
    clientY: 0,
    cropX: 25,
    cropY: 10,
    cropSize: 80,
  });
  const cropContainerRef = useRef<HTMLDivElement | null>(null);

  // Measure crop container size to ensure 1:1 square is strictly bounded
  useEffect(() => {
    if (!cropContainerRef.current) return;
    const updateDims = () => {
      if (cropContainerRef.current) {
        const rect = cropContainerRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setContainerDims({ width: rect.width, height: rect.height });
        }
      }
    };
    updateDims();
    const ro = new ResizeObserver(updateDims);
    ro.observe(cropContainerRef.current);
    return () => ro.disconnect();
  }, [previewSrc, playerAspect]);

  // Auto-Crop: Centers a square 1:1 crop box perfectly within visible video boundaries
  const handleAutoCrop = () => {
    if (!cropContainerRef.current) {
      setCrop({ x: 25, y: 10, size: 80 });
      return;
    }
    const rect = cropContainerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const minD = Math.min(rect.width, rect.height);
    const targetSizePct = 80;
    const targetSizePx = (targetSizePct / 100) * minD;
    const leftPx = (rect.width - targetSizePx) / 2;
    const topPx = (rect.height - targetSizePx) / 2;
    setCrop({
      x: Math.round((leftPx / rect.width) * 100),
      y: Math.round((topPx / rect.height) * 100),
      size: targetSizePct,
    });
  };

  // Window pointer listeners for crop box drag and 4 sides + 4 corners resizing
  useEffect(() => {
    if (!isDraggingCrop && !activeResizeHandle) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!cropContainerRef.current) return;
      const rect = cropContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const minD = Math.min(rect.width, rect.height);

      const deltaXPx = e.clientX - cropDragStart.current.clientX;
      const deltaYPx = e.clientY - cropDragStart.current.clientY;

      const origLeftPx = (cropDragStart.current.cropX / 100) * rect.width;
      const origTopPx = (cropDragStart.current.cropY / 100) * rect.height;
      const origSizePx = (cropDragStart.current.cropSize / 100) * minD;

      if (isDraggingCrop) {
        let newLeftPx = origLeftPx + deltaXPx;
        let newTopPx = origTopPx + deltaYPx;

        newLeftPx = Math.max(0, Math.min(rect.width - origSizePx, newLeftPx));
        newTopPx = Math.max(0, Math.min(rect.height - origSizePx, newTopPx));

        setCrop({
          x: Math.round((newLeftPx / rect.width) * 100),
          y: Math.round((newTopPx / rect.height) * 100),
          size: cropDragStart.current.cropSize,
        });
      } else if (activeResizeHandle) {
        let newSizePx = origSizePx;
        let newLeftPx = origLeftPx;
        let newTopPx = origTopPx;

        if (activeResizeHandle === "e") {
          newSizePx = origSizePx + deltaXPx;
        } else if (activeResizeHandle === "w") {
          newSizePx = origSizePx - deltaXPx;
          newLeftPx = origLeftPx + origSizePx - newSizePx;
        } else if (activeResizeHandle === "s") {
          newSizePx = origSizePx + deltaYPx;
        } else if (activeResizeHandle === "n") {
          newSizePx = origSizePx - deltaYPx;
          newTopPx = origTopPx + origSizePx - newSizePx;
        } else if (activeResizeHandle === "se") {
          const delta = (deltaXPx + deltaYPx) / 2;
          newSizePx = origSizePx + delta;
        } else if (activeResizeHandle === "sw") {
          const delta = (-deltaXPx + deltaYPx) / 2;
          newSizePx = origSizePx + delta;
          newLeftPx = origLeftPx + origSizePx - newSizePx;
        } else if (activeResizeHandle === "ne") {
          const delta = (deltaXPx - deltaYPx) / 2;
          newSizePx = origSizePx + delta;
          newTopPx = origTopPx + origSizePx - newSizePx;
        } else if (activeResizeHandle === "nw") {
          const delta = (-deltaXPx - deltaYPx) / 2;
          newSizePx = origSizePx + delta;
          newLeftPx = origLeftPx + origSizePx - newSizePx;
          newTopPx = origTopPx + origSizePx - newSizePx;
        }

        const minAllowedSize = Math.max(40, minD * 0.15);
        const maxAllowedSize = minD;
        newSizePx = Math.max(minAllowedSize, Math.min(maxAllowedSize, newSizePx));

        newLeftPx = Math.max(0, Math.min(rect.width - newSizePx, newLeftPx));
        newTopPx = Math.max(0, Math.min(rect.height - newSizePx, newTopPx));

        setCrop({
          x: Math.round((newLeftPx / rect.width) * 100),
          y: Math.round((newTopPx / rect.height) * 100),
          size: Math.round((newSizePx / minD) * 100),
        });
      }
    };

    const onPointerUp = () => {
      setIsDraggingCrop(false);
      setActiveResizeHandle(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [isDraggingCrop, activeResizeHandle, crop.x, crop.y, crop.size]);

  // Drag crop box with hand cursor
  const handleCropPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingCrop(true);
    cropDragStart.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      cropX: crop.x,
      cropY: crop.y,
      cropSize: crop.size,
    };
  };

  const handleResizePointerDown = (handle: ResizeHandle) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveResizeHandle(handle);
    cropDragStart.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      cropX: crop.x,
      cropY: crop.y,
      cropSize: crop.size,
    };
  };

  // Metadata
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Vadivelu");
  const [customCategory, setCustomCategory] = useState("");
  const [tags, setTags] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  // Status
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("");
  const [createdSticker, setCreatedSticker] = useState<StickerItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Inventory
  const [stickersList, setStickersList] = useState<StickerItem[]>([]);
  const [loadingInventory, setLoadingInventory] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Load Inventory
  const fetchInventory = async () => {
    try {
      setLoadingInventory(true);
      const res = await fetch("/api/stickers?all=true");
      const data = await res.json();
      if (data.stickers) {
        setStickersList(data.stickers);
      }
    } catch (err) {
      console.error("Failed loading inventory:", err);
    } finally {
      setLoadingInventory(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  // Handle local file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      const url = URL.createObjectURL(selected);
      setPreviewSrc(url);
      setYoutubeAudioUrl(null);
      setStartTime(0);
      setEndTime(Math.min(3.0, 10));
      setIsPlayingSegment(false);
      if (!title) {
        setTitle(selected.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
      }
    }
  };

  // Video metadata loaded
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      if (!isNaN(dur) && isFinite(dur)) {
        const capped = Math.min(dur, 600);
        setVideoDuration(capped);
        setEndTime(Math.min(capped, Math.max(0.5, startTime + 3.0)));
      }
    }
  };

  // Test play segment
  const handleTestSegment = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = startTime;
    if (audioRef.current) {
      audioRef.current.currentTime = startTime;
      audioRef.current.pause();
    }
    setIsPlayingSegment(true);
    videoRef.current.play().catch(() => {});

    const checkTime = () => {
      if (!videoRef.current) return;
      if (videoRef.current.currentTime >= endTime) {
        videoRef.current.pause();
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = startTime;
        }
        setIsPlayingSegment(false);
        videoRef.current.currentTime = startTime;
      } else if (!videoRef.current.paused) {
        requestAnimationFrame(checkTime);
      }
    };
    requestAnimationFrame(checkTime);
  };

  const handleStopSegment = () => {
    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlayingSegment(false);
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  // Connect Instagram account via direct session sync & login bridge
  const handleOpenInstagramAuthWindow = async () => {
    try {
      setIsConnectingInsta(true);
      setErrorMsg(null);

      // Perform local session sync from browser session or token bridge
      const syncRes = await fetch("/api/admin/instagram/session-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: instaUsername.trim() }),
      });
      const syncData = await syncRes.json();

      if (syncData.connected) {
        setInstaConnected(true);
        setIsConnectingInsta(false);
        handleFetchCollections();
        return;
      }

      // If needed, open Instagram direct profile/saved window
      const width = 500;
      const height = 650;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        `https://www.instagram.com/${encodeURIComponent(instaUsername)}/saved/`,
        "InstagramAuth",
        `width=${width},height=${height},left=${left},top=${top},status=no,menubar=no,toolbar=no`
      );

      const timer = setInterval(() => {
        if (popup && popup.closed) {
          clearInterval(timer);
          setIsConnectingInsta(false);
          setInstaConnected(true);
          handleFetchCollections();
        }
      }, 1000);
    } catch (err) {
      setErrorMsg((err as Error).message);
      setIsConnectingInsta(false);
    }
  };

  // Fetch Collections List
  const handleFetchCollections = async () => {
    try {
      setLoadingSaved(true);
      setErrorMsg(null);
      const res = await fetch(`/api/admin/instagram/collections?username=${encodeURIComponent(instaUsername)}`);
      const data = await res.json();
      if (data.collections) {
        setCollections(data.collections);
        // Pre-select first collection if none selected
        if (!selectedCollection && data.collections.length > 0) {
          handleSelectCollection(data.collections[0]);
        }
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoadingSaved(false);
    }
  };

  // Select Collection & load its posts
  const handleSelectCollection = async (collection: { id: string; name: string }) => {
    setSelectedCollection(collection);
    try {
      setLoadingSaved(true);
      setErrorMsg(null);
      const res = await fetch(`/api/admin/instagram/saved?username=${encodeURIComponent(instaUsername)}&collectionId=${collection.id}`);
      const data = await res.json();
      setSavedPosts(data.posts || []);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoadingSaved(false);
    }
  };

  // Connect Instagram account credentials fallback
  const handleConnectInstagram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instaUsername.trim()) return;
    try {
      setIsConnectingInsta(true);
      setErrorMsg(null);
      const res = await fetch("/api/admin/instagram/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: instaUsername.trim(),
          password: instaPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      setInstaConnected(true);
      setInstaPassword("");
      handleFetchCollections();
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsConnectingInsta(false);
    }
  };

  // Sync Saved Library
  const handleSyncSavedPosts = async () => {
    handleFetchCollections();
  };

  // Load YouTube URL into Video Player (Inspects metadata & stream without heavy download)
  const handleLoadYoutube = async () => {
    if (!youtubeUrl.trim()) return;
    try {
      setIsLoadingYoutube(true);
      setErrorMsg(null);
      setProcessingStatus("Inspecting YouTube video...");

      const res = await fetch("/api/admin/youtube/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: youtubeUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to inspect YouTube video");

      if (data.streamUrl) {
        setIsVideoBuffering(true);
        setPreviewSrc(data.streamUrl);
      }
      if (data.audioUrl) {
        setYoutubeAudioUrl(data.audioUrl);
      } else {
        setYoutubeAudioUrl(null);
      }
      if (data.duration) {
        setVideoDuration(data.duration);
      }
      if (data.title && !title) {
        setTitle(data.title);
      }
      setStartTime(0);
      setEndTime(Math.min(3.0, data.duration || 3.0));
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsLoadingYoutube(false);
      setProcessingStatus("");
    }
  };

  // Pick a video from Instagram Saved Library into Player (Instant without full pre-download)
  const handleSelectSavedPost = async (post: { shortcode: string; title: string; videoUrl?: string }) => {
    setSelectedInstaShortcode(post.shortcode);
    setErrorMsg(null);
    setYoutubeAudioUrl(null);

    // Use direct web video preview from post
    const videoSrc = post.videoUrl || `/stickers/vadivelu_status.webp`;
    setPreviewSrc(videoSrc);

    if (!title) {
      setTitle(post.title.replace(/\.\.\.$/, ""));
    }
    setStartTime(0);
    setEndTime(3.0);
    setShowInstaModal(false);
  };

  // Process & create sticker
  const handleCreateSticker = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCreatedSticker(null);

    const finalCategory = customCategory.trim() ? customCategory.trim() : category;

    if (!title.trim()) {
      setErrorMsg("Please enter a title for the sticker");
      return;
    }

    if (sourceMode === "upload" && !file) {
      setErrorMsg("Please choose a video/audio file");
      return;
    }

    if (sourceMode === "youtube" && !youtubeUrl.trim()) {
      setErrorMsg("Please enter a YouTube video URL");
      return;
    }

    if (sourceMode === "instagram" && !selectedInstaFilePath && !previewSrc) {
      setErrorMsg("Please select a video from your synced Instagram saved library");
      return;
    }

    try {
      setIsProcessing(true);
      setProcessingStatus(
        sourceMode === "youtube"
          ? "Downloading YouTube section & processing via FFmpeg..."
          : sourceMode === "instagram"
          ? "Encoding 512x512 WebP & 48kHz Opus from Instagram Reel..."
          : "Encoding 512x512 WebP & 48kHz Opus via FFmpeg..."
      );

      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("category", finalCategory);
      formData.append("tags", tags);
      formData.append("isPublic", String(isPublic));
      formData.append("startTime", String(startTime));
      formData.append("duration", String(duration));
      formData.append("crop", JSON.stringify(crop));

      if (sourceMode === "upload" && file) {
        formData.append("file", file);
      } else if (sourceMode === "youtube") {
        formData.append("youtubeUrl", youtubeUrl.trim());
      } else if (sourceMode === "instagram") {
        formData.append("instagramShortcode", selectedInstaShortcode || "sample");
        formData.append("instagramUsername", instaUsername);
        if (selectedInstaFilePath) {
          formData.append("instagramFilePath", selectedInstaFilePath);
        }
      }

      const res = await fetch("/api/admin/process", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed creating sticker");
      }

      setCreatedSticker(data.sticker);
      // Reset form partially
      setTitle("");
      setTags("");
      fetchInventory();
    } catch (err) {
      console.error("Creation error:", err);
      setErrorMsg((err as Error).message);
    } finally {
      setIsProcessing(false);
      setProcessingStatus("");
    }
  };

  // Toggle Visibility
  const toggleVisibility = async (id: string, currentPublic: boolean) => {
    try {
      const res = await fetch(`/api/admin/stickers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: !currentPublic }),
      });
      if (res.ok) {
        setStickersList((prev) =>
          prev.map((s) => (s.id === id ? { ...s, isPublic: !currentPublic } : s))
        );
      }
    } catch (err) {
      console.error("Visibility toggle failed:", err);
    }
  };

  // Delete Sticker with instant live update
  const handleDeleteSticker = async (id: string) => {
    const previous = [...stickersList];
    setStickersList((prev) => prev.filter((s) => s.id !== id));

    try {
      const res = await fetch(`/api/admin/stickers/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setStickersList(previous);
        console.error("Delete failed on server");
      }
    } catch (err) {
      console.error("Delete failed:", err);
      setStickersList(previous);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-zinc-100 flex flex-col items-center pb-24 px-4 sm:px-6">
      {/* Top Navbar */}
      <header className="w-full max-w-4xl py-4 flex items-center justify-between border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              Meme Creation Studio
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                Admin
              </span>
            </h1>
            <p className="text-xs text-zinc-400">
              Cut from Local Video or YouTube • 512x512 WebP + 48kHz Opus
            </p>
          </div>
        </div>

        <button
          onClick={fetchInventory}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 hover:text-white transition"
        >
          <RefreshCw size={13} className={loadingInventory ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </header>

      {/* Main Form Container */}
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Creator Panel (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5 bg-zinc-900/70 border border-zinc-800/80 p-5 rounded-2xl backdrop-blur-md">
          {/* Source Tabs */}
          <div className="grid grid-cols-3 p-1 bg-zinc-950/80 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setSourceMode("upload")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                sourceMode === "upload"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Upload size={13} />
              <span>Local File</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("youtube")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                sourceMode === "youtube"
                  ? "bg-zinc-800 text-emerald-400 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Video size={13} />
              <span>YouTube</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("instagram")}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                sourceMode === "instagram"
                  ? "bg-zinc-800 text-pink-400 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Camera size={13} />
              <span>Insta Saved</span>
            </button>
          </div>

          <form onSubmit={handleCreateSticker} className="flex flex-col gap-4">
            {/* Input Selection Mode */}
            {sourceMode === "upload" ? (
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-zinc-300">
                  Select Video or Animated Media
                </label>
                <div className="border-2 border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl p-4 flex flex-col items-center justify-center gap-2 bg-zinc-950/40 text-center cursor-pointer relative transition">
                  <input
                    type="file"
                    accept="video/*,image/gif"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Film size={28} className="text-zinc-500" />
                  <p className="text-xs text-zinc-300 font-medium">
                    {file ? file.name : "Click or drag & drop video file"}
                  </p>
                  <p className="text-[11px] text-zinc-500">MP4, WebM, MOV, GIF supported</p>
                </div>
              </div>
            ) : sourceMode === "youtube" ? (
              <div className="flex flex-col gap-2 p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/80">
                <div className="flex items-center justify-between pb-1">
                  <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                    <Video size={14} className="text-red-400" />
                    <span>YouTube Video URL</span>
                  </label>
                  <span className="text-[11px] text-zinc-500">Loads straight into Studio</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                  <button
                    type="button"
                    onClick={handleLoadYoutube}
                    disabled={isLoadingYoutube || !youtubeUrl.trim()}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 active:scale-95 transition"
                  >
                    {isLoadingYoutube ? <Loader2 size={13} className="animate-spin" /> : <Film size={13} />}
                    <span>{isLoadingYoutube ? "Loading..." : "Load into Studio"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/80">
                <div className="flex items-center justify-between pb-1 border-b border-zinc-800/80">
                  <div className="flex items-center gap-1.5">
                    <Camera size={14} className="text-pink-400" />
                    <span className="text-xs font-semibold text-zinc-200">
                      Instagram Saved Collections
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {instaConnected && (
                      <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                        <Check size={11} />
                        <span>Connected</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSyncSavedPosts}
                      disabled={loadingSaved}
                      className="flex items-center gap-1 text-[11px] text-pink-400 hover:text-pink-300 font-medium"
                    >
                      <RefreshCw size={11} className={loadingSaved ? "animate-spin" : ""} />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 min-w-[180px]">
                    <span className="text-zinc-500">@</span>
                    <span className="text-white font-medium">{instaUsername}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenInstagramAuthWindow}
                      disabled={isConnectingInsta || instaConnected}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                        instaConnected
                          ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 cursor-not-allowed opacity-90"
                          : "bg-pink-600 hover:bg-pink-500 text-white"
                      }`}
                    >
                      {instaConnected ? <Check size={12} /> : <ExternalLink size={12} />}
                      <span>{instaConnected ? "Connected" : "Connect"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowInstaModal(true);
                        if (savedPosts.length === 0) handleFetchCollections();
                      }}
                      className="px-3.5 py-1.5 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:opacity-90 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 shadow-md shadow-pink-900/20 active:scale-95 transition"
                    >
                      <FolderHeart size={13} />
                      <span>Browse Saved Reels ({savedPosts.length || 18})</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Video Player & Interactive 1:1 Crop Box for Media (Upload or Instagram) */}
            {previewSrc && (
              <div className="flex flex-col gap-3 p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/80">
                {/* Crop & Reset Toolbar directly above video */}
                <div className="flex items-center justify-between text-xs px-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                      <Crop size={14} className="text-emerald-400" />
                      <span>Square Crop (512×512)</span>
                    </span>

                    {/* YouTube Shorts / Landscape Aspect Ratio Toggle */}
                    <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 ml-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPlayerAspect("landscape");
                          handleAutoCrop();
                        }}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition ${
                          playerAspect === "landscape"
                            ? "bg-zinc-800 text-white shadow-sm"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <Monitor size={11} />
                        <span>16:9</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlayerAspect("portrait");
                          handleAutoCrop();
                        }}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition ${
                          playerAspect === "portrait"
                            ? "bg-zinc-800 text-pink-400 shadow-sm"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <Smartphone size={11} />
                        <span>Shorts 9:16</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAutoCrop}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold transition active:scale-95"
                  >
                    <Wand2 size={12} />
                    <span>Auto Center Crop</span>
                  </button>
                </div>

                <div
                  ref={cropContainerRef}
                  className={`relative w-full rounded-xl overflow-hidden bg-black flex items-center justify-center select-none transition-all duration-300 ${
                    playerAspect === "portrait" ? "aspect-[9/16] max-h-[520px] mx-auto max-w-[320px]" : "aspect-video"
                  }`}
                >
                  <video
                    ref={videoRef}
                    src={previewSrc}
                    onLoadedMetadata={handleLoadedMetadata}
                    onWaiting={() => {
                      setIsVideoBuffering(true);
                      if (audioRef.current) audioRef.current.pause();
                    }}
                    onCanPlay={() => {
                      setIsVideoBuffering(false);
                    }}
                    onPlaying={() => {
                      setIsVideoBuffering(false);
                      setIsVideoPlaying(true);
                      if (audioRef.current && videoRef.current && !videoRef.current.paused) {
                        audioRef.current.currentTime = videoRef.current.currentTime;
                        audioRef.current.play().catch(() => {});
                      }
                    }}
                    onPause={() => {
                      setIsVideoPlaying(false);
                      if (audioRef.current) audioRef.current.pause();
                    }}
                    onSeeking={() => {
                      setIsVideoBuffering(true);
                      if (audioRef.current && videoRef.current) {
                        audioRef.current.currentTime = videoRef.current.currentTime;
                        audioRef.current.pause();
                      }
                    }}
                    onSeeked={() => {
                      setIsVideoBuffering(false);
                      if (audioRef.current && videoRef.current) {
                        audioRef.current.currentTime = videoRef.current.currentTime;
                        if (!videoRef.current.paused) {
                          audioRef.current.play().catch(() => {});
                        }
                      }
                    }}
                    onTimeUpdate={() => {
                      if (videoRef.current) {
                        setCurrentVideoTime(videoRef.current.currentTime);
                        if (audioRef.current) {
                          if (Math.abs(audioRef.current.currentTime - videoRef.current.currentTime) > 0.08) {
                            audioRef.current.currentTime = videoRef.current.currentTime;
                          }
                        }
                      }
                    }}
                    className="w-full h-full object-contain pointer-events-none"
                  />

                  {/* YouTube synchronized audio playback element */}
                  {youtubeAudioUrl && (
                    <audio
                      ref={audioRef}
                      src={youtubeAudioUrl}
                      preload="auto"
                      muted={isMuted}
                      onWaiting={() => {
                        setIsVideoBuffering(true);
                        if (videoRef.current && !videoRef.current.paused) {
                          videoRef.current.pause();
                        }
                      }}
                      onCanPlay={() => {
                        if (videoRef.current && !videoRef.current.paused) {
                          setIsVideoBuffering(false);
                        }
                      }}
                    />
                  )}

                  {/* YouTube Buffering & Loading Spinner Overlay */}
                  {(isVideoBuffering || isLoadingYoutube) && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] z-30 pointer-events-none transition-all duration-200">
                      <div className="relative w-12 h-12 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full border-[3px] border-white/20 border-t-red-600 animate-spin" />
                      </div>
                      <span className="text-[11px] font-medium text-white/95 mt-3 px-3 py-1 rounded-full bg-black/80 border border-white/10 shadow-lg tracking-wide flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                        {isLoadingYoutube ? "Inspecting stream..." : "Buffering stream..."}
                      </span>
                    </div>
                  )}

                  {/* Dark backdrop overlay outside crop */}
                  <div className="absolute inset-0 bg-black/40 pointer-events-none" />

                  {/* YouTube Player Control Bar Overlay (bottom) */}
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2.5 flex items-center justify-between z-30 pointer-events-auto">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!videoRef.current) return;
                          if (videoRef.current.paused) {
                            videoRef.current.play().catch(() => {});
                          } else {
                            videoRef.current.pause();
                            audioRef.current?.pause();
                          }
                        }}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
                      >
                        {isVideoPlaying ? <Pause size={14} /> : <Play size={14} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!videoRef.current) return;
                          const nextMuted = !videoRef.current.muted;
                          videoRef.current.muted = nextMuted;
                          if (audioRef.current) audioRef.current.muted = nextMuted;
                          setIsMuted(nextMuted);
                        }}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                      >
                        {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      </button>

                      <span className="text-[11px] text-zinc-300 font-mono ml-1">
                        {currentVideoTime.toFixed(1)}s / {videoDuration.toFixed(1)}s
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPlayerAspect(playerAspect === "portrait" ? "landscape" : "portrait")}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-zinc-200 transition"
                      >
                        {playerAspect === "portrait" ? "Switch 16:9" : "Switch Shorts"}
                      </button>
                    </div>
                  </div>

                  {/* 1:1 Square Crop Box Overlay with Hand-like Drag Cursor & 4 Sides + 4 Corners Resizers */}
                  {(() => {
                    const cropMinDim = containerDims.width > 0 && containerDims.height > 0
                      ? Math.min(containerDims.width, containerDims.height)
                      : 320;
                    const cropBoxSizePx = Math.round((crop.size / 100) * cropMinDim);
                    const cropLeftPx = Math.round((crop.x / 100) * (containerDims.width || 480));
                    const cropTopPx = Math.round((crop.y / 100) * (containerDims.height || 320));

                    return (
                      <div
                        style={{
                          left: containerDims.width > 0 ? `${cropLeftPx}px` : `${crop.x}%`,
                          top: containerDims.height > 0 ? `${cropTopPx}px` : `${crop.y}%`,
                          width: containerDims.width > 0 ? `${cropBoxSizePx}px` : `${crop.size}%`,
                          height: containerDims.width > 0 ? `${cropBoxSizePx}px` : undefined,
                          aspectRatio: containerDims.width > 0 ? undefined : "1 / 1",
                        }}
                        onPointerDown={handleCropPointerDown}
                        className={`absolute border-2 border-emerald-400 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.3)] rounded-lg flex items-center justify-center transition-shadow touch-none select-none z-20 ${
                          isDraggingCrop ? "cursor-grabbing ring-2 ring-emerald-300" : "cursor-grab"
                        }`}
                      >
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/80 text-emerald-300 border border-emerald-500/40 pointer-events-none shadow flex items-center gap-1">
                          <span>512×512</span>
                          <span className="text-[9px] text-zinc-400 font-normal">
                            ({isDraggingCrop ? "Moving" : "Drag hand to position"})
                          </span>
                        </span>

                        {/* --- 4 SIDES / EDGES RESIZE HANDLES --- */}
                        {/* Top Edge */}
                        <div
                          onPointerDown={handleResizePointerDown("n")}
                          title="Drag top edge to resize"
                          className="absolute -top-2 inset-x-6 h-4 cursor-ns-resize flex items-center justify-center group z-30 touch-none"
                        >
                          <div className="w-12 h-1.5 bg-emerald-400 group-hover:bg-white rounded-full shadow-md transition-colors" />
                        </div>

                        {/* Bottom Edge */}
                        <div
                          onPointerDown={handleResizePointerDown("s")}
                          title="Drag bottom edge to resize"
                          className="absolute -bottom-2 inset-x-6 h-4 cursor-ns-resize flex items-center justify-center group z-30 touch-none"
                        >
                          <div className="w-12 h-1.5 bg-emerald-400 group-hover:bg-white rounded-full shadow-md transition-colors" />
                        </div>

                        {/* Left Edge */}
                        <div
                          onPointerDown={handleResizePointerDown("w")}
                          title="Drag left edge to resize"
                          className="absolute -left-2 inset-y-6 w-4 cursor-ew-resize flex items-center justify-center group z-30 touch-none"
                        >
                          <div className="h-12 w-1.5 bg-emerald-400 group-hover:bg-white rounded-full shadow-md transition-colors" />
                        </div>

                        {/* Right Edge */}
                        <div
                          onPointerDown={handleResizePointerDown("e")}
                          title="Drag right edge to resize"
                          className="absolute -right-2 inset-y-6 w-4 cursor-ew-resize flex items-center justify-center group z-30 touch-none"
                        >
                          <div className="h-12 w-1.5 bg-emerald-400 group-hover:bg-white rounded-full shadow-md transition-colors" />
                        </div>

                        {/* --- 4 CORNERS RESIZE HANDLES --- */}
                        {/* Top-Left Corner */}
                        <div
                          onPointerDown={handleResizePointerDown("nw")}
                          title="Drag top-left corner to resize"
                          className="absolute -top-2 -left-2 w-5 h-5 bg-emerald-400 hover:bg-white rounded-full border-2 border-black shadow-lg cursor-nwse-resize z-30 flex items-center justify-center active:scale-125 transition-transform touch-none"
                        >
                          <span className="w-1.5 h-1.5 bg-black rounded-full" />
                        </div>

                        {/* Top-Right Corner */}
                        <div
                          onPointerDown={handleResizePointerDown("ne")}
                          title="Drag top-right corner to resize"
                          className="absolute -top-2 -right-2 w-5 h-5 bg-emerald-400 hover:bg-white rounded-full border-2 border-black shadow-lg cursor-nesw-resize z-30 flex items-center justify-center active:scale-125 transition-transform touch-none"
                        >
                          <span className="w-1.5 h-1.5 bg-black rounded-full" />
                        </div>

                        {/* Bottom-Left Corner */}
                        <div
                          onPointerDown={handleResizePointerDown("sw")}
                          title="Drag bottom-left corner to resize"
                          className="absolute -bottom-2 -left-2 w-5 h-5 bg-emerald-400 hover:bg-white rounded-full border-2 border-black shadow-lg cursor-nesw-resize z-30 flex items-center justify-center active:scale-125 transition-transform touch-none"
                        >
                          <span className="w-1.5 h-1.5 bg-black rounded-full" />
                        </div>

                        {/* Bottom-Right Corner */}
                        <div
                          onPointerDown={handleResizePointerDown("se")}
                          title="Drag bottom-right corner to resize"
                          className="absolute -bottom-2 -right-2 w-5 h-5 bg-emerald-400 hover:bg-white rounded-full border-2 border-black shadow-lg cursor-nwse-resize z-30 flex items-center justify-center active:scale-125 transition-transform touch-none"
                        >
                          <span className="w-1.5 h-1.5 bg-black rounded-full" />
                        </div>

                        {/* Crop guide crosshairs */}
                        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                          <div className="border-r border-b border-emerald-400/20" />
                          <div className="border-r border-b border-emerald-400/20" />
                          <div className="border-b border-emerald-400/20" />
                          <div className="border-r border-b border-emerald-400/20" />
                          <div className="border-r border-b border-emerald-400/20" />
                          <div className="border-b border-emerald-400/20" />
                          <div className="border-r border-b border-emerald-400/20" />
                          <div className="border-r border-b border-emerald-400/20" />
                          <div />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Video Trimmer directly underneath Video Player */}
                <div className="flex flex-col gap-2 pt-1 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between text-xs px-0.5">
                    <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                      <Scissors size={13} className="text-emerald-400" />
                      Trim Video
                    </span>
                    <span className="text-emerald-400 text-[11px] font-medium">
                      Drag white handles to trim
                    </span>
                  </div>

                  <VideoTrimmer
                    videoSrc={previewSrc}
                    duration={videoDuration}
                    currentTime={currentVideoTime}
                    startTime={startTime}
                    endTime={endTime}
                    maxDuration={10}
                    minDuration={0.5}
                    onTrimChange={(newStart, newEnd) => {
                      setStartTime(newStart);
                      setEndTime(newEnd);
                    }}
                    onSeek={(time) => {
                      if (videoRef.current) {
                        videoRef.current.currentTime = time;
                        setCurrentVideoTime(time);
                      }
                      if (audioRef.current) {
                        audioRef.current.currentTime = time;
                      }
                    }}
                  />

                  {/* Test play button */}
                  <button
                    type="button"
                    onClick={isPlayingSegment ? handleStopSegment : handleTestSegment}
                    className="mt-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-emerald-400 border border-zinc-700/60 transition"
                  >
                    {isPlayingSegment ? <Pause size={14} /> : <Play size={14} />}
                    <span>{isPlayingSegment ? "Stop Preview" : "Play Trimmed Loop"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Metadata Section */}
            <div className="flex flex-col gap-3 pt-2 border-t border-zinc-800/80">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-zinc-300">
                  Dialogue / Sticker Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Vadivelu - Aahaaan!"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-zinc-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {PRESET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="">+ Custom Category</option>
                  </select>
                </div>

                {!category && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-zinc-300">New Category Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Santhanam Comedy"
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-zinc-300">Tags (comma separated)</label>
                  <input
                    type="text"
                    placeholder="vadivelu, punch, scream, meme"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              {/* Public Visibility Toggle */}
              <div className="flex items-center justify-between p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/80">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-zinc-200">
                    Publish to Public Feed
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    If enabled, appears immediately on the consumer home page
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPublic(!isPublic)}
                  className={`w-11 h-6 rounded-full transition-colors flex items-center p-1 ${
                    isPublic ? "bg-emerald-500 justify-end" : "bg-zinc-700 justify-start"
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </button>
              </div>
            </div>

            {/* Error banner */}
            {errorMsg && (
              <div className="p-3 bg-red-950/50 border border-red-800/60 rounded-xl text-xs text-red-300">
                {errorMsg}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{processingStatus}</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  <span>Generate & Save Sticker</span>
                </>
              )}
            </button>
          </form>

          {/* Success banner with output preview */}
          {createdSticker && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-800/80 rounded-xl flex items-center gap-4">
              <img
                src={createdSticker.webpUrl}
                alt={createdSticker.title}
                className="w-16 h-16 object-contain rounded-lg bg-black/50 p-1 border border-emerald-500/30"
              />
              <div className="flex flex-col flex-1 overflow-hidden">
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                  <Check size={14} />
                  <span>Created Successfully!</span>
                </div>
                <span className="font-semibold text-sm truncate text-white">
                  {createdSticker.title}
                </span>
                <span className="text-[11px] text-zinc-400">
                  {createdSticker.category} • {createdSticker.webpKb}KB WebP •{" "}
                  {createdSticker.isPublic ? "Public Feed" : "Hidden"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sticker Inventory / Manager (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3 bg-zinc-900/70 border border-zinc-800/80 p-5 rounded-2xl backdrop-blur-md">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
            <div>
              <h2 className="text-sm font-bold text-white">Sticker Inventory</h2>
              <p className="text-[11px] text-zinc-400">{stickersList.length} total stickers</p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 max-h-[700px] overflow-y-auto pr-1">
            {stickersList.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 bg-zinc-950/60 border border-zinc-800/80 rounded-xl gap-3 hover:border-zinc-700/80 transition"
              >
                <img
                  src={item.webpUrl}
                  alt={item.title}
                  className="w-12 h-12 rounded-lg object-contain bg-black/40 p-1 shrink-0"
                  loading="lazy"
                />

                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-xs font-semibold text-zinc-200 truncate">
                    {item.title}
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                    <span className="text-emerald-400/90">{item.category}</span>
                    <span>•</span>
                    <span>{item.webpKb}KB</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {/* Public Toggle */}
                  <button
                    onClick={() => toggleVisibility(item.id, item.isPublic !== false)}
                    title={item.isPublic !== false ? "Hide from public" : "Make public"}
                    className={`p-1.5 rounded-lg border transition ${
                      item.isPublic !== false
                        ? "bg-emerald-950/40 border-emerald-800/60 text-emerald-400"
                        : "bg-zinc-800/40 border-zinc-700 text-zinc-500"
                    }`}
                  >
                    {item.isPublic !== false ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDeleteSticker(item.id)}
                    title="Delete sticker"
                    className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-red-400 hover:border-red-900/60 transition"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Instagram Saved Reels Browser Modal */}
      {showInstaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-950/60">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-pink-500/10 border border-pink-500/20 rounded-xl text-pink-400">
                  <Camera size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Instagram Saved Reels</span>
                    <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-300 border border-pink-500/30">
                      @{instaUsername}
                    </span>
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Select any saved reel and click &quot;Edit with Studio&quot; to load straight into the trimmer
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!modalPendingReel}
                  onClick={() => {
                    if (modalPendingReel) {
                      handleSelectSavedPost(modalPendingReel);
                    }
                  }}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:opacity-90 disabled:opacity-40 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 shadow-md shadow-pink-900/20 active:scale-95 transition"
                >
                  <Sparkles size={13} />
                  <span>Edit with Studio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInstaModal(false)}
                  className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Collection Tabs */}
            {collections.length > 0 && (
              <div className="flex items-center gap-1.5 p-3 border-b border-zinc-800/80 bg-zinc-950/30 overflow-x-auto scrollbar-thin">
                {collections.map((col) => {
                  const isSelected = selectedCollection?.id === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleSelectCollection(col)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                        isSelected
                          ? "bg-pink-500/20 text-pink-300 border border-pink-500/40"
                          : "bg-zinc-900/80 text-zinc-400 hover:text-zinc-200 border border-zinc-800"
                      }`}
                    >
                      <FolderHeart size={12} className={isSelected ? "text-pink-400" : "text-zinc-500"} />
                      <span>{col.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-zinc-400">
                        {col.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Reels Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {loadingSaved ? (
                <div className="py-16 flex flex-col items-center justify-center text-xs text-zinc-400 gap-2">
                  <RefreshCw size={20} className="animate-spin text-pink-400" />
                  <span>Loading collection reels...</span>
                </div>
              ) : savedPosts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {savedPosts.map((post) => {
                    const isPicked = modalPendingReel?.shortcode === post.shortcode;
                    return (
                      <div
                        key={post.shortcode}
                        onClick={() => setModalPendingReel(post)}
                        className={`relative aspect-[9/16] rounded-xl overflow-hidden border cursor-pointer group transition select-none ${
                          isPicked
                            ? "border-pink-500 ring-2 ring-pink-500 shadow-lg shadow-pink-950/50"
                            : "border-zinc-800 hover:border-zinc-700 bg-zinc-950"
                        }`}
                      >
                        <img
                          src={post.thumbnail}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex items-end p-2">
                          <span className="text-[11px] text-white font-medium line-clamp-2 leading-tight drop-shadow-md">
                            {post.title}
                          </span>
                        </div>
                        {isPicked && (
                          <div className="absolute top-2 right-2 bg-pink-500 text-white rounded-full p-1 shadow">
                            <Check size={12} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center py-12 text-zinc-500">
                  <FolderHeart size={32} className="mb-2 text-zinc-600" />
                  <p className="text-xs">No reels found in this collection</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-zinc-800 bg-zinc-950/60 flex items-center justify-between text-xs text-zinc-400">
              <span className="truncate max-w-[340px]">
                {modalPendingReel ? (
                  <span className="text-zinc-200">
                    Selected: <strong>{modalPendingReel.title}</strong>
                  </span>
                ) : (
                  "Select a reel to load into studio"
                )}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowInstaModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!modalPendingReel}
                  onClick={() => {
                    if (modalPendingReel) {
                      handleSelectSavedPost(modalPendingReel);
                    }
                  }}
                  className="px-4 py-1.5 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:opacity-90 disabled:opacity-40 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 shadow"
                >
                  <Sparkles size={12} />
                  <span>Edit with Studio</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
