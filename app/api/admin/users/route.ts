import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
    const auth = await requireAdmin();
    if (auth.error) return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });

    const me = await prisma.user.findUnique({ where: { id: auth.session.userId }, include: { role: true } });
    if (me?.role.name !== "admin") return NextResponse.json({ error: "Forbidden." }, { status: 403 });

    const [users, tasks, events, notes] = await Promise.all([
        prisma.user.findMany({
            include: { role: true, _count: { select: { tasks: true, events: true, notes: true } } },
            orderBy: { createdAt: "asc" },
        }),
        prisma.task.count(),
        prisma.calendarEvent.count(),
        prisma.note.count(),
    ]);

    return NextResponse.json({
        users: users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role.name,
            createdAt: u.createdAt.toISOString(),
            tasks: u._count.tasks,
            events: u._count.events,
            notes: u._count.notes,
        })),
        totals: { users: users.length, tasks, events, notes },
    });
}