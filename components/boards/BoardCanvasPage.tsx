"use client";

import { useParams } from "next/navigation";
import { InfiniteCanvas } from "@/components/canvas/InfiniteCanvas";

export function BoardCanvasPage() {
  const params = useParams<{ boardId: string }>();
  return <InfiniteCanvas boardId={params.boardId} />;
}
