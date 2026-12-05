"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

/** Links to the same page in the other language: /ka/book <-> /en/book */
export default function LangSwitch({ lang }: { lang: Locale }) {
  const pathname = usePathname();
  const other: Locale = lang === "ka" ? "en" : "ka";
  const href = pathname.replace(/^\/(ka|en)/, `/${other}`);
  return (
    <Link href={href} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-gold" aria-label="Change language">
      {other === "ka" ? "ქარ" : "ENG"}
    </Link>
  );
}
