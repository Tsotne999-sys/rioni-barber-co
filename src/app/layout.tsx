import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import Link from "next/link";
import { SHOP } from "@/lib/data";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"] });

export const metadata: Metadata = {
  title: `${SHOP.name} | Barbershop in ${SHOP.city}`,
  description: "Premium haircuts, fades and beard care in Kutaisi. Book online in seconds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line/60 bg-ink/80 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Link href="/" className="font-display text-xl tracking-wide">
              Rioni <span className="text-gold">Barber Co.</span>
            </Link>
            <div className="flex items-center gap-6 text-sm text-neutral-300">
              <Link href="/#services" className="hidden hover:text-gold sm:block">Services</Link>
              <Link href="/#team" className="hidden hover:text-gold sm:block">Team</Link>
              <Link href="/#contact" className="hidden hover:text-gold sm:block">Contact</Link>
              <Link href="/book" className="rounded-full bg-gold px-4 py-2 font-medium text-ink hover:bg-gold-soft">
                Book now
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line/60 py-8 text-center text-sm text-neutral-500">
          © {SHOP.name} · {SHOP.city}
        </footer>
      </body>
    </html>
  );
}
