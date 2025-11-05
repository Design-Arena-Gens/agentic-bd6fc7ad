import React from "react";
import "./globals.css";

export const metadata = {
  title: "Agentic Task Bot",
  description: "Telegram task manager with voice and reminders"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial" }}>
        {children}
      </body>
    </html>
  );
}
