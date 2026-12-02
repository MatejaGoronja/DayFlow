"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  computeReminders,
  dateOf,
  type CalEvent,
  type EventInput,
  type ReminderItem,
  type Status,
  type Task,
  type TaskInput,
} from "./dashboard";
import { useSettings } from "../settings/settingsStore";
import { useRouter } from "next/navigation";

let cachedNow = 0;

function subscribe(callback: () => void) {
  cachedNow = Date.now();
  const id = setInterval(() => {
    cachedNow = Date.now();
    callback();
  }, 10_000);
  return () => clearInterval(id);
}
function getNow() {
  if (!cachedNow) cachedNow = Date.now();
  return cachedNow;
}
function getServerNow() {
  return 0;
}

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type" : "application/json"},
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

type DashboardContextValue = {
  ready: boolean; 
  today: string;
  events: CalEvent[];
  tasks: Task[];

  addEvent: (date: string, input: EventInput) => Promise<void>;
  updateEvent: (id: string, input: EventInput) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;

  addTask: (status: Status, input: TaskInput) => Promise<void>;
  updateTask: (id: string, input: TaskInput) => Promise<void>;
  moveTask: (id: string, status: Status) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  reminders: ReminderItem[]; 
  fresh: ReminderItem[]; 
  snooze: (key: string, minutes: number) => void;
  dismiss: (key: string) => void;

  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used inside DashboardProvider");
  }
  return context;
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const now = useSyncExternalStore(subscribe, getNow, getServerNow);
  const { timeFormat, notifications } = useSettings();
  const router = useRouter();
  
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [error, setError] = useState("");

  const [dismissed, setDismissed] = useState<string[]>([]);
  const [snoozed, setSnoozed] = useState<Record<string, number>>({});
  const [seen, setSeen] = useState<string[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [notified, setNotified] = useState<string[]>([]);

  const ready = now !== 0 && tasksLoaded && eventsLoaded;
  const today = now !== 0 ? dateOf(new Date(now)): "";

  useEffect(() => {
    api("/api/tasks", "GET")
      .then((res) => {
        if(res.ok) setTasks(res.data.tasks);
        else setError(res.data.error ?? "Could not load tasks.");
      })
      .catch(() => setError("Could not reach the server."))
      .finally(() => setTasksLoaded(true));
  }, []);

  useEffect(() => {
    api("/api/events", "GET")
      .then((res) => {
        if (res.ok) setEvents(res.data.events);
        else setError(res.data.error ?? "Could not load events.");
      })
      .catch(() => setError("Could not reach the server."))
      .finally(() => setEventsLoaded(true));
  }, []);

  const reminders = ready
    ? computeReminders({ events, tasks, now, today, dismissed, snoozed, timeFormat })
    : [];
  const fresh = reminders.filter((r) => !seen.includes(r.key));

  useEffect(() => {
    if(!notifications) return;
    if(typeof Notification === "undefined") return;
    if(Notification.permission !== "granted") return;

    const pending = reminders.filter((r) => !notified.includes(r.key));
    if(pending.length === 0) return;

    pending.forEach((r) => {
      const n = new Notification(r.title, {
        body: `${r.source === "event" ? "Calendar" : "To-do"} · ${r.detail}`,
      });
      n.onclick = () => {
        window.focus();
        router.push(r.href);
        n.close();
      };
    });

    setNotified((current) => [...current, ...pending.map((r) => r.key)]);
  }, [reminders, notifications, notified, router]);

  async function addEvent(date: string, input: EventInput) {
    try {
      const res = await api("/api/events", "POST", { date, ...input });
      if(!res.ok) return setError(res.data.error ?? "Could not add the event.");
      setEvents((c) => [...c, res.data.event]);
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function updateEvent(id: string, input: EventInput) {
    try {
      const res = await api(`/api/events/${id}`, "PATCH", input);
      if(!res.ok) return setError(res.data.error ?? "Could not update the event.");
      setEvents((c) => c.map((e) => (e.id === id ? res.data.event : e)));
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function deleteEvent(id: string) {
    try {
      const res = await api(`/api/events/${id}`, "DELETE");
      if(!res.ok) return setError(res.data.error ?? "Could not delete the event.");
      setEvents((c) => c.filter((e) => e.id !== id));
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function addTask(status: Status, input: TaskInput) {
    try{
      const res = await api("/api/tasks", "POST", { status, ...input });
      if(!res.ok) return setError(res.data.error ?? "Could not add the task.");
      setTasks((c) => [...c, res.data.task]);
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function updateTask(id: string, input: TaskInput) {
    try{
      const res = await api(`/api/tasks/${id}`, "PATCH", input);
      if(!res.ok) return setError(res.data.error ?? "Could not update the task.");
      setTasks((c) => c.map((t) => (t.id === id ? res.data.task : t)));
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function moveTask(id: string, status: Status) {
    try{
      const res = await api(`/api/tasks/${id}`, "PATCH", { status });
      if(!res.ok) return setError(res.data.error ?? "Could not move the task.");
      setTasks((c) => c.map((t) => (t.id === id ? res.data.task : t)));
    } catch {
      setError("Could not reach the server.");
    }
  }

  async function deleteTask(id: string) {
    try{
      const res = await api(`/api/tasks/${id}`, "DELETE");
      if(!res.ok) return setError(res.data.error ?? "Could not delete the task.");
      setTasks((c) => c.filter((t) => t.id !== id));
    } catch {
      setError("Could not reach the server.");
    }
  }

  function snooze(key: string, minutes: number) {
    setSnoozed((c) => ({ ...c, [key]: now + minutes * 60_000 }));
  }
  function dismiss(key: string) {
    setDismissed((c) => [...c, key]);
  }
  function openPanel() {
    setPanelOpen(true);
    setSeen((c) => [...c, ...reminders.map((r) => r.key)]);
  }
  function closePanel() {
    setPanelOpen(false);
  }

  return (
    <DashboardContext.Provider
      value={{
        ready,
        today,
        events,
        tasks,
        addEvent,
        updateEvent,
        deleteEvent,
        addTask,
        updateTask,
        moveTask,
        deleteTask,
        reminders,
        fresh,
        snooze,
        dismiss,
        panelOpen,
        openPanel,
        closePanel,
      }}
    >
      {children}

      {error && (
        <div role="alert" className="fixed inset-x-6 top-4 z-[70] mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white shadow-xl">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss" className="shrink-0 rounded-md px-2 hover:bg-white/20">
            ×
          </button>
        </div>
      )}
    </DashboardContext.Provider>
  );
}