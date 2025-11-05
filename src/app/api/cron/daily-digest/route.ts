import { NextResponse } from "next/server";
import { getAllUsers, listOpenTasksSorted } from "@/lib/storage";
import { sendTelegramMessage } from "@/lib/telegram";
import { nowIst, utcIsoToIst } from "@/lib/time";

export const runtime = "nodejs";

export async function GET() {
  const users = getAllUsers();
  for (const userId of users) {
    const tasks = listOpenTasksSorted(userId);
    const todayIst = nowIst().format("YYYY-MM-DD");
    const today = tasks.filter(t => utcIsoToIst(t.dueAt).format("YYYY-MM-DD") === todayIst);
    const upcoming = tasks.filter(t => utcIsoToIst(t.dueAt).isAfter(nowIst()));
    if (today.length === 0 && upcoming.length === 0) {
      await sendTelegramMessage(userId, "Good morning! No tasks for today ??");
      continue;
    }
    const linesToday = today.map((t, i) => `(${i + 1}) ${t.title} ? ${utcIsoToIst(t.dueAt).format("h:mm A")}`);
    const linesUpcoming = upcoming.slice(0, 5).map((t, i) => `? ${t.title} ? ${utcIsoToIst(t.dueAt).format("ddd h:mm A")}`);

    const parts = [] as string[];
    if (linesToday.length > 0) parts.push(`Today's tasks:\n${linesToday.join("\n")}`);
    if (linesUpcoming.length > 0) parts.push(`Upcoming:\n${linesUpcoming.join("\n")}`);
    await sendTelegramMessage(userId, `Good morning! Here's your plan for today:\n\n${parts.join("\n\n")}`);
  }
  return NextResponse.json({ ok: true, users: users.length });
}
