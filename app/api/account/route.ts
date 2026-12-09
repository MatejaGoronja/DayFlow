import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, getSession } from "@/lib/auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function PATCH(request: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();

    if(name.length < 2 || name.length > 100) {
        return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }
    if (!emailPattern.test(email)) {
        return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const taken = await prisma.user.findFirst({
        where: { email, NOT: { id: session.userId } },
    });
    if (taken) {
        return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await prisma.user.update({
        where: { id: session.userId },
        data: { name, email },
        include: { role: true },
    });
    return NextResponse.json({
        user: { id: user.id, name: user.name, email: user.email, role: user.role.name },
    });
}

export async function DELETE() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    await prisma.user.delete({ where: { id: session.userId } });
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
}