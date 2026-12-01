"use client";

import { useState } from "react";
import { useAccount, useSettings } from "@/components/dashboard/settings/settingsStore";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  ListChecks,
  Plus,
} from "lucide-react";
import { useDashboard } from "../store/DashboardProvider";
import Pomodoro from "./Pomodoro";
import {
  addDays,
  atTime,
  dayNumber,
  formatLong,
  formatTime,
  occursOn,
  parseKey,
  type CalEvent,
  type Category,
  type Priority,
} from "../store/dashboard";
import RemindersBell from "../reminders/RemindersBell";
import Card from "@/components/ui/Card";

const HOUR_H = 80;
const LIMIT = 5;

const gradient = "bg-linear-to-br from-primary via-[#6e6ee0] to-[#8c8cf0]";

const eventStyle: Record<Category, string> = {
  work: "border-l-primary bg-primary-soft text-primary",
  personal: "border-l-accent bg-accent/10 text-accent dark:bg-accent/20",
  study: "border-l-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

const priorityBadge: Record<Priority, string> = {
  high: "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400",
  medium: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  low: "bg-accent/10 text-accent dark:bg-accent/20",
};

const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

const toMin = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function until(ms: number) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const r = minutes % 60;
  return r ? `${h}h ${r}min` : `${h}h`;
}

function dayLabel(date: string, today: string) {
  const diff = dayNumber(date) - dayNumber(today);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  const sameYear = parseKey(date).y === parseKey(today).y;
  return formatLong(
    date,
    sameYear
      ? { weekday: "short", month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" },
  );
}

function layoutEvents(events: CalEvent[]) {
  const laneEnds: number[] = [];
  const placed = events.map((ev) => {
    const s = toMin(ev.start);
    const e = Math.max(toMin(ev.end), s + 30);
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(e);
    } else {
      laneEnds[lane] = e;
    }
    return { ev, s, e, lane };
  });
  return { placed, lanes: Math.max(1, laneEnds.length) };
}

function Panel({
  title,
  href,
  className = "",
  children,
}: {
  title: string;
  href?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      title={title}
      className={className}
      action={
        href && (
          <Link
            href={href}
            className="flex items-center gap-1 text-sm font-semibold text-muted transition-colors hover:text-primary"
          >
            Open
            <ArrowRight size={15} />
          </Link>
        )
      }
    >
      {children}
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
      {children}
    </p>
  );
}

function ShowAll({ href, count }: { href: string; count: number }) {
  return (
    <Link
      href={href}
      className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
    >
      Show all ({count})
      <ArrowRight size={14} />
    </Link>
  );
}

function QuickAdd({ today }: { today: string }) {
  const { addTask } = useDashboard();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    addTask("todo", { title: trimmed, priority, due: today, remind: "none" });
    setTitle("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap gap-2 sm:flex-nowrap"
    >
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a task for today..."
        aria-label="Task title"
        className="min-w-0 flex-1 basis-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/20 sm:basis-0"
      />
      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value as Priority)}
        aria-label="Priority"
        className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary sm:flex-none"
      >
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>
      <button
        type="submit"
        aria-label="Add task"
        className="rounded-lg bg-primary px-3.5 text-white transition-colors hover:bg-primary-hover"
      >
        <Plus size={18} />
      </button>
    </form>
  );
}

