import type { Metadata } from "next";
import { Geist, Playfair_Display } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "tanie wakacje — najtańsze loty i hotele z Polski",
  description:
    "Znajdź najtańsze wakacje z polskich lotnisk. Loty Ryanair i Wizz Air w jednym miejscu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pl"
      className={`${geistSans.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted">
            tanie wakacje · loty: Ryanair &amp; Wizz Air · ceny orientacyjne,
            mogą się zmienić
          </div>
        </footer>
      </body>
    </html>
  );
}
