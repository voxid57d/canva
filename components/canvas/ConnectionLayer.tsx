"use client";

import type { AnchorPoint, Connection } from "./types";

type ConnectionLayerProps = {
  width: number;
  height: number;
  connections: Connection[];
  selectedConnectionId: string | null;
  pendingConnection: { from: AnchorPoint; to: { x: number; y: number } } | null;
  getAnchorPoint: (cardId: string, side: AnchorPoint["side"]) => AnchorPoint | null;
  onSelectConnection: (id: string) => void;
};

function curvePath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const distance = Math.max(80, Math.abs(to.x - from.x) * 0.5);
  const c1x = from.x + distance;
  const c2x = to.x - distance;
  return `M ${from.x} ${from.y} C ${c1x} ${from.y}, ${c2x} ${to.y}, ${to.x} ${to.y}`;
}

export function ConnectionLayer({
  width,
  height,
  connections,
  selectedConnectionId,
  pendingConnection,
  getAnchorPoint,
  onSelectConnection,
}: ConnectionLayerProps) {
  return (
    <svg
      className="pointer-events-none absolute left-0 top-0 overflow-visible"
      height={height}
      width={width}
      style={{ minHeight: height, minWidth: width }}
    >
      <defs>
        <filter id="connection-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {connections.map((connection) => {
        const from = getAnchorPoint(connection.fromCardId, connection.fromSide);
        const to = getAnchorPoint(connection.toCardId, connection.toSide);
        if (!from || !to) return null;

        const selected = selectedConnectionId === connection.id;
        const path = curvePath(from, to);

        return (
          <g className="pointer-events-auto" key={connection.id}>
            <path
              d={path}
              fill="none"
              stroke="transparent"
              strokeLinecap="round"
              strokeWidth={18}
              onPointerDown={(event) => {
                event.stopPropagation();
                onSelectConnection(connection.id);
              }}
            />
            <path
              d={path}
              fill="none"
              filter={selected ? "url(#connection-glow)" : undefined}
              stroke={selected ? "#22d3ee" : "#64748b"}
              strokeLinecap="round"
              strokeWidth={selected ? 4 : 2.5}
            />
          </g>
        );
      })}

      {pendingConnection ? (
        <path
          d={curvePath(pendingConnection.from, pendingConnection.to)}
          fill="none"
          stroke="#22d3ee"
          strokeDasharray="8 8"
          strokeLinecap="round"
          strokeWidth={3}
        />
      ) : null}
    </svg>
  );
}
