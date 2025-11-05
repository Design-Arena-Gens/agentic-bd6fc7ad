import { NextResponse } from "next/server";
import { findDueTasksAround, getAllUsers, listOpenTasksSorted } from "@/lib/storage";
import { sendTelegramMessage } from "@/lib/telegram";
import { nowIst, utcIsoToIst } from "@/lib/time";

export const runtime = "nodejs";

export async function GET() {
  const nowIso = new Date().toISOString();
  const due = findDueTasksAround(nowIso);
  for (const item of due) {
    const chatId = item.userId; // assuming 1:1 chat with user id
    const when = utcIsoToIst(item.task.dueAt).format("h:mm A");
    if (item.type === "due") {
      await sendTelegramMessage(chatId, `? It's time: ${item.task.title} ? ${when}`);
    } else {
      await sendTelegramMessage(chatId, `? Reminder in 30 min: ${item.task.title} ? ${when}`);
    }
  }
  return NextResponse.json({ ok: true, checked: due.length, nowIst: nowIst().format() });
}
