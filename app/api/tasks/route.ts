import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseDue, taskToJson } from "@/lib/serialize";

const priorities = ["low", "medium", "high"];
const statuses = ["todo", "progress", "done"];
const reminds = ["none", "at", "1d"];
const FREE_LIMIT = 50;

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated."}, {status: 401});

    const tasks = await prisma.task.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ tasks: tasks.map(taskToJson) });
}

export async function POST(request: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await request.json().catch(() => null);
    const title = String(body?.title ?? "").trim();
    const priority = String(body?.priority ?? "medium");
    const status = String(body?.status ?? "todo");
    const remind = String(body?.remind ?? "none");
    const due = parseDue(body?.due ?? "");

    if(!title) return NextResponse.json({ error: "Please enter a task title." }, { status: 400 });
    if(title.length > 200) return NextResponse.json({ error: "Title is too long."}, { status: 400 });
    if(!priorities.includes(priority) || !statuses.includes(status) || !reminds.includes(remind) || due === undefined) {
        return NextResponse.json({ error: "Invalid task data."}, { status: 400 });
    }

    if(session.role === "user") {
        const active = await prisma.task.count({
            where: { userId: session.userId, status: { not: "done" } },
        });
        if(active >= FREE_LIMIT) {
            return NextResponse.json(
                { error: `The free plan allows up to ${FREE_LIMIT} active tasks. Upgrade to Pro for more.`},
                { status: 403 }
            );
        }
    }

    const task = await prisma.task.create({
        data: { title, priority, status, remind, due, userId: session.userId },
    });

    return NextResponse.json({ task: taskToJson(task) }, { status: 201 });
}