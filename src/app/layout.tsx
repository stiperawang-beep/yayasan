import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Evaluasi Yayasan Sekolah Miftahul Huda Padang",
  description:
    "Presentasi interaktif evaluasi data Peserta Didik & Kepegawaian SD IUT Miftahul Huda Padang berbasis Dapodik.",
  icons: {
    icon: [{ url: "/tut-wuri-handayani.png", type: "image/png" }],
    shortcut: "/tut-wuri-handayani.png",
    apple: "/tut-wuri-handayani.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-architectural-grid font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
