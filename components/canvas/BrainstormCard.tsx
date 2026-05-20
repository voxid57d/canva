"use client";

import { useEffect, useRef } from "react";
import {
  AlignLeft,
  GripVertical,
  Image as ImageIcon,
  Mic,
  PlaySquare,
  Trash2,
} from "lucide-react";
import type { AnchorSide, CanvasCard, MediaType } from "./types";

const mediaOptions: Array<{ type: MediaType; label: string; icon: React.ReactNode }> = [
  { type: "text", label: "Text", icon: <AlignLeft size={14} /> },
  { type: "picture", label: "Picture", icon: <ImageIcon size={14} /> },
  { type: "video", label: "Video", icon: <PlaySquare size={14} /> },
  { type: "voice", label: "Voice", icon: <Mic size={14} /> },
];

type BrainstormCardProps = {
  card: CanvasCard;
  autoFocusTitle?: boolean;
  isSelected: boolean;
  onSelect: (id: string, event: React.PointerEvent) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, patch: Partial<CanvasCard>) => void;
  onDragStart: (id: string, event: React.PointerEvent) => void;
  onResizeStart: (id: string, event: React.PointerEvent) => void;
  onConnectionStart: (cardId: string, side: AnchorSide, event: React.PointerEvent) => void;
  onConnectionEnd: (cardId: string, side: AnchorSide, event: React.PointerEvent) => void;
};

const anchorClass =
  "absolute z-20 h-4 w-4 rounded-full border-2 border-cyan-200 bg-cyan-500 shadow-[0_0_18px_rgba(34,211,238,0.8)] transition hover:scale-125";

function readFileAsDataUrl(file: File, onLoad: (url: string) => void) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    if (typeof reader.result === "string") onLoad(reader.result);
  });
  reader.readAsDataURL(file);
}

function anchorPosition(side: AnchorSide) {
  switch (side) {
    case "top":
      return "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2";
    case "right":
      return "right-0 top-1/2 -translate-y-1/2 translate-x-1/2";
    case "bottom":
      return "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2";
    case "left":
      return "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2";
  }
}

