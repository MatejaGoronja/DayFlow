import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { listToJson } from "@/lib/serialize";

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const lists = await prisma.shoppingList.findMany({
        where: { userId: session.userId },
        include: { entries: { orderBy: { id: "desc" } } },
        orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ lists: lists.map(listToJson) });
}

export async function POST(request: Request) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated."}, { status: 401 });

    const body = await request.json().catch(() => null);
    const name = String(body?.name ?? "").trim();

    if(!name || name.length > 100) return NextResponse.json({ error: "Please enter a list name." }, { status: 400});
    

    const list = await prisma.shoppingList.create({
        data: { name, userId: session.userId },
        include: { entries: true },
    });
    return NextResponse.json({ list: listToJson(list) }, { status: 201 });
}