import type { Task } from "@prisma/client";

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