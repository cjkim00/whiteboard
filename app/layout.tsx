import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Account",
  description: "Sign in or create an account.",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

// Wrap each page in the root HTML document.
export default function RootLayout(props: RootLayoutProps) {
  const { children } = props;
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
