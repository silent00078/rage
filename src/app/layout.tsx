import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Production RAG Service",
  description: "Upload documents and ask grounded questions with citations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
