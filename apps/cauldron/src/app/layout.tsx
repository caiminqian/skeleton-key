import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cauldron",
  description: "A small CSV-to-dashboard app with a token-protected admin import.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
