import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BookingWizard from "@/components/BookingWizard";
import { DICTS, hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/book">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: `${DICTS[lang].bookTitle} | Rioni Barber Co.` } : {};
}

export default async function BookPage({ params }: PageProps<"/[lang]/book">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = DICTS[lang];
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="font-display text-4xl">{t.bookTitle}</h1>
      <p className="mt-2 text-neutral-400">{t.bookSubtitle}</p>
      <BookingWizard lang={lang} />
    </div>
  );
}
