import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(request: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const body = await request.json().catch(() => null);
    const current = String(body?.current ?? "");
    const next = String(body?.next ?? "");

    if (!current) return NextResponse.json({ error: "Enter your current password." }, { status: 400 });
    if (next.length < 8) {
        return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if(!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const valid = await bcrypt.compare(current, user.passwordHash);
    if(!valid) return NextResponse.json({ error: "Current password is incorrect. " }, { status: 400 });

    await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await bcrypt.hash(next, 10) },
    });
    return NextResponse.json({ ok: true });
}