"use client";

import React from "react";

interface AudioVisualizerProps {
  isPlaying: boolean;
  bars?: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isPlaying, bars = 4 }) => {
  return (
    <div className="flex items-center gap-[3px] h-4">
      {Array.from({ length: bars }).map((_, index) => {
        const delays = ["0ms", "150ms", "300ms", "75ms"];
        const heights = ["100%", "70%", "85%", "60%"];
        
        return (
          <span
            key={index}
            className={`w-[3px] rounded-full transition-all duration-200 ${
              isPlaying
                ? "bg-emerald-400 animate-pulse"
                : "bg-zinc-600 h-1.5"
            }`}
            style={
              isPlaying
                ? {
                    height: heights[index % heights.length],
                    animationDelay: delays[index % delays.length],
                    animationDuration: "600ms",
                  }
                : undefined
            }
          />
        );
      })}
    </div>
  );
};
