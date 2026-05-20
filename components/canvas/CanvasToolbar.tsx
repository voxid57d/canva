"use client";

import { Focus, Minus, Plus, RotateCcw } from "lucide-react";

type CanvasToolbarProps = {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onReset: () => void;
};

export function CanvasToolbar({ scale, onZoomIn, onZoomOut, onFit, onReset }: CanvasToolbarProps) {
  const buttonClass =
    "grid h-10 w-10 place-items-center rounded-md border border-slate-700 bg-slate-900/90 text-slate-200 shadow-lg transition hover:border-cyan-400 hover:text-cyan-200";

  return (
    <div className="fixed left-5 top-5 z-30 flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 shadow-glow backdrop-blur">
      <button className={buttonClass} onClick={onZoomOut} title="Zoom out" type="button">
        <Minus size={18} />
      </button>
      <div className="min-w-16 px-2 text-center text-sm font-semibold text-cyan-100">
        {Math.round(scale * 100)}%
      </div>
      <button className={buttonClass} onClick={onZoomIn} title="Zoom in" type="button">
        <Plus size={18} />
      </button>
      <div className="mx-1 h-7 w-px bg-slate-700" />
      <button className={buttonClass} onClick={onFit} title="Fit to screen" type="button">
        <Focus size={18} />
      </button>
      <button className={buttonClass} onClick={onReset} title="Reset zoom and pan" type="button">
        <RotateCcw size={18} />
      </button>
    </div>
  );
}
