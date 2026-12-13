import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const yekan = localFont({
  variable: "--font-yekan",
  display: "swap",
  src: [
    { path: "../fonts/yekan-bakh-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/yekan-bakh-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/yekan-bakh-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/yekan-bakh-700.woff2", weight: "700", style: "normal" },
    { path: "../fonts/yekan-bakh-800.woff2", weight: "800", style: "normal" },
    { path: "../fonts/yekan-bakh-900.woff2", weight: "900", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: "پنل مدیریت HorseTelex",
  description: "پلتفرم مدیریت HorseTelex",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={`${yekan.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
