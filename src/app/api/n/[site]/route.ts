import { NextResponse } from "next/server";
import { readFeed } from "@/lib/network-feed";

// This site only ever asks for itself, whatever the visitor's URL says.
const SITE = "stotra";

export async function GET(request: Request) {
  const data = await readFeed(SITE, new URL(request.url).search);
  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-cache" } });
}
