import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

type Context = { params: Promise<{ id: string}> };

const roles = ["user", "pro", "admin"];

async function guard() {
    const auth = await requireAdmin();
    if (auth.error) return { response: NextResponse.json({ error: auth.error.message }, { status: auth.error.status }) };
    const me = await prisma.user.findUnique({ where: { id: auth.session.userId }, include: { role: true } });
    if (me?.role.name !== "admin") return { response: NextResponse.json({ error: "Forbidden." }, { status: 403 }) };
    return { session: auth.session };
}

export async function PATCH(request: Request, { params }: Context) {
    const g = await guard();
    if (g.response) return g.response;

    const { id } = await params;
    if (id === g.session.userId){
        return NextResponse.json({ error: "You can't change your own role." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const roleName = String(body?.role ?? "");
    if (!roles.includes(roleName)) return NextResponse.json({ error: "Invalid role." }, { status: 400 });

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const role = await prisma.role.findUniqueOrThrow({ where: { name: roleName } });
    await prisma.user.update({ where: { id }, data: { roleId: role.id } });
    return NextResponse.json({ ok: true, role: roleName });
}

export async function DELETE(_request: Request, { params }: Context) {
    const g = await guard();
    if (g.response) return g.response;

    const { id } = await params;
    if (id === g.session.userId){
        return NextResponse.json({ error: "You can't delete your own account here." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}