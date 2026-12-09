import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { listToJson } from "@/lib/serialize";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.shoppingList.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "List not found." }, { status: 404 });

    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim();

    if(!name || name.length > 100) return NextResponse.json({ error: "Please enter a list name." }, { status: 400});    

    const list = await prisma.shoppingList.update({ where: { id }, data: { name }, include: { entries: { orderBy: { id: "desc" } } } });
    return NextResponse.json({ list: listToJson(list) });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.shoppingList.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "List not found." }, { status: 404 });

    await prisma.shoppingList.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}