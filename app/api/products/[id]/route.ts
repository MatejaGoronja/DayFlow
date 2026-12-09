import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parsePrice, productToJson } from "@/lib/serialize";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.product.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Item not found." }, { status: 404 });

    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim();
    const price = parsePrice(body?.price);

    if(!name || name.length > 100) return NextResponse.json({ error: "Please enter a valid item name." }, { status: 400});
    if(price === undefined) return NextResponse.json({ error: "Enter a valid price." }, { status: 400});
    

    const product = await prisma.product.update({ where: { id }, data: { name, price} });
    return NextResponse.json({ product: productToJson(product) });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.product.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Item not found." }, { status: 404 });

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}