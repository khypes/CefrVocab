import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/shared/ui/motion-provider";
import { ThemeProvider } from "@/shared/ui/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "B2 Words — CEFR B2 Vocabulary",
  description: "Spaced repetition va dual coding orqali CEFR B2 so'zlarni uzoq muddatli o'rganing",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <MotionProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
