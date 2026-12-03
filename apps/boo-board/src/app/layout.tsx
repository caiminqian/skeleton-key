import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Boo Board",
  description: "A small, realtime-ish message wall built on the Skeleton Key scaffold.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
