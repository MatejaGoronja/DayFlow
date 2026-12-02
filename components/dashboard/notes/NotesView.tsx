"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Pin, PinOff, Plus, Search, Trash2 } from "lucide-react";
import {
  colorOrder,
  colors,
  formatUpdated,
  type Note,
} from "./notes";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const words = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

export default function NotesGrid() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const open = notes.find((n) => n.id === openId) ?? null;

  async function request(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  useEffect(() => {
    request("/api/notes", "GET")
      .then((res) => {
        if(res.ok) setNotes(res.data.notes);
        else setError(res.data.error ?? "Could not load notes.");
      })
      .catch(() => setError("Could not reach the server."))
      .finally(() => setLoaded(true));
  }, []);

  async function createNote() {
    try {
      const res = await request("/api/notes", "POST", { title: "", body: "", color: "white" });
      if (!res.ok) return setError(res.data.error ?? "Could not create the note.");
      setNotes((c) => [res.data.note, ...c]);
      setQuery("");
      setOpenId(res.data.note.id);
    } catch {
      setError("Could not reach the server.");
    }
  }

  function change(id: string, patch: Partial<Pick<Note, "title" | "body" | "color">>) {
    setNotes((c) => c.map((n) => (n.id === id ? { ...n, ...patch, updated: Date.now() } : n)));
     clearTimeout(timers.current[id]);
     timers.current[id] = setTimeout(async () => {
      try{
        const res = await request(`/api/notes/${id}`, "PATCH", patch);
        if(!res.ok) setError(res.data.error ?? "Could not save the note.");
      } catch {
        setError("Could not reach the server.");
      }
     }, 600);
  }

  async function togglePin(id: string) {
    const note = notes.find((n) => n.id === id);
    if(!note) return;
    try {
      const res = await request(`/api/notes/${id}`, "PATCH", { pinned: !note.pinned });
      if(!res.ok) return setError(res.data.error ?? "Could not pin the note.");
      setNotes((c) => c.map((n) => (n.id === id ? { ...n, pinned: res.data.note.pinned } : n)));
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function remove(id: string) {
    clearTimeout(timers.current[id]);
    try{
      const res = await request(`/api/notes/${id}`, "DELETE");
      if (!res.ok) return setError(res.data.error ?? "Could not delete the note.");
      setNotes((c) => c.filter((n) => n.id !== id));
      setOpenId(null);
    } catch {
      setError("Could not reach the server.");
    }
  }

  if(!loaded) {
    return <div className="mt-8 h-64 animate-pulse rounded-2xl bg-card/60" />;
  }

  if (open) {
    return (
      <div className="mt-8 flex min-h-[calc(100dvh-16rem)] flex-col lg:min-h-[calc(100vh-12rem)]">
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:bg-red-500/15 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setOpenId(null)}
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold text-muted transition-colors hover:border-primary hover:text-primary"
          >
            <ArrowLeft size={16} />
            All notes
          </button>

          <div className="flex items-center gap-3">
            <div role="group" aria-label="Color" className="flex gap-2">
              {colorOrder.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => change(open.id, { color: c })}
                  aria-label={colors[c].label}
                  aria-pressed={open.color === c}
                  className={`h-6 w-6 rounded-full ${colors[c].dot} ${
                    open.color === c ? "ring-2 ring-primary ring-offset-2" : ""
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => togglePin(open.id)}
              aria-label={open.pinned ? "Unpin note" : "Pin note"}
              aria-pressed={open.pinned}
              className="rounded-md p-2 text-muted transition-colors hover:bg-primary-hover/10 hover:text-primary"
            >
              {open.pinned ? (
                <Pin size={18} className="fill-current text-primary" />
              ) : (
                <PinOff size={18} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete note"
              className="rounded-md p-2 text-muted transition-colors hover:bg-red-50 hover:text-red-500"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>

        <article
            className={`mt-4 flex flex-1 flex-col rounded-2xl border p-6 sm:p-10 ${colors[open.color].card}`}
        >
          <input
            autoFocus={!open.title && !open.body}
            type="text"
            value={open.title}
            onChange={(e) => change(open.id, { title: e.target.value })}
            placeholder="Untitled"
            aria-label="Note title"
            className="w-full bg-transparent text-3xl font-extrabold tracking-tight outline-none placeholder:text-muted/40 sm:text-4xl"
          />
          <textarea
            value={open.body}
            onChange={(e) => change(open.id, { body: e.target.value })}
            placeholder="Start writing..."
            aria-label="Note text"
            className="mt-5 min-h-48 w-full flex-1 resize-none bg-transparent text-base leading-relaxed outline-none placeholder:text-muted/40"
          />
          <div className="mt-4 flex items-center justify-between text-xs text-muted">
            <span>
              {words(open.body)} word{words(open.body) === 1 ? "" : "s"}
            </span>
            <span>Edited {formatUpdated(open.updated)}</span>
          </div>
        </article>

        <ConfirmDialog open={confirmDelete} title="Delete this note?" description="This cannot be undone."
          onConfirm={() => {
            remove(open.id);
            setConfirmDelete(false);
          }}
          onCancel={() => setConfirmDelete(false)}
        />
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const visible = notes
    .filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated);

  return (
    <div className="mt-8 space-y-6">
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:bg-red-500/15 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${notes.length} notes...`}
            aria-label="Search notes"
            className="w-full rounded-lg border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          type="button"
          onClick={createNote}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={18} />
          New note
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center text-muted">
          {notes.length === 0 ? "No notes yet. Create your first one." : "No notes match your search."}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setOpenId(n.id)}
              className={`flex h-48 flex-col rounded-2xl border p-4 text-left transition-shadow hover:shadow-md ${colors[n.color].card}`}
            >
              <span className="flex w-full items-start justify-between gap-2">
                <span className="min-w-0 truncate font-bold">{n.title || "Untitled"}</span>
                {n.pinned && <Pin size={15} className="mt-0.5 shrink-0 fill-current text-primary" />}
              </span>

              <span className="mt-2 line-clamp-4 whitespace-pre-wrap break-words text-sm text-foreground/80">
                {n.body || <span className="text-muted/60">No text</span>}
              </span>

              <span className="mt-auto pt-3 text-xs text-muted">{formatUpdated(n.updated)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}