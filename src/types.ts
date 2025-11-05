export type TaskStatus = "open" | "done";
export type TaskPriority = "normal" | "high";

export interface Task {
  id: string;
  userId: number; // Telegram user id
  title: string;
  dueAt: string; // ISO string in IST converted to UTC for storage
  tags: string[];
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface UserPrefs {
  userId: number;
  timezone: string; // IANA, default Asia/Kolkata
  dailyDigestHour: number; // 24h, local tz
  dailyDigestMinute: number; // local tz
}
