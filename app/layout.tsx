import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const dmSans = DM_Sans({ 
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Free PDF Tools - 100% Free PDF Toolkit",
  description: "Free PDF tools for all your needs. Compress, merge, split, convert, edit, and more. No limits, no sign-up required.",
  keywords: ["PDF tools", "free PDF", "PDF converter", "PDF editor", "compress PDF"],
  authors: [{ name: "Free PDF Tools" }],
  openGraph: {
    title: "Free PDF Tools - 100% Free PDF Toolkit",
    description: "Free PDF tools for all your needs. No limits, no sign-up required.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={dmSans.variable} suppressHydrationWarning>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