export function BrainstormCard({
  card,
  autoFocusTitle = false,
  isSelected,
  onSelect,
  onDelete,
  onUpdate,
  onDragStart,
  onResizeStart,
  onConnectionStart,
  onConnectionEnd,
}: BrainstormCardProps) {
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!autoFocusTitle) return;
    titleInputRef.current?.focus();
    titleInputRef.current?.select();
  }, [autoFocusTitle]);

  const renderMedia = () => {
    if (card.mediaType === "text") {
      return (
        <textarea
          className="h-full min-h-32 w-full resize-none rounded-md border border-slate-700 bg-slate-950/70 p-3 text-sm leading-6 text-slate-100 outline-none transition focus:border-cyan-400"
          value={card.text}
          onChange={(event) => onUpdate(card.id, { text: event.target.value })}
          placeholder="Capture ideas, markdown notes, tasks..."
        />
      );
    }

    if (card.mediaType === "picture") {
      return (
        <div className="space-y-3">
          <input
            className="w-full rounded-md border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-400"
            value={card.mediaUrl}
            onChange={(event) => onUpdate(card.id, { mediaUrl: event.target.value })}
            placeholder="Image URL"
          />
          <label className="block cursor-pointer rounded-md border border-dashed border-slate-600 px-3 py-2 text-center text-sm text-slate-300 transition hover:border-cyan-400">
            Upload image
            <input
              className="hidden"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) readFileAsDataUrl(file, (mediaUrl) => onUpdate(card.id, { mediaUrl }));
              }}
            />
          </label>
          {card.mediaUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="max-h-56 w-full rounded-md object-cover" alt={card.title} src={card.mediaUrl} />
          ) : (
            <div className="grid h-32 place-items-center rounded-md border border-slate-800 bg-slate-950/50 text-slate-500">
              <ImageIcon size={28} />
            </div>
          )}
        </div>
      );
    }

    if (card.mediaType === "video") {
      return (
        <div className="space-y-3">
          <input
            className="w-full rounded-md border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-400"
            value={card.mediaUrl}
            onChange={(event) => onUpdate(card.id, { mediaUrl: event.target.value })}
            placeholder="Video URL or uploaded file"
          />
          <label className="block cursor-pointer rounded-md border border-dashed border-slate-600 px-3 py-2 text-center text-sm text-slate-300 transition hover:border-cyan-400">
            Upload video
            <input
              className="hidden"
              type="file"
              accept="video/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) readFileAsDataUrl(file, (mediaUrl) => onUpdate(card.id, { mediaUrl }));
              }}
            />
          </label>
          {card.mediaUrl ? (
            <video className="max-h-56 w-full rounded-md bg-black" controls src={card.mediaUrl} />
          ) : (
            <div className="grid h-32 place-items-center rounded-md border border-slate-800 bg-slate-950/50 text-slate-500">
              <PlaySquare size={30} />
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <input
          className="w-full rounded-md border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-400"
          value={card.mediaUrl}
          onChange={(event) => onUpdate(card.id, { mediaUrl: event.target.value })}
          placeholder="Audio URL or uploaded file"
        />
        <label className="block cursor-pointer rounded-md border border-dashed border-slate-600 px-3 py-2 text-center text-sm text-slate-300 transition hover:border-cyan-400">
          Upload audio
          <input
            className="hidden"
            type="file"
            accept="audio/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) readFileAsDataUrl(file, (mediaUrl) => onUpdate(card.id, { mediaUrl }));
            }}
          />
        </label>
        {card.mediaUrl ? (
          <audio className="w-full" controls src={card.mediaUrl} />
        ) : (
          <div className="grid h-24 place-items-center rounded-md border border-slate-800 bg-slate-950/50 text-slate-500">
            <Mic size={28} />
          </div>
        )}
      </div>
    );
  };

  return (
    <article
      className={`absolute select-none rounded-lg border bg-slate-900/95 shadow-2xl shadow-black/40 backdrop-blur transition-colors ${
        isSelected ? "border-cyan-300 ring-2 ring-cyan-400/40" : "border-slate-700"
      }`}
      style={{
        width: card.width,
        height: card.height,
        transform: `translate3d(${card.x}px, ${card.y}px, 0)`,
      }}
      onPointerDown={(event) => onSelect(card.id, event)}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {(["top", "right", "bottom", "left"] as AnchorSide[]).map((side) => (
        <button
          aria-label={`Connect from ${side}`}
          className={`${anchorClass} ${anchorPosition(side)}`}
          data-anchor-card={card.id}
          data-anchor-side={side}
          key={side}
          type="button"
          onPointerDown={(event) => onConnectionStart(card.id, side, event)}
          onPointerUp={(event) => onConnectionEnd(card.id, side, event)}
        />
      ))}

      <header className="flex h-11 items-center gap-2 border-b border-slate-700 px-3">
        <button
          className="grid h-8 w-8 cursor-grab place-items-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 active:cursor-grabbing"
          title="Drag card"
          type="button"
          onPointerDown={(event) => onDragStart(card.id, event)}
        >
          <GripVertical size={17} />
        </button>
        <input
          ref={titleInputRef}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-100 outline-none"
          value={card.title}
          onChange={(event) => onUpdate(card.id, { title: event.target.value })}
        />
        <button
          className="grid h-8 w-8 place-items-center rounded-md text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
          onClick={() => onDelete(card.id)}
          title="Delete card"
          type="button"
        >
          <Trash2 size={16} />
        </button>
      </header>

      <div className="flex gap-1 border-b border-slate-800 px-3 py-2">
        {mediaOptions.map((option) => (
          <button
            className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-md text-xs font-semibold transition ${
              card.mediaType === option.type
                ? "bg-cyan-400 text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
            key={option.type}
            onClick={() => onUpdate(card.id, { mediaType: option.type })}
            type="button"
          >
            {option.icon}
            {option.label}
          </button>
        ))}
      </div>

      <div
        className="h-[calc(100%-90px)] overflow-auto p-3"
        onWheel={(event) => event.stopPropagation()}
      >
        {renderMedia()}
      </div>

      <button
        aria-label="Resize card"
        className="absolute bottom-1 right-1 h-5 w-5 cursor-nwse-resize rounded-sm border-b-2 border-r-2 border-cyan-300/80"
        type="button"
        onPointerDown={(event) => onResizeStart(card.id, event)}
      />
    </article>
  );
}
