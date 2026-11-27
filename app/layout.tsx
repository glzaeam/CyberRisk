import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberRisk",
  description: "Cyber risk assessment and management",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body style={{ margin: 0, minHeight: "100vh", backgroundColor: "var(--color-surface)", color: "var(--color-text)" }}>
        {children}
      </body>
    </html>
  );
}
