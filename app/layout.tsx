import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Church Admin Dashboard",
  description: "Administration tool for the church mobile app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
