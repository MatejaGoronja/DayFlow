import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { eventToJson, parseEventInput } from "@/lib/serialize";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.calendarEvent.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });

    const body = await request.json().catch(() => null);
    const parsed = parseEventInput(body);
    if(!parsed.data) return NextResponse.json({ error: parsed.error }, { status: 400 });

    if(session.role === "user" && parsed.data.repeatFreq !== "none") {
        return NextResponse.json(
            { error: "Repeating events are available on the Pro plan." },
            { status: 403 }
        );
    }

    const event = await prisma.calendarEvent.update({ where: { id }, data: parsed.data as never });
    return NextResponse.json({ event: eventToJson(event) });
}

export async function DELETE(_request: Request, { params }: Context) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.calendarEvent.findFirst({ where: { id, userId: session.userId } });
    if(!existing) return NextResponse.json({ error: "Event not found." }, { status: 404 });

    await prisma.calendarEvent.delete({ where: { id } });
    return NextResponse.json({ ok: true });
}