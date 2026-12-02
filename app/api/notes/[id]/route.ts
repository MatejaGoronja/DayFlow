import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { noteToJson, parseNoteInput } from "@/lib/serialize";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.note.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    const body = await request.json().catch(() => null);
    const parsed = parseNoteInput(body);
    if(!parsed.data) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const note = await prisma.note.update({ where: { id }, data: parsed.data as never });
    return NextResponse.json({ note: noteToJson(note) });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.note.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    await prisma.note.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}