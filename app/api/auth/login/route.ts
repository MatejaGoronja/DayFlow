import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    const user = await prisma.user.findUnique({
        where: { email },
        include: { role: true },
    });

    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if(!user || !valid) {
        return NextResponse.json({ error: "Invalid email or password."}, { status: 401 });
    }

    await setSessionCookie({ userId: user.id, role: user.role.name });

    return NextResponse.json({
        user: { id: user.id, name: user.name, email: user.email, role: user.role.name },
    });
}