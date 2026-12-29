import type { Metadata } from "next";
import "./globals.css";
import "./v505.css";

export const metadata: Metadata = {
  title:"Let’s Go. Digitals | OS System V5.05", description:"Agency work and billing"
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