export default function TodayView() {
  const { ready, today, events, tasks, moveTask } = useDashboard();

  const { timeFormat } = useSettings();
  const name = useAccount()?.name ?? "";
  const firstName = name.trim().split(" ")[0];

  if (!ready) {
    return <div className="h-96 animate-pulse rounded-2xl bg-card/60" />;
  }

  const now = new Date();
  const nowMs = now.getTime();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const todayEvents = events
    .filter((e) => occursOn(e, today))
    .sort((a, b) => a.start.localeCompare(b.start));

  const current = todayEvents.find(
    (e) => nowMs >= atTime(today, e.start) && nowMs < atTime(today, e.end),
  );
  const next = todayEvents.find((e) => atTime(today, e.start) > nowMs);

  const { placed, lanes } = layoutEvents(todayEvents);
  const startHour = Math.max(
    0,
    Math.min(8, ...placed.map((p) => Math.floor(p.s / 60))),
  );
  const endHour = Math.min(
    24,
    Math.max(20, ...placed.map((p) => Math.ceil(p.e / 60))),
  );
  const hours = Array.from(
    { length: endHour - startHour + 1 },
    (_, i) => startHour + i,
  );
  const timelineHeight = (endHour - startHour) * HOUR_H;
  const hourCount = endHour - startHour;
  const pct = (minutes: number) =>
    ((minutes - startHour * 60) / (hourCount * 60)) * 100;
  const showNow = nowMin >= startHour * 60 && nowMin <= endHour * 60;

  const openTasks = tasks.filter((t) => t.status !== "done");
  const overdue = openTasks.filter((t) => t.due && t.due < today);
  const dueToday = openTasks.filter((t) => t.due === today);
  const focus = [...overdue, ...dueToday].sort(
    (a, b) =>
      priorityRank[a.priority] - priorityRank[b.priority] ||
      a.due.localeCompare(b.due),
  );

  const doneToday = tasks.filter(
    (t) => t.status === "done" && t.due === today,
  ).length;
  const planned = dueToday.length + doneToday;
  const percent = planned === 0 ? 0 : Math.round((doneToday / planned) * 100);

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i);
    const count =
      events.filter((e) => occursOn(e, date)).length +
      openTasks.filter((t) => t.due === date).length;
    const { y, m, d } = parseKey(date);
    return {
      date,
      count,
      weekday: new Date(y, m, d).toLocaleDateString("en-US", {
        weekday: "short",
      }),
      day: d,
    };
  });

  type Upcoming = {
    key: string;
    date: string;
    time: string;
    title: string;
    kind: "event" | "task";
  };

  const upcoming: Upcoming[] = [];
  for (let i = 1; i <= 7; i++) {
    const date = addDays(today, i);
    const dayItems: Upcoming[] = [];
    for (const ev of events) {
      if (occursOn(ev, date)) {
        dayItems.push({
          key: `e:${ev.id}:${date}`,
          date,
          time: ev.start,
          title: ev.title,
          kind: "event",
        });
      }
    }
    for (const t of openTasks) {
      if (t.due === date) {
        dayItems.push({
          key: `t:${t.id}`,
          date,
          time: "23:59",
          title: t.title,
          kind: "task",
        });
      }
    }
    dayItems.sort((a, b) => a.time.localeCompare(b.time));
    upcoming.push(...dayItems);
  }

  return (
    <div className="space-y-6">
      <section
        className={`relative z-20 rounded-3xl ${gradient} p-6 text-white shadow-lg sm:p-8`}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/10" />
        </div>

        <div className="relative">
          <div className="absolute right-0 top-0 hidden lg:block">
            <RemindersBell />
          </div>
          <p className="pr-14 text-sm font-semibold text-white/80">
            {formatLong(today, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {greeting(now.getHours())}
            {firstName ? `, ${firstName}` : ""}
          </h1>

          <div className="mt-6 rounded-2xl bg-white/15 p-4 backdrop-blur-sm sm:max-w-md">
            {current ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Happening now
                </p>
                <p className="mt-1 truncate text-xl font-bold">
                  {current.title}
                </p>
                <p className="mt-1 text-sm text-white/80">
                  Ends in {until(atTime(today, current.end) - nowMs)} ·{" "}
                  {formatTime(current.start, timeFormat)} - {formatTime(current.end, timeFormat)}
                </p>
              </>
            ) : next ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Next up
                </p>
                <p className="mt-1 truncate text-xl font-bold">{next.title}</p>
                <p className="mt-1 text-sm text-white/80">
                  In {until(atTime(today, next.start) - nowMs)} ·{" "}
                  {formatTime(next.start, timeFormat)}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Next up
                </p>
                <p className="mt-1 text-xl font-bold">No more events today</p>
                <p className="mt-1 text-sm text-white/80">
                  Enjoy the free time.
                </p>
              </>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
            <span className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5">
              <CalendarDays size={15} />
              {todayEvents.length} event{todayEvents.length === 1 ? "" : "s"}
            </span>
            <span className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5">
              <ListChecks size={15} />
              {dueToday.length} due today
            </span>
            {overdue.length > 0 && (
              <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-red-500">
                <AlertCircle size={15} />
                {overdue.length} overdue
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-7 gap-2">
        {week.map((d, i) => (
          <Link
            key={d.date}
            href="/dashboard/calendar"
            aria-label={`${d.weekday} ${d.day}, ${d.count} items`}
            className={`flex flex-col items-center rounded-2xl border px-1 py-3 text-center transition-colors ${
              i === 0
                ? "border-primary bg-primary text-white"
                : "border-border bg-card hover:bg-primary-hover/10"
            }`}
          >
            <span
              className={`text-[11px] font-semibold uppercase ${i === 0 ? "text-white/80" : "text-muted"}`}
            >
              {d.weekday}
            </span>
            <span className="mt-1 text-lg font-extrabold leading-none">
              {d.day}
            </span>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr] xl:items-stretch">
        <Panel
          title="Your day"
          href="/dashboard/calendar"
          className="flex flex-col"
        >
          {todayEvents.length === 0 ? (
            <div className="mt-4">
              <Empty>No events today.</Empty>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col">
              <div
                className="relative flex-1"
                style={{ minHeight: timelineHeight + 8 }}
              >
                {hours.map((h) => (
                  <div
                    key={h}
                    className="absolute inset-x-0 flex items-start"
                    style={{ top: `${pct(h * 60)}%` }}
                  >
                    <span className="w-16 -translate-y-2 text-xs text-muted">
                      {h === 24
                        ? ""
                        : formatTime(`${String(h).padStart(2, "0")}:00`, timeFormat)}
                    </span>
                    <span className="flex-1 border-t border-border" />
                  </div>
                ))}

                <div className="absolute inset-y-0 left-16 right-0">
                  {placed.map(({ ev, s, e, lane }) => {
                    const compact = ((e - s) / 60) * HOUR_H < 56;
                    const past = nowMs >= atTime(today, ev.end);

                    return (
                      <div
                        key={ev.id}
                        className={`absolute overflow-hidden rounded-lg border-l-4 px-2.5 text-xs ${
                          eventStyle[ev.category]
                        } ${past ? "opacity-50" : ""} ${compact ? "flex items-center gap-2" : "py-1.5"}`}
                        style={{
                          top: `calc(${pct(s)}% + 1px)`,
                          height: `max(calc(${pct(e) - pct(s)}% - 2px), 38px)`,
                          left: `calc(${(lane / lanes) * 100}% + 2px)`,
                          width: `calc(${100 / lanes}% - 4px)`,
                        }}
                      >
                        {compact ? (
                          <>
                            <p className="min-w-0 flex-1 truncate font-bold">
                              {ev.title}
                            </p>
                            <p className="shrink-0 opacity-80">
                              {formatTime(ev.start, timeFormat)}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="truncate font-bold">{ev.title}</p>
                            <p className="truncate opacity-80">
                              {formatTime(ev.start, timeFormat)} - {formatTime(ev.end, timeFormat)}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })}

                  {showNow && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                      style={{ top: `${pct(nowMin)}%` }}
                    >
                      <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-red-500" />
                      <span className="h-px flex-1 bg-red-500" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Today's tasks" href="/dashboard/todo">
            <div className="mt-4">
              <QuickAdd today={today} />
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">
                  {doneToday} of {planned} done
                </span>
                <span className="text-muted">{percent}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary-soft">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="mt-4">
              {focus.length === 0 ? (
                <Empty>
                  You&apos;re all clear. No tasks need attention today.
                </Empty>
              ) : (
                <>
                  <ul className="space-y-2">
                    {focus.slice(0, LIMIT).map((task) => {
                      const late = task.due < today;
                      return (
                        <li
                          key={task.id}
                          className="flex items-center gap-3 rounded-xl border border-border p-3"
                        >
                          <button
                            type="button"
                            onClick={() => moveTask(task.id, "done")}
                            aria-label={`Mark ${task.title} as done`}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-border text-transparent transition-colors hover:border-primary hover:bg-primary hover:text-white"
                          >
                            <Check size={14} />
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                              {task.title}
                            </p>
                            <p
                              className={`text-xs ${late ? "font-semibold text-red-500" : "text-muted"}`}
                            >
                              {late ? "Overdue" : "Due today"}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${priorityBadge[task.priority]}`}
                          >
                            {task.priority}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {focus.length > LIMIT && (
                    <ShowAll href="/dashboard/todo" count={focus.length} />
                  )}
                </>
              )}
            </div>
          </Panel>

          <Panel title="Coming up">
            <div className="mt-4">
              {upcoming.length === 0 ? (
                <Empty>Nothing planned for the next 7 days.</Empty>
              ) : (
                <>
                  <ul className="divide-y divide-border">
                    {upcoming.slice(0, LIMIT).map((u) => (
                      <li
                        key={u.key}
                        className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            u.kind === "event" ? "bg-primary-soft text-primary" : "bg-accent/10 text-accent dark:bg-accent/20"
                          }`}
                        >
                          {u.kind === "event" ? (
                            <CalendarDays size={17} />
                          ) : (
                            <ListChecks size={17} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {u.title}
                          </p>
                          <p className="text-xs text-muted">
                            {dayLabel(u.date, today)}
                            {u.kind === "event"
                              ? ` · ${formatTime(u.time, timeFormat)}`
                              : " · task due"}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {upcoming.length > LIMIT && (
                    <ShowAll
                      href="/dashboard/calendar"
                      count={upcoming.length}
                    />
                  )}
                </>
              )}
            </div>
          </Panel>

          <Panel title="Focus">
            <div className="mt-4">
              <Pomodoro />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
