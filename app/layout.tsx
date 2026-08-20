import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RuntimeLens",
  description: "A collaborative binary analysis workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
