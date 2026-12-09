import type { CalendarEvent, Note, Product, ShoppingEntry, ShoppingList, Task } from "@prisma/client";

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

const noteColors = ["white", "indigo", "teal", "amber", "rose"];

export function noteToJson(n: Note) {
    return {
        id: n.id,
        title: n.title,
        body: n.body,
        color: n.color,
        pinned: n.pinned,
        updated: n.updatedAt.getTime(),
    };
}

export function parseNoteInput(body: any): { data?: Record<string, unknown>; error?: string } {
    const data: Record<string, unknown> = {};

    if(body?.title !== undefined) {
        const title = String(body.title).trim();
        if (title.length > 200) return { error: "Title is too long." };
        data.title = title;
    }

    if(body?.body !== undefined) {
        const text = String(body.body);
        if (text.length > 20000) return { error: "Note is too long." };
        data.body = text;
    }

    if(body?.color !== undefined) {
        if(!noteColors.includes(body.color)) return { error: "Invalid color." };
        data.color = body.color;
    }

    if(body?.pinned !== undefined) {
        if(typeof body.pinned !== "boolean") return { error: "Invalid value." };
        data.pinned = body.pinned;
    }

    return { data };
}

const num = (v: { toString(): string } | null) => (v === null ? null : Number(v.toString()));

export function productToJson(p: Product) {
    return { id: p.id, name: p.name, price: num(p.price) };
}

export function entryToJson(e: ShoppingEntry) {
    return {
        id: e.id,
        productId: e.productId,
        name: e.name,
        price: num(e.price),
        quantity: e.quantity,
        checked: e.checked,
    };
}

export function listToJson(l: ShoppingList & { entries: ShoppingEntry[] }) {
    return { id: l.id, name: l.name, entries: l.entries.map(entryToJson) };
}

export function parsePrice(value: unknown): number | null | undefined {
    if(value === null || value === "" || value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n < 100000000 ? n : undefined;
}