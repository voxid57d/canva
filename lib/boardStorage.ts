"use client";

import type { BoardData, BoardSummary, ViewTransform } from "@/components/canvas/types";

const BOARD_INDEX_KEY = "infinite-canvas-brainstorm.boards.v1";
const boardKey = (id: string) => `infinite-canvas-brainstorm.board.${id}.v1`;

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const defaultView: ViewTransform = { x: 0, y: 0, scale: 1 };

function readJson<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function createBoardData(name: string, id = createId()): BoardData {
  const now = Date.now();
  return {
    id,
    name: name.trim() || "Untitled Board",
    createdAt: now,
    updatedAt: now,
    cards: [],
    connections: [],
    view: defaultView,
  };
}

export function listBoards(): BoardSummary[] {
  return readJson<BoardSummary[]>(BOARD_INDEX_KEY, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveBoard(board: BoardData) {
  const updatedBoard = { ...board, updatedAt: Date.now() };
  writeJson(boardKey(board.id), updatedBoard);

  const summaries = listBoards();
  const nextSummary: BoardSummary = {
    id: updatedBoard.id,
    name: updatedBoard.name,
    createdAt: updatedBoard.createdAt,
    updatedAt: updatedBoard.updatedAt,
  };
  const nextSummaries = [nextSummary, ...summaries.filter((item) => item.id !== board.id)];
  writeJson(BOARD_INDEX_KEY, nextSummaries);
  return updatedBoard;
}

export function loadBoard(id: string): BoardData | null {
  return readJson<BoardData | null>(boardKey(id), null);
}

export function ensureBoard(id: string, name = "Untitled Board") {
  const existing = loadBoard(id);
  if (existing) return existing;
  return saveBoard(createBoardData(name, id));
}

export function createBoard(name: string) {
  return saveBoard(createBoardData(name));
}

export function deleteBoard(id: string) {
  window.localStorage.removeItem(boardKey(id));
  writeJson(
    BOARD_INDEX_KEY,
    listBoards().filter((board) => board.id !== id),
  );
}

export function renameBoard(id: string, name: string) {
  const board = loadBoard(id);
  if (!board) return null;
  return saveBoard({ ...board, name: name.trim() || "Untitled Board" });
}
