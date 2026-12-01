import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if(name.length < 2) {
        return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }
    if(!emailPattern.test(email)) {
        return NextResponse.json({ error: "Please enter a valid email address."}, { status: 400 });
    }
    if(password.length < 8) {
        return NextResponse.json({ error: "Password must be at least 8 characters."}, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if(existing) {
        return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const role = await prisma.role.findUniqueOrThrow({ where: { name: "user" } });
    const user = await prisma.user.create({
        data: {
            name,
            email,
            passwordHash: await bcrypt.hash(password, 10),
            roleId: role.id,
            settings: { create: {} },
        },
    });

    await setSessionCookie({ userId: user.id, role: "user" });

    return NextResponse.json(
        { user: { id: user.id, name: user.name, email: user.email, role: "user" } },
        { status: 201 }
    );
}