import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { eventToJson, parseDue, parseEventInput } from "@/lib/serialize";

export async function GET() {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    
    const events = await prisma.calendarEvent.findMany({
        where: { userId: session.userId },
        orderBy: { date: "asc" },
    });
    return NextResponse.json({ events: events.map(eventToJson) });
}

export async function POST(request: Request) {
    const session = await getSession();
    if(!session) return NextResponse.json({ error: "Not authenticated."}, { status: 401 });

    const body = await request.json().catch(() => null);
    const date = parseDue(body?.date);
    if(!date) return NextResponse.json({ error: "Invalid date." }, { status: 400 });

    const parsed = parseEventInput(body);
    if(!parsed.data) return NextResponse.json({ error: parsed.error }, { status: 400 });
    
    if(session.role === "user" && parsed.data.repeatFreq !== "none") {
        return NextResponse.json(
            { error: "Repeating events are available on the Pro plan." },
            { status: 403 }
        );
    }

    const event = await prisma.calendarEvent.create({
        data: { ...parsed.data, date, userId: session.userId } as never,
    });
    return NextResponse.json({ event: eventToJson(event) }, { status: 201 });
}