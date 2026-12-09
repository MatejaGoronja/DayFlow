import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const timeFormats = ["12h", "24h"];
const weekStarts = ["mon", "sun"];
const currencies = ["$", "€", "£", "RSD"];
const reminds = ["none", "at", "10m", "1h", "1d"];
const themes = ["light", "dark", "system"];

function toJson(s: {
  timeFormat: string;
  weekStart: string;
  currency: string;
  notifications: boolean;
  defaultRemind: string;
  theme: string;
}) {
  return {
    timeFormat: s.timeFormat,
    weekStart: s.weekStart,
    currency: s.currency,
    notifications: s.notifications,
    defaultRemind: s.defaultRemind,
    theme: s.theme,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const settings = await prisma.userSettings.upsert({
    where: { userId: session.userId },
    update: {},
    create: { userId: session.userId },
  });
  return NextResponse.json({ settings: toJson(settings) });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body)
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const data: Record<string, unknown> = {};

  if (body.timeFormat !== undefined) {
    if (!timeFormats.includes(body.timeFormat))
      return NextResponse.json(
        { error: "Invalid time format." },
        { status: 400 },
      );
    data.timeFormat = body.timeFormat;
  }
  if (body.weekStart !== undefined) {
    if (!weekStarts.includes(body.weekStart))
      return NextResponse.json(
        { error: "Invalid week start." },
        { status: 400 },
      );
    data.weekStart = body.weekStart;
  }
  if (body.currency !== undefined) {
    if (!currencies.includes(body.currency))
      return NextResponse.json({ error: "Invalid currency." }, { status: 400 });
    data.currency = body.currency;
  }
  if (body.notifications !== undefined) {
    if (typeof body.notifications !== "boolean")
      return NextResponse.json({ error: "Invalid value." }, { status: 400 });
    data.notifications = body.notifications;
  }
  if (body.defaultRemind !== undefined) {
    if (!reminds.includes(body.defaultRemind))
      return NextResponse.json({ error: "Invalid reminder." }, { status: 400 });
    data.defaultRemind = body.defaultRemind;
  }
  if (body.theme !== undefined) {
    if (!themes.includes(body.theme))
      return NextResponse.json({ error: "Invalid theme." }, { status: 400 });
    data.theme = body.theme;
  }

  const settings = await prisma.userSettings.upsert({
    where: { userId: session.userId },
    update: data,
    create: { userId: session.userId, ...data },
  });
  return NextResponse.json({ settings: toJson(settings) });
}