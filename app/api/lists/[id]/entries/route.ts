import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { entryToJson, parsePrice } from "@/lib/serialize";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const list = await prisma.shoppingList.findFirst({ where: { id, userId: session.userId } });
    if(!list) return NextResponse.json({ error: "List not found." }, { status: 404 });

    const body = await request.json().catch(() => null);

    if(body?.productId) {
        const product = await prisma.product.findFirst({
            where: { id: String(body.productId), userId: session.userId },
        });
        if(!product) return NextResponse.json({ error: "Item not found" }, { status : 404});

        const existing = await prisma.shoppingEntry.findFirst({
            where: { listId: id, productId: product.id },
        });
        if(existing) {
            const updated = await prisma.shoppingEntry.update({
                where: { id: existing.id },
                data: { quantity: existing.quantity + 1, checked: false },
            });
            return NextResponse.json({ entry: entryToJson(updated) });
        }

        const entry = await prisma.shoppingEntry.create({
            data: { name: product.name, price: product.price, listId: id, productId: product.id },
        });
        return NextResponse.json({ entry: entryToJson(entry) }, { status: 201 });
    }

    const name = String(body?.name ?? "").trim();
    const price = parsePrice(body?.price);
    if(!name || name.length > 100) return NextResponse.json({ error: "Please enter a valid item name" }, { status: 400 });
    if(price === undefined) return NextResponse.json({ error: "Enter a valid price." }, { status: 400 });

    const entry = await prisma.shoppingEntry.create({ data: { name, price, listId: id } });
    return NextResponse.json({ entry: entryToJson(entry) }, { status: 201 });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const list = await prisma.shoppingList.findFirst({ where: { id, userId: session.userId } });
    if(!list) return NextResponse.json({ error: "List not found" }, { status: 404 });

    await prisma.shoppingEntry.deleteMany({ where: { listId: id, checked: true } });
    return NextResponse.json({ ok: true });
}