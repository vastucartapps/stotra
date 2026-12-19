import { NextResponse } from "next/server";
import { sendEvents } from "@/lib/network-feed";

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 8000) return NextResponse.json({ success: false }, { status: 413 });
  const ok = await sendEvents(body);
  return NextResponse.json({ success: ok }, { status: ok ? 200 : 202 });
}
