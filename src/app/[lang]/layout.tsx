import type { Metadata } from "next";
import { Inter, Noto_Sans_Georgian, Noto_Serif_Georgian, Playfair_Display } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SHOP } from "@/lib/data";
import { DICTS, hasLocale, LOCALES } from "@/lib/i18n";
import LangSwitch from "@/components/LangSwitch";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"] });
const geoSans = Noto_Sans_Georgian({ variable: "--font-geo-sans", subsets: ["georgian"] });
const geoSerif = Noto_Serif_Georgian({ variable: "--font-geo-serif", subsets: ["georgian"] });

// Pre-render every page in both languages at build time.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = DICTS[lang];
  return {
    title: t.metaTitle,
    description: t.metaDescription,
    alternates: { languages: { ka: "/ka", en: "/en" } },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = DICTS[lang];

  return (
    <html
      lang={lang}
      className={`${inter.variable} ${playfair.variable} ${geoSans.variable} ${geoSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <header className="sticky top-0 z-20 border-b border-line/60 bg-ink/80 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
            <Link href={`/${lang}`} className="font-display text-xl tracking-wide whitespace-nowrap">
              Rioni <span className="text-gold">Barber<span className="hidden sm:inline"> Co.</span></span>
            </Link>
            <div className="flex items-center gap-3 text-sm sm:gap-5 text-neutral-300">
              <Link href={`/${lang}#services`} className="hidden hover:text-gold md:block">{t.navServices}</Link>
              <Link href={`/${lang}#team`} className="hidden hover:text-gold md:block">{t.navTeam}</Link>
              <Link href={`/${lang}#contact`} className="hidden hover:text-gold md:block">{t.navContact}</Link>
              <LangSwitch lang={lang} />
              <Link href={`/${lang}/book`} className="rounded-full bg-gold px-4 py-2 font-medium whitespace-nowrap text-ink hover:bg-gold-soft">
                {t.bookNow}
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line/60 py-8 text-center text-sm text-neutral-500">
          © {SHOP.name} · {SHOP.city[lang]}
        </footer>
      </body>
    </html>
  );
}
