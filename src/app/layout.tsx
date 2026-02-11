import type { Metadata } from "next";
import { IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const bodyFont = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Shieldify IP Anti-Piracy Portal",
  description:
    "A workflow portal for managing alleged infringement reports and takedown operations.",
  icons: {
    icon: [{ url: "/faviconsfip2.ico?v=4", type: "image/x-icon", sizes: "any" }],
    shortcut: [{ url: "/faviconsfip2.ico?v=4", type: "image/x-icon" }],
    apple: [{ url: "/icon.png?v=4", type: "image/png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${displayFont.variable} antialiased`}>
        {children}
        <Toaster richColors closeButton />
      </body>
    </html>
  );
}
