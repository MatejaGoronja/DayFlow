import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { noteToJson, parseNoteInput } from "@/lib/serialize";

const FREE_LIMIT = 20;

export async function GET() {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    
    const notes = await prisma.note.findMany({
        where: { userId: session.userId },
        orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ notes: notes.map(noteToJson) });
}

export async function POST(request: Request) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated."}, { status: 401 });

    const body = await request.json().catch(() => null);
    const parsed = parseNoteInput(body);
    if(!parsed.data) return NextResponse.json({ error: parsed.error }, { status: 400 });

    if (session.role === "user") {
        const count = await prisma.note.count({ where: { userId: session.userId } });
        if(count >= FREE_LIMIT) {
            return NextResponse.json(
                { error: `The free plan allows up to ${FREE_LIMIT} notes. Upgrade to Pro for more.`},
                { status: 403 }
            );
        }
    }

    const note = await prisma.note.create({
        data: { title: "", body: "", ...parsed.data, userId: session.userId } as never,
    });
    return NextResponse.json({ note: noteToJson(note) }, { status: 201 });
}