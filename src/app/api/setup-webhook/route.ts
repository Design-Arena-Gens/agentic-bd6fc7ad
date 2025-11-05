import { NextRequest, NextResponse } from "next/server";
import { setWebhookPublicUrl } from "@/lib/telegram";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const host = process.env.PUBLIC_BASE_URL || process.env.VERCEL_URL || "agentic-bd6fc7ad.vercel.app";
  const base = host.startsWith("http") ? host : `https://${host}`;
  const url = `${base}/api/telegram`;
  const res = await setWebhookPublicUrl(url);
  return NextResponse.json({ webhook: url, telegram: res });
}
