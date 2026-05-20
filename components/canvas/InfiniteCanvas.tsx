"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { BrainstormCard } from "./BrainstormCard";
import { CanvasToolbar } from "./CanvasToolbar";
import { ConnectionLayer } from "./ConnectionLayer";
import type { AnchorPoint, AnchorSide, BoardSummary, CanvasCard, Connection } from "./types";
import { usePanZoom } from "./usePanZoom";
import { ensureBoard, saveBoard } from "@/lib/boardStorage";

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

type DragState =
  | {
      type: "card";
      startPointer: { x: number; y: number };
      startCards: Record<string, { x: number; y: number }>;
    }
  | {
      type: "resize";
      id: string;
      startPointer: { x: number; y: number };
      startSize: { width: number; height: number };
    }
  | {
      type: "pan";
      startPointer: { x: number; y: number };
    }
  | {
      type: "selection";
      additive: boolean;
      start: { x: number; y: number };
      current: { x: number; y: number };
    };

function getAnchorPosition(card: CanvasCard, side: AnchorSide): AnchorPoint {
  const positions = {
    top: { x: card.x + card.width / 2, y: card.y },
    right: { x: card.x + card.width, y: card.y + card.height / 2 },
    bottom: { x: card.x + card.width / 2, y: card.y + card.height },
    left: { x: card.x, y: card.y + card.height / 2 },
  };

  return { cardId: card.id, side, ...positions[side] };
}

function normalizeRect(start: { x: number; y: number }, end: { x: number; y: number }) {
  const left = Math.min(start.x, end.x);
  const top = Math.min(start.y, end.y);
  return {
    left,
    top,
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
    right: Math.max(start.x, end.x),
    bottom: Math.max(start.y, end.y),
  };
}

function cardIntersectsRect(card: CanvasCard, rect: ReturnType<typeof normalizeRect>) {
  return (
    card.x < rect.right &&
    card.x + card.width > rect.left &&
    card.y < rect.bottom &&
    card.y + card.height > rect.top
  );
}

function isAdditiveSelection(event: React.PointerEvent | PointerEvent) {
  return event.shiftKey || event.ctrlKey || event.metaKey;
}

type InfiniteCanvasProps = {
  boardId: string;
};

