import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KYC Pause",
  description: "Check a bank or KYC message before you share anything.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
