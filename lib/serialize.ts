import type { CalendarEvent, Task } from "@prisma/client";

export function taskToJson(task: Task) {
    return {
        id: task.id,
        title: task.title,
        priority: task.priority,
        status: task.status,
        remind: task.remind,
        due: task.due ? task.due.toISOString().slice(0, 10) : "",
    };
}

export function parseDue(value: unknown): Date | null | undefined {
    if (value === undefined) return undefined;
    if (value === "" || value === null) return null;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
    return new Date(`${value}T00:00:00.000Z`);
}

const dataKey = (d: Date) => d.toISOString().slice(0, 10);

export function eventToJson(e: CalendarEvent) {
    return {
        id: e.id,
        title: e.title,
        date: dataKey(e.date),
        start: e.start,
        end: e.end,
        category: e.category,
        remind: e.remind,
        repeat: {
            freq: e.repeatFreq,
            interval: e.repeatEvery,
            end: e.repeatEnd,
            count: e.repeatCount,
            until: e.repeatUntil ? dataKey(e.repeatUntil) : "",
        },
    };
}

const categories = ["work", "personal", "study"];
const freqs = ["none", "daily", "weekly", "monthly", "yearly"];
const ends = ["never", "count", "until"];
const reminds = ["none", "at", "10m", "1h", "1d"];
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseEventInput(body: any): { data?: Record<string, unknown>; error?: string } {
    const title = String(body?.title ?? "").trim();
    const start = String(body?.start ?? "");
    const end = String(body?.end ?? "");
    const category = String(body?.category ?? "");
    const remind = String(body?.remind ?? "none");
    const repeat = body?.repeat ?? {};
    const freq = String(repeat.freq ?? "none");
    const endType = String(repeat.end ?? "never");
    const interval = Math.floor(Number(repeat.interval ?? 1));
    const count = Math.floor(Number(repeat.count ?? 10));
    const until = parseDue(repeat.until ?? "");

    if(!title || title.length > 200) return { error: "Please enter a valid title." };
    if(!timePattern.test(start) || !timePattern.test(end)) return { error: "Invalid time." };
    if(end < start) return { error: "The event can't end before it starts." };
    if(!categories.includes(category)) return { error: "Invalid category." };
    if(!reminds.includes(remind)) return { error: "Invalid reminder." };
    if(!freqs.includes(freq) || !ends.includes(endType)) return { error: "Invalid repeat rule." };
    if(!(interval >= 1) || !(count >= 1) || until === undefined) return { error: "Invalid repeat rule." };

    return {
        data: {
            title,
            start,
            end,
            category,
            remind,
            repeatFreq: freq,
            repeatEvery: interval,
            repeatEnd: endType,
            repeatCount: count,
            repeatUntil: until,
        },
    };
}