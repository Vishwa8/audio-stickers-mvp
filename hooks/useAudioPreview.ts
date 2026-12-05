"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export function useAudioPreview() {
  const [activeStickerId, setActiveStickerId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const handleEnded = () => {
      setIsPlaying(false);
      setActiveStickerId(null);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleError = () => {
      setIsPlaying(false);
      setActiveStickerId(null);
    };

    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.pause();
      audio.src = "";
    };
  }, []);

  const play = useCallback((id: string, audioUrl: string) => {
    if (!audioRef.current) return;

    if (activeStickerId === id && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    audioRef.current.src = audioUrl;

    audioRef.current
      .play()
      .then(() => {
        setActiveStickerId(id);
        setIsPlaying(true);
      })
      .catch((err) => {
        console.warn("Audio play prevented:", err);
        setIsPlaying(false);
        setActiveStickerId(null);
      });
  }, [activeStickerId, isPlaying]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setActiveStickerId(null);
  }, []);

  return {
    activeStickerId,
    isPlaying,
    play,
    stop,
  };
}
