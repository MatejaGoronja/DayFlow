import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { entryToJson } from "@/lib/serialize";

type Context = { params: Promise<{ id: string }> };

async function findOwned(id: string, userId: string) {
    return prisma.shoppingEntry.findFirst({ where: { id, list: { userId } } });
}

export async function PATCH(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    if(!(await findOwned(id, session.userId))) {
        return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const data: { quantity?: number, checked?: boolean } = {};

    if(body?.quantity !== undefined) {
        const q = Math.floor(Number(body.quantity));
        if(!(q >= 1 && q <= 9999)) return NextResponse.json({ error: "Invalid quantity."}, { status: 400 });
        data.quantity = q;
    }

    if(body?.checked !== undefined) {
        if(typeof body.checked !== "boolean") return NextResponse.json({ error: "Invalid value." }, { status: 400 });
        data.checked = body.checked;
    }

    const entry = await prisma.shoppingEntry.update({ where: { id }, data });
    return NextResponse.json({ entry: entryToJson(entry) });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    if(!(await findOwned(id, session.userId))) {
        return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    await prisma.shoppingEntry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}