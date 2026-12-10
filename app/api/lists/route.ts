import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { listToJson } from "@/lib/serialize";

const FREE_LIMIT = 3;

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
    
    if(session.role === "user") {
        const count = await prisma.shoppingList.count({ where: { userId: session.userId } });
        if (count >= FREE_LIMIT) {
            return NextResponse.json(
                { error: `The free plan allows up to ${FREE_LIMIT} lists. Upgrade to Pro for more.`},
                { status: 403 }
            );
        }
    }

    const list = await prisma.shoppingList.create({
        data: { name, userId: session.userId },
        include: { entries: true },
    });
    return NextResponse.json({ list: listToJson(list) }, { status: 201 });
}