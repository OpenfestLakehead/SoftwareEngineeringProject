import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Pacifico,
  Plus_Jakarta_Sans,
} from "next/font/google";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const pacifico = Pacifico({
  variable: "--font-pacifico",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "OpenFest — Gather Under Open Skies",
  description:
    "Discover, host, and manage unforgettable outdoor gatherings and community festivals.",
  icons: "/icon.svg",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${pacifico.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF8F5] text-[#1D1B18] font-sans antialiased">
        <Suspense
          fallback={
            <header className="fixed top-0 left-0 w-full z-50 h-16 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#EAE5DE]" />
          }
        >
          <Navbar />
        </Suspense>
        <div className="flex-1 flex flex-col pt-16">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
