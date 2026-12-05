import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminPanel from "@/components/AdminPanel";
import { DICTS, hasLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Admin | Rioni Barber Co.", robots: { index: false } };

export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-4xl">{DICTS[lang].adminTitle}</h1>
      <AdminPanel lang={lang} />
    </div>
  );
}
