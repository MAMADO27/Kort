import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Relay | URL shortener",
  description: "A precise link routing utility"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
