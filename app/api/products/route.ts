import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parsePrice, productToJson } from "@/lib/serialize";

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const products = await prisma.product.findMany({
        where: { userId: session.userId },
        orderBy: { name: "asc" },
    });
    return NextResponse.json({ products: products.map(productToJson) });
}

export async function POST(request: Request) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated."}, { status: 401 });

    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim();
    const price = parsePrice(body?.price);

    if(!name || name.length > 100) return NextResponse.json({ error: "Please enter a valid item name." }, { status: 400});
    if(price === undefined) return NextResponse.json({ error: "Enter a valid price." }, { status: 400});

    const product = await prisma.product.create({
        data: { name, price, userId: session.userId },
    });
    return NextResponse.json({ product: productToJson(product) }, { status: 201 });
}