import { NextRequest, NextResponse } from "next/server";
import { sendTelegramMessage, getFileUrl } from "@/lib/telegram";
import { parseTasksFromText } from "@/lib/parser";
import { createTasks, getAllUsers, listOpenTasksSorted, listTasksDueOnDateIst, markDoneByIndex, snoozeByIndex } from "@/lib/storage";
import { nowIst, utcIsoToIst } from "@/lib/time";
import { transcribeOggOpusBuffer } from "@/lib/transcribe";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const update = await req.json();
  const message = update.message || update.edited_message;
  if (!message) return NextResponse.json({ ok: true });

  const chatId = message.chat.id as number;
  const userId = (message.from?.id as number) ?? chatId;

  const ensureUserInIndex = () => {
    // Touch storage maps by listing users to keep TypeScript happy and allow crons to know this user exists
    const all = new Set(getAllUsers());
    if (!all.has(userId)) {
      // no-op; the first task creation will add
    }
  };
  ensureUserInIndex();

  // Voice message handling
  if (message.voice) {
    const fileId = message.voice.file_id as string;
    const url = await getFileUrl(fileId);
    if (!url) {
      await sendTelegramMessage(chatId, "Couldn't download the voice note. Please try again.");
      return NextResponse.json({ ok: true });
    }
    const res = await fetch(url);
    const arrayBuf = await res.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    const text = await transcribeOggOpusBuffer(buf);
    if (!text) {
      await sendTelegramMessage(chatId, "Transcription unavailable. Set OPENAI_API_KEY or send text.");
      return NextResponse.json({ ok: true });
    }
    await handleText(text, chatId, userId);
    return NextResponse.json({ ok: true });
  }

  // Text message handling
  if (message.text) {
    const text: string = message.text as string;
    await handleText(text, chatId, userId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}

async function handleText(text: string, chatId: number, userId: number) {
  const t = text.trim();

  if (/^\/?next\b/i.test(t) || /what'?s\s+next\??/i.test(t)) {
    const items = listOpenTasksSorted(userId).slice(0, 5);
    if (items.length === 0) {
      await sendTelegramMessage(chatId, "You're all caught up ?");
      return;
    }
    const lines = items.map((it, i) => `(${i + 1}) ${it.title} ? ${formatIst(it.dueAt)}`);
    await sendTelegramMessage(chatId, `Next up:\n${lines.join("\n")}`);
    return;
  }

  if (/^\/?done\b/i.test(t) || /mark\s+task\s+(\d+)\s+as\s+done/i.test(t)) {
    const m = t.match(/(?:^\/?done\s+|mark\s+task\s+)(\d+)/i);
    const idx = m ? parseInt(m[1], 10) : NaN;
    if (!idx || idx < 1) {
      await sendTelegramMessage(chatId, "Please specify a task number. Example: /done 2");
      return;
    }
    const updated = markDoneByIndex(userId, idx);
    if (!updated) {
      await sendTelegramMessage(chatId, `Couldn't find task ${idx}.`);
      return;
    }
    await sendTelegramMessage(chatId, `Marked done: ${updated.title} ?`);
    return;
  }

  if (/^\/?snooze\b/i.test(t)) {
    const m = t.match(/^\/?snooze\s+(\d+)\s+(\d+[hmd])/i);
    if (!m) {
      await sendTelegramMessage(chatId, "Usage: /snooze 3 2h");
      return;
    }
    const idx = parseInt(m[1], 10);
    const dur = m[2];
    const updated = snoozeByIndex(userId, idx, dur);
    if (!updated) {
      await sendTelegramMessage(chatId, `Couldn't snooze task ${idx}.`);
      return;
    }
    await sendTelegramMessage(chatId, `Snoozed: ${updated.title} ? New time: ${formatIst(updated.dueAt)}`);
    return;
  }

  if (/^\/?add\b/i.test(t) || /show\s+me\s+my\s+tasks\s+for\s+today/i.test(t)) {
    if (/show\s+me\s+my\s+tasks\s+for\s+today/i.test(t)) {
      const today = nowIst().format("YYYY-MM-DD");
      const items = listTasksDueOnDateIst(userId, today);
      if (items.length === 0) {
        await sendTelegramMessage(chatId, "No tasks for today ??");
        return;
      }
      const lines = items.map((it, i) => `(${i + 1}) ${it.title} ? ${formatIst(it.dueAt)}`);
      await sendTelegramMessage(chatId, `Today's tasks:\n${lines.join("\n")}`);
      return;
    }

    // /add path or free-form text
    const payload = t.replace(/^\/?add\b/i, "").trim();
    const toParse = payload.length > 0 ? payload : t;
    const parsed = parseTasksFromText(toParse);
    if (parsed.length === 0) {
      await sendTelegramMessage(chatId, "I couldn't understand that. Try: /add Pay rent tomorrow 10am");
      return;
    }
    const created = createTasks(userId, parsed.map(p => ({ title: p.title, dueAt: p.dueAtUtcIso, tags: p.tags, priority: p.priority })));
    for (const c of created) {
      await sendTelegramMessage(chatId, `Task added: ${c.title} ? ${formatIst(c.dueAt)} ?`);
    }
    return;
  }

  // Fallback: treat as free-form task
  const parsed = parseTasksFromText(t);
  if (parsed.length > 0) {
    const created = createTasks(userId, parsed.map(p => ({ title: p.title, dueAt: p.dueAtUtcIso, tags: p.tags, priority: p.priority })));
    for (const c of created) {
      await sendTelegramMessage(chatId, `Task added: ${c.title} ? ${formatIst(c.dueAt)} ?`);
    }
    return;
  }

  await sendTelegramMessage(chatId, "Try commands like /add, /next, /done 2, /snooze 3 2h");
}

function formatIst(isoUtc: string) {
  const ist = utcIsoToIst(isoUtc);
  return ist.format("ddd, DD MMM YYYY h:mm A");
}
