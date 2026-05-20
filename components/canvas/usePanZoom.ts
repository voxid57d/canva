"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ViewTransform } from "./types";

const MIN_SCALE = 0.2;
const MAX_SCALE = 2.5;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

export function usePanZoom() {
  const [view, setView] = useState<ViewTransform>({ x: 0, y: 0, scale: 1 });
  const [isSpaceDown, setIsSpaceDown] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        if (isEditableTarget(event.target)) return;
        event.preventDefault();
        setIsSpaceDown(true);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") setIsSpaceDown(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const screenToCanvas = useCallback(
    (screenX: number, screenY: number, bounds: DOMRect) => ({
      x: (screenX - bounds.left - view.x) / view.scale,
      y: (screenY - bounds.top - view.y) / view.scale,
    }),
    [view],
  );

  const zoomAt = useCallback((screenX: number, screenY: number, bounds: DOMRect, factor: number) => {
    setView((current) => {
      const nextScale = clamp(current.scale * factor, MIN_SCALE, MAX_SCALE);
      const canvasX = (screenX - bounds.left - current.x) / current.scale;
      const canvasY = (screenY - bounds.top - current.y) / current.scale;

      return {
        scale: nextScale,
        x: screenX - bounds.left - canvasX * nextScale,
        y: screenY - bounds.top - canvasY * nextScale,
      };
    });
  }, []);

  const panBy = useCallback((dx: number, dy: number) => {
    setView((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
  }, []);

  const resetView = useCallback(() => setView({ x: 0, y: 0, scale: 1 }), []);

  const fitToScreen = useCallback(
    (bounds: DOMRect, contentBounds?: { minX: number; minY: number; maxX: number; maxY: number }) => {
      if (!contentBounds) {
        resetView();
        return;
      }

      const width = Math.max(1, contentBounds.maxX - contentBounds.minX);
      const height = Math.max(1, contentBounds.maxY - contentBounds.minY);
      const scale = clamp(Math.min(bounds.width / (width + 240), bounds.height / (height + 240)), MIN_SCALE, 1.6);

      setView({
        scale,
        x: bounds.width / 2 - ((contentBounds.minX + width / 2) * scale),
        y: bounds.height / 2 - ((contentBounds.minY + height / 2) * scale),
      });
    },
    [resetView],
  );

  return useMemo(
    () => ({
      view,
      setView,
      isSpaceDown,
      screenToCanvas,
      zoomAt,
      panBy,
      resetView,
      fitToScreen,
      minScale: MIN_SCALE,
      maxScale: MAX_SCALE,
    }),
    [fitToScreen, isSpaceDown, panBy, resetView, screenToCanvas, view, zoomAt],
  );
}
