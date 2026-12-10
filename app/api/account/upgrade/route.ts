import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, setSessionCookie } from "@/lib/auth";

export async function POST() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        include: { role: true },
    });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

    if (user.role.name !== "user") {
        return NextResponse.json({ error: "You already have a paid or admin plan." }, { status: 400 });
    }

    const pro = await prisma.role.findUniqueOrThrow({ where: { name: "pro" } });
    await prisma.user.update({ where: { id: user.id }, data: { roleId: pro.id } });
    await setSessionCookie({ userId: user.id, role: "pro" });

    return NextResponse.json({
        user: { id: user.id, name: user.name, email: user.email, role: "pro" },
    });
}