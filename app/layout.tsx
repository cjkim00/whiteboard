import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Account",
  description: "Sign in or create an account.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