export function InfiniteCanvas({ boardId }: InfiniteCanvasProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const cardsRef = useRef<CanvasCard[]>([]);
  const selectedCardIdsRef = useRef<string[]>([]);
  const viewScaleRef = useRef(1);
  const pendingRef = useRef<{ from: AnchorPoint; to: { x: number; y: number } } | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [boardMeta, setBoardMeta] = useState<BoardSummary | null>(null);
  const [boardName, setBoardName] = useState("Untitled Board");
  const [cards, setCards] = useState<CanvasCard[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [titleFocusCardId, setTitleFocusCardId] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [selectionBox, setSelectionBox] = useState<{
    start: { x: number; y: number };
    current: { x: number; y: number };
  } | null>(null);
  const [pendingConnection, setPendingConnection] = useState<{
    from: AnchorPoint;
    to: { x: number; y: number };
  } | null>(null);
  const {
    view,
    isSpaceDown,
    screenToCanvas,
    setView,
    zoomAt,
    panBy,
    resetView,
    fitToScreen,
  } = usePanZoom();

  useEffect(() => {
    const board = ensureBoard(boardId, "Untitled Board");
    setBoardMeta({
      id: board.id,
      name: board.name,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
    });
    setBoardName(board.name);
    setCards(board.cards);
    setConnections(board.connections);
    setView(board.view);
    setIsLoaded(true);
  }, [boardId, setView]);

  useEffect(() => {
    if (!isLoaded || !boardMeta) return;

    const timeout = window.setTimeout(() => {
      saveBoard({
        ...boardMeta,
        name: boardName.trim() || "Untitled Board",
        cards,
        connections,
        view,
      });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [boardMeta, boardName, cards, connections, isLoaded, view]);

  useEffect(() => {
    pendingRef.current = pendingConnection;
  }, [pendingConnection]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  useEffect(() => {
    selectedCardIdsRef.current = selectedCardIds;
  }, [selectedCardIds]);

  useEffect(() => {
    viewScaleRef.current = view.scale;
  }, [view.scale]);

  const cardMap = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);

  const getAnchorPoint = useCallback(
    (cardId: string, side: AnchorSide) => {
      const card = cardMap.get(cardId);
      return card ? getAnchorPosition(card, side) : null;
    },
    [cardMap],
  );

  const contentBounds = useMemo(() => {
    if (!cards.length) return undefined;
    return cards.reduce(
      (bounds, card) => ({
        minX: Math.min(bounds.minX, card.x),
        minY: Math.min(bounds.minY, card.y),
        maxX: Math.max(bounds.maxX, card.x + card.width),
        maxY: Math.max(bounds.maxY, card.y + card.height),
      }),
      { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
    );
  }, [cards]);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvasRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const pending = pendingRef.current;
      if (pending) {
        setPendingConnection({
          ...pending,
          to: screenToCanvas(event.clientX, event.clientY, bounds),
        });
        return;
      }

      const drag = dragStateRef.current;
      if (!drag) return;

      if (drag.type === "pan") {
        panBy(event.clientX - drag.startPointer.x, event.clientY - drag.startPointer.y);
        drag.startPointer = { x: event.clientX, y: event.clientY };
        return;
      }

      if (drag.type === "selection") {
        const current = screenToCanvas(event.clientX, event.clientY, bounds);
        drag.current = current;
        setSelectionBox({ start: drag.start, current });
        return;
      }

      const dx = (event.clientX - drag.startPointer.x) / viewScaleRef.current;
      const dy = (event.clientY - drag.startPointer.y) / viewScaleRef.current;

      if (drag.type === "card") {
        setCards((current) =>
          current.map((card) => {
            const startCard = drag.startCards[card.id];
            return startCard ? { ...card, x: startCard.x + dx, y: startCard.y + dy } : card;
          }),
        );
      } else {
        setCards((current) =>
          current.map((card) =>
            card.id === drag.id
              ? {
                  ...card,
                  width: Math.max(260, drag.startSize.width + dx),
                  height: Math.max(230, drag.startSize.height + dy),
                }
              : card,
          ),
        );
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      const pending = pendingRef.current;
      if (pending) {
        const target = document.elementFromPoint(event.clientX, event.clientY);
        const anchor = target instanceof HTMLElement ? target.closest("[data-anchor-card]") : null;
        const toCardId = anchor?.getAttribute("data-anchor-card");
        const toSide = anchor?.getAttribute("data-anchor-side") as AnchorSide | null;

        if (toCardId && toSide && toCardId !== pending.from.cardId) {
          setConnections((current) => [
            ...current,
            {
              id: createId(),
              fromCardId: pending.from.cardId,
              fromSide: pending.from.side,
              toCardId,
              toSide,
            },
          ]);
        }
        setPendingConnection(null);
        pendingRef.current = null;
      }

      if (drag?.type === "selection") {
        const rect = normalizeRect(drag.start, drag.current);
        const hasSelectionSize = rect.width > 4 / viewScaleRef.current || rect.height > 4 / viewScaleRef.current;

        if (hasSelectionSize) {
          const selectedByBox = cardsRef.current
            .filter((card) => cardIntersectsRect(card, rect))
            .map((card) => card.id);

          setSelectedCardIds((current) =>
            drag.additive ? Array.from(new Set([...current, ...selectedByBox])) : selectedByBox,
          );
          setSelectedConnectionId(null);
        }

        setSelectionBox(null);
      }

      dragStateRef.current = null;
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [panBy, screenToCanvas]);

  const deleteCardsById = useCallback((ids: string[]) => {
    const selected = new Set(ids);
    if (!selected.size) return;

    setCards((current) => current.filter((card) => !selected.has(card.id)));
    setConnections((current) =>
      current.filter(
        (connection) => !selected.has(connection.fromCardId) && !selected.has(connection.toCardId),
      ),
    );
    setSelectedCardIds((current) => current.filter((cardId) => !selected.has(cardId)));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      const target = event.target;
      const isEditingText =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);

      if (isEditingText) return;

      if (selectedConnectionId) {
        setConnections((current) => current.filter((connection) => connection.id !== selectedConnectionId));
        setSelectedConnectionId(null);
      } else if (selectedCardIds.length) {
        deleteCardsById(selectedCardIds);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteCardsById, selectedCardIds, selectedConnectionId]);

  const updateCard = useCallback((id: string, patch: Partial<CanvasCard>) => {
    setCards((current) => current.map((card) => (card.id === id ? { ...card, ...patch } : card)));
  }, []);

  const deleteCard = useCallback((id: string) => {
    deleteCardsById([id]);
  }, [deleteCardsById]);

  const handleCanvasDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target !== canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const point = screenToCanvas(event.clientX, event.clientY, bounds);
    const id = createId();

    setCards((current) => [
      ...current,
      {
        id,
        x: point.x - 170,
        y: point.y - 120,
        width: 340,
        height: 300,
        title: "New Card",
        mediaType: "text",
        text: "",
        mediaUrl: "",
      },
    ]);
    setSelectedCardIds([id]);
    setTitleFocusCardId(id);
    setSelectedConnectionId(null);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (event.target !== canvasRef.current) return;
    event.preventDefault();
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const factor = Math.exp(-event.deltaY * 0.0012);
    zoomAt(event.clientX, event.clientY, bounds, factor);
  };

  const startCardDrag = (id: string, event: React.PointerEvent) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const card = cardMap.get(id);
    if (!card) return;
    const currentSelection = selectedCardIdsRef.current;
    const idsToDrag = currentSelection.includes(id) ? currentSelection : [id];
    const startCards = Object.fromEntries(
      idsToDrag
        .map((cardId) => {
          const selectedCard = cardMap.get(cardId);
          return selectedCard ? [cardId, { x: selectedCard.x, y: selectedCard.y }] : null;
        })
        .filter((entry): entry is [string, { x: number; y: number }] => Boolean(entry)),
    );
    setSelectedCardIds(idsToDrag);
    setSelectedConnectionId(null);
    dragStateRef.current = {
      type: "card",
      startPointer: { x: event.clientX, y: event.clientY },
      startCards,
    };
  };

  const startResize = (id: string, event: React.PointerEvent) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const card = cardMap.get(id);
    if (!card) return;
    setSelectedCardIds([id]);
    dragStateRef.current = {
      type: "resize",
      id,
      startPointer: { x: event.clientX, y: event.clientY },
      startSize: { width: card.width, height: card.height },
    };
  };

  const startConnection = (cardId: string, side: AnchorSide, event: React.PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const from = getAnchorPoint(cardId, side);
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!from || !bounds) return;
    setSelectedCardIds([cardId]);
    setSelectedConnectionId(null);
    const next = { from, to: screenToCanvas(event.clientX, event.clientY, bounds) };
    pendingRef.current = next;
    setPendingConnection(next);
  };

  const selectConnection = (id: string) => {
    setSelectedConnectionId(id);
    setSelectedCardIds([]);
  };

  const zoomFromCenter = (factor: number) => {
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!bounds) return;
    zoomAt(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2, bounds, factor);
  };

  const gridSize = Math.max(6, 24 * view.scale);
  const selectedCards = useMemo(() => new Set(selectedCardIds), [selectedCardIds]);
  const visibleSelectionRect = selectionBox ? normalizeRect(selectionBox.start, selectionBox.current) : null;

  if (!isLoaded) {
    return (
      <main className="grid h-screen w-screen place-items-center bg-slate-950 text-slate-300">
        <div className="rounded-lg border border-slate-800 bg-slate-900 px-5 py-4 text-sm shadow-2xl shadow-black/30">
          Loading board...
        </div>
      </main>
    );
  }

  return (
    <main className="h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <CanvasToolbar
        scale={view.scale}
        onFit={() => {
          const bounds = canvasRef.current?.getBoundingClientRect();
          if (bounds) fitToScreen(bounds, contentBounds);
        }}
        onReset={resetView}
        onZoomIn={() => zoomFromCenter(1.18)}
        onZoomOut={() => zoomFromCenter(0.82)}
      />

      <div className="fixed left-1/2 top-5 z-30 flex h-12 -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/80 px-2 shadow-glow backdrop-blur">
        <Link
          className="grid h-9 w-9 place-items-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-cyan-200"
          href="/"
          title="Back to boards"
        >
          <ArrowLeft size={18} />
        </Link>
        <input
          className="h-9 w-56 rounded-md border border-transparent bg-slate-900/70 px-3 text-center text-sm font-semibold text-slate-100 outline-none transition focus:border-cyan-400"
          value={boardName}
          onChange={(event) => setBoardName(event.target.value)}
          onBlur={() => setBoardName((current) => current.trim() || "Untitled Board")}
        />
      </div>

      {selectedConnectionId ? (
        <button
          className="fixed right-5 top-5 z-30 flex h-10 items-center gap-2 rounded-md border border-rose-400/40 bg-rose-500/15 px-3 text-sm font-semibold text-rose-100 transition hover:bg-rose-500/25"
          onClick={() => {
            setConnections((current) => current.filter((item) => item.id !== selectedConnectionId));
            setSelectedConnectionId(null);
          }}
          type="button"
        >
          <Trash2 size={16} />
          Delete Connection
        </button>
      ) : selectedCardIds.length ? (
        <button
          className="fixed right-5 top-5 z-30 flex h-10 items-center gap-2 rounded-md border border-rose-400/40 bg-rose-500/15 px-3 text-sm font-semibold text-rose-100 transition hover:bg-rose-500/25"
          onClick={() => deleteCardsById(selectedCardIds)}
          type="button"
        >
          <Trash2 size={16} />
          Delete {selectedCardIds.length === 1 ? "Card" : `${selectedCardIds.length} Cards`}
        </button>
      ) : null}

      <div
        ref={canvasRef}
        className={`relative h-full w-full overflow-hidden ${
          isSpaceDown ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
        }`}
        style={{
          backgroundColor: "#020617",
          backgroundImage: "radial-gradient(circle, rgba(148, 163, 184, 0.32) 1px, transparent 1px)",
          backgroundPosition: `${view.x}px ${view.y}px`,
          backgroundSize: `${gridSize}px ${gridSize}px`,
        }}
        onDoubleClick={handleCanvasDoubleClick}
        onPointerDown={(event) => {
          if (event.target !== canvasRef.current) return;
          setSelectedConnectionId(null);
          if (isSpaceDown || event.button === 1) {
            event.preventDefault();
            dragStateRef.current = {
              type: "pan",
              startPointer: { x: event.clientX, y: event.clientY },
            };
            return;
          }
          if (event.button !== 0) return;

          const bounds = canvasRef.current.getBoundingClientRect();
          const start = screenToCanvas(event.clientX, event.clientY, bounds);
          if (!isAdditiveSelection(event)) setSelectedCardIds([]);
          dragStateRef.current = {
            type: "selection",
            additive: isAdditiveSelection(event),
            start,
            current: start,
          };
          setSelectionBox({ start, current: start });
        }}
        onAuxClick={(event) => {
          if (event.button === 1) event.preventDefault();
        }}
        onMouseDown={(event) => {
          if (event.button === 1) event.preventDefault();
        }}
        onWheel={handleWheel}
      >
        <div
          className="absolute left-0 top-0 h-px w-px origin-top-left"
          style={{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})` }}
        >
          <ConnectionLayer
            connections={connections}
            getAnchorPoint={getAnchorPoint}
            height={1}
            onSelectConnection={selectConnection}
            pendingConnection={pendingConnection}
            selectedConnectionId={selectedConnectionId}
            width={1}
          />

          {cards.map((card) => (
            <BrainstormCard
              autoFocusTitle={titleFocusCardId === card.id}
              card={card}
              isSelected={selectedCards.has(card.id)}
              key={card.id}
              onConnectionEnd={() => undefined}
              onConnectionStart={startConnection}
              onDelete={deleteCard}
              onDragStart={startCardDrag}
              onResizeStart={startResize}
              onSelect={(id, event) => {
                if (event.button !== 0) return;
                if (titleFocusCardId === id) setTitleFocusCardId(null);
                setSelectedCardIds((current) => {
                  if (!isAdditiveSelection(event)) {
                    return current.includes(id) ? current : [id];
                  }
                  return current.includes(id)
                    ? current.filter((cardId) => cardId !== id)
                    : [...current, id];
                });
                setSelectedConnectionId(null);
              }}
              onUpdate={updateCard}
            />
          ))}

          {visibleSelectionRect ? (
            <div
              className="pointer-events-none absolute border border-cyan-300 bg-cyan-400/10 shadow-[0_0_24px_rgba(34,211,238,0.18)]"
              style={{
                left: visibleSelectionRect.left,
                top: visibleSelectionRect.top,
                width: visibleSelectionRect.width,
                height: visibleSelectionRect.height,
              }}
            />
          ) : null}
        </div>
      </div>
    </main>
  );
}
