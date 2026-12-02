import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseDue, taskToJson } from "@/lib/serialize";

const priorities = ["low", "medium", "high"];
const statuses = ["todo", "progress", "done"];
const reminds = ["none", "at", "1d"];

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.task.findFirst({ where: { id, userId: session.userId } });
    if (!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });

    const body = await request.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

    const data: Record<string, unknown> = {};

    if (body.title !== undefined) {
        const title = String(body.title).trim();
        if(!title || title.length > 200) {
            return NextResponse.json({ error: "Please enter a valid task title." }, { status: 400 });
        }
        data.title = title;
    }
    if (body.priority !== undefined) {
        if(!priorities.includes(body.priority)) return NextResponse.json({ error: "Invalid priority." }, { status: 400 });
        data.priority = body.priority;
    }
    if (body.remind !== undefined) {
        if(!reminds.includes(body.priority)) return NextResponse.json({ error: "Invalid reminder." }, { status: 400 });
        data.remind = body.remind;
    }
    if (body.due !== undefined) {
        const due = parseDue(body.due);
        if(due === undefined) return NextResponse.json({ error: "Invalid due date." }, { status: 400 });
        data.due = due;
    }
    if (body.status !== undefined) {
        if(!statuses.includes(body.status)) return NextResponse.json({ error: "Invalid status." }, { status: 400 });
        data.status = body.status;
        data.completedAt = body.status === "done" ? new Date() : null;
    }

    const task = await prisma.task.update({ where: { id }, data });
    return NextResponse.json({ task: taskToJson(task) });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.task.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });

    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}