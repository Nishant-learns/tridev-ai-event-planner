"use client";

import { Hand, Maximize2, Minus, MousePointer2, Plus } from "lucide-react";

interface Props {
  tool: "select" | "pan";
  zoom: number;
  onSelectTool: (tool: "select" | "pan") => void;
  onZoomChange: (nextZoom: number) => void;
}

/**
 * Floating Stitch-style desktop bottom canvas toolbar for tool mode and zoom.
 */
export function CanvasToolbar({
  tool,
  zoom,
  onSelectTool,
  onZoomChange,
}: Props) {
  return (
    <div className="stitch-node-shadow fixed right-6 bottom-4 z-20 hidden items-center gap-1 rounded-full border border-[#2D2F34] bg-[#1E1F22]/90 px-2 py-1 backdrop-blur-md lg:inline-flex">
      <button
        type="button"
        onClick={() => onSelectTool("select")}
        aria-label="Select tool"
        aria-pressed={tool === "select"}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          tool === "select"
            ? "bg-[#282A2E] text-[#E3E3E3]"
            : "text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
        }`}
      >
        <MousePointer2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onSelectTool("pan")}
        aria-label="Pan canvas"
        aria-pressed={tool === "pan"}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
          tool === "pan"
            ? "bg-[#282A2E] text-[#E3E3E3]"
            : "text-[#A0A6AD] hover:bg-[#282A2E] hover:text-[#E3E3E3]"
        }`}
      >
        <Hand className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="mx-1 h-4 w-px bg-[#2D2F34]" aria-hidden="true" />
      <button
        type="button"
        onClick={() => onZoomChange(Math.max(70, zoom - 10))}
        aria-label="Zoom out"
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="px-1.5 font-mono text-[11px] text-[#E3E3E3] tabular-nums">
        {zoom}%
      </span>
      <button
        type="button"
        onClick={() => onZoomChange(Math.min(130, zoom + 10))}
        aria-label="Zoom in"
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onZoomChange(100)}
        aria-label="Reset zoom to 100%"
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#A0A6AD] transition-colors hover:bg-[#282A2E] hover:text-[#E3E3E3]"
      >
        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
