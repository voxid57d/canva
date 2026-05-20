"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, ExternalLink, Layers3, Pencil, Plus, Trash2 } from "lucide-react";
import type { BoardSummary } from "@/components/canvas/types";
import { createBoard, deleteBoard, listBoards, renameBoard } from "@/lib/boardStorage";

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function BoardPicker() {
  const router = useRouter();
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [name, setName] = useState("New Brainstorm");
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  useEffect(() => {
    setBoards(listBoards());
  }, []);

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const board = createBoard(name);
    setBoards(listBoards());
    setName("");
    router.push(`/boards/${board.id}`);
  };

  const handleDelete = (id: string) => {
    deleteBoard(id);
    setBoards(listBoards());
  };

  const startRename = (board: BoardSummary) => {
    setEditingBoardId(board.id);
    setEditingName(board.name);
  };

  const commitRename = () => {
    if (!editingBoardId) return;
    renameBoard(editingBoardId, editingName);
    setBoards(listBoards());
    setEditingBoardId(null);
    setEditingName("");
  };

  return (
    <main className="min-h-screen overflow-auto bg-slate-950 text-slate-100">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-8">
        <header className="flex flex-wrap items-end justify-between gap-5 border-b border-slate-800 pb-6">
          <div>
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-400/10 text-cyan-200 shadow-glow">
              <Layers3 size={22} />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">Boards</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Open an existing infinite canvas or create a new workspace for a separate idea map.
            </p>
          </div>

          <form className="flex w-full max-w-md gap-2 sm:w-auto" onSubmit={handleCreate}>
            <input
              className="h-11 min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 outline-none transition focus:border-cyan-400"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Board name"
            />
            <button
              className="flex h-11 items-center gap-2 rounded-md bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
              type="submit"
            >
              <Plus size={17} />
              Create
            </button>
          </form>
        </header>

        {boards.length ? (
          <div className="grid gap-3 py-6 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => (
              <article
                className="group rounded-lg border border-slate-800 bg-slate-900/70 p-4 shadow-2xl shadow-black/20 transition hover:border-cyan-400/70 hover:bg-slate-900"
                key={board.id}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {editingBoardId === board.id ? (
                      <input
                        autoFocus
                        className="h-8 w-full rounded-md border border-cyan-400 bg-slate-950 px-2 text-base font-semibold text-white outline-none"
                        value={editingName}
                        onBlur={commitRename}
                        onChange={(event) => setEditingName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.currentTarget.blur();
                          }
                          if (event.key === "Escape") {
                            setEditingBoardId(null);
                            setEditingName("");
                          }
                        }}
                      />
                    ) : (
                      <h2 className="truncate text-base font-semibold text-white">{board.name}</h2>
                    )}
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                      <CalendarClock size={14} />
                      Updated {dateFormatter.format(board.updatedAt)}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {editingBoardId === board.id ? (
                      <button
                        className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-cyan-400/15 hover:text-cyan-200"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={commitRename}
                        title="Save board name"
                        type="button"
                      >
                        <Check size={16} />
                      </button>
                    ) : (
                      <button
                        className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-cyan-400/15 hover:text-cyan-200"
                        onClick={() => startRename(board)}
                        title="Rename board"
                        type="button"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                    <button
                      className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                      onClick={() => handleDelete(board.id)}
                      title="Delete board"
                      type="button"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <Link
                  className="mt-5 flex h-10 items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-950/70 text-sm font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-100"
                  href={`/boards/${board.id}`}
                >
                  Open Board
                  <ExternalLink size={15} />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid flex-1 place-items-center py-12">
            <div className="max-w-md rounded-lg border border-dashed border-slate-700 bg-slate-900/50 p-8 text-center">
              <Layers3 className="mx-auto text-slate-500" size={36} />
              <h2 className="mt-4 text-lg font-semibold text-white">No boards yet</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Create your first board and the canvas will remember cards, media URLs, connections, and view position.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
