export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: 24 }}>
      <h1>Agentic Telegram Task Bot</h1>
      <p>
        This app hosts a Telegram bot webhook and scheduled jobs for reminders and a daily
        digest at 8:00 AM IST. Configure environment variables on Vercel and set the bot webhook
        to start using it.
      </p>
      <h2>Setup</h2>
      <ol>
        <li>Set env vars: TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, (optional) OPENAI_API_KEY</li>
        <li>Set webhook: GET /api/setup-webhook</li>
      </ol>
      <p>Commands supported: /add, /next, /done, /snooze.</p>
    </main>
  );
}
