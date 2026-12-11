"use client";

import { useEffect, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  tasks: number;
  events: number;
  notes: number;
};

type Totals = { users: number; tasks: number; events: number; notes: number };

const roles = ["user", "pro", "admin"];

const roleBadge: Record<string, string> = {
  user: "bg-surface text-muted",
  pro: "bg-primary-soft text-primary",
  admin: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function AdminView() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<AdminUser | null>(null);

  useEffect(() => {
    api("/api/admin/users", "GET")
      .then((res) => {
        if (res.ok) {
          setUsers(res.data.users);
          setTotals(res.data.totals);
        } else {
          setError(res.data.error ?? "Could not load users.");
        }
      })
      .catch(() => setError("Could not reach the server."))
      .finally(() => setLoaded(true));
  }, []);

  async function changeRole(id: string, role: string) {
    const res = await api(`/api/admin/users/${id}`, "PATCH", { role });
    if (!res.ok)
      return setError(res.data.error ?? "Could not change the role.");
    setError("");
    setUsers((c) => c.map((u) => (u.id === id ? { ...u, role } : u)));
  }

  async function deleteUser(user: AdminUser) {
    setDeleting(null);
    const res = await api(`/api/admin/users/${user.id}`, "DELETE");
    if (!res.ok)
      return setError(res.data.error ?? "Could not delete the user.");
    setError("");
    setUsers((c) => c.filter((u) => u.id !== user.id));
    setTotals((t) =>
      t
        ? {
            users: t.users - 1,
            tasks: t.tasks - user.tasks,
            events: t.events - user.events,
            notes: t.notes - user.notes,
          }
        : t,
    );
  }

  if (!loaded) {
    return <div className="mt-8 h-64 animate-pulse rounded-2xl bg-card/60" />;
  }

  if (!totals) {
    return (
      <p
        role="alert"
        className="mt-8 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:bg-red-500/15 dark:text-red-400"
      >
        {error || "You do not have access to this page."}
      </p>
    );
  }

  const q = query.trim().toLowerCase();
  const visible = users.filter(
    (u) =>
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
  );

  const byRole = roles.map((r) => ({
    role: r,
    count: users.filter((u) => u.role === r).length,
  }));

  const stats = [
    { label: "Users", value: totals.users },
    { label: "Tasks", value: totals.tasks },
    { label: "Events", value: totals.events },
    { label: "Notes", value: totals.notes },
  ];

  return (
    <div className="mt-8 space-y-6">
      {error && (
        <p
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:bg-red-500/15 dark:text-red-400"
        >
          {error}
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss"
            className="shrink-0 px-1"
          >
            ×
          </button>
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-sm font-semibold text-muted">{s.label}</p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">
              {s.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 text-sm font-semibold">
        {byRole.map((r) => (
          <span
            key={r.role}
            className={`rounded-full px-3 py-1.5 capitalize ${roleBadge[r.role]}`}
          >
            {r.role}: {r.count}
          </span>
        ))}
      </div>

      <div className="relative">
        <Search
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${users.length} users by name or email...`}
          aria-label="Search users"
          className="w-full rounded-lg border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <ul className="space-y-3 md:hidden">
        {visible.map((u) => (
          <li
            key={u.id}
            className="rounded-2xl border border-border bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white"
              >
                {u.name
                  .split(" ")
                  .filter(Boolean)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold leading-tight">{u.name}</p>
                <p className="truncate text-xs text-muted">{u.email}</p>
              </div>

              <select
                value={u.role}
                onChange={(e) => changeRole(u.id, e.target.value)}
                aria-label={`Role of ${u.name}`}
                className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold capitalize outline-none focus:border-primary"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
              <div>
                <dt className="text-xs text-muted">Tasks</dt>
                <dd className="font-bold tabular-nums">{u.tasks}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Events</dt>
                <dd className="font-bold tabular-nums">{u.events}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Notes</dt>
                <dd className="font-bold tabular-nums">{u.notes}</dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
              <span className="text-xs text-muted">
                Joined {formatDate(u.createdAt)}
              </span>
              <button
                type="button"
                onClick={() => setDeleting(u)}
                aria-label={`Delete ${u.name}`}
                className="shrink-0 rounded-md p-1.5 text-muted transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/15"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </li>
        ))}

        {visible.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-muted">
            No users match your search.
          </li>
        )}
      </ul>

      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-3 font-semibold">User</th>
                <th className="px-3 py-3 font-semibold">Role</th>
                <th className="px-3 py-3 font-semibold">Joined</th>
                <th className="px-3 py-3 text-center font-semibold">Tasks</th>
                <th className="px-3 py-3 text-center font-semibold">Events</th>
                <th className="px-3 py-3 text-center font-semibold">Notes</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-3">
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-xs text-muted">{u.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value)}
                      aria-label={`Role of ${u.name}`}
                      className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold capitalize outline-none focus:border-primary"
                    >
                      {roles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-muted">
                    {formatDate(u.createdAt)}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {u.tasks}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {u.events}
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">
                    {u.notes}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleting(u)}
                      aria-label={`Delete ${u.name}`}
                      className="rounded-md p-1.5 text-muted transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/15"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}

              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted">
                    No users match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? "this user"}?`}
        description="Their account and all their tasks, events, notes and lists will be permanently removed."
        confirmLabel="Delete user"
        onConfirm={() => deleting && deleteUser(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
