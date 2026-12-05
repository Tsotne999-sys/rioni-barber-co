import Link from "next/link";
import { notFound } from "next/navigation";
import { BARBERS, SERVICES, SHOP } from "@/lib/data";
import { DICTS, hasLocale } from "@/lib/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = DICTS[lang];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(201,164,92,0.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-5 py-28 text-center sm:py-36">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-gold">{t.heroTag} · {SHOP.city[lang]}</p>
          <h1 className="font-display text-5xl leading-tight sm:text-7xl">
            {t.heroTitle1}<br />{t.heroTitle2}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-neutral-400">{t.heroText}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href={`/${lang}/book`} className="rounded-full bg-gold px-7 py-3 font-medium text-ink hover:bg-gold-soft">
              {t.heroCta}
            </Link>
            <a href="#services" className="rounded-full border border-line px-7 py-3 hover:border-gold">{t.viewPrices}</a>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="font-display text-4xl">{t.servicesTitle}</h2>
        <p className="mt-2 text-neutral-400">{t.servicesText}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <div key={s.id} className="rounded-2xl border border-line bg-panel p-6 transition hover:border-gold/60">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-medium">{s.name[lang]}</h3>
                <span className="font-display text-2xl whitespace-nowrap text-gold">{s.price} ₾</span>
              </div>
              <p className="mt-2 text-sm text-neutral-400">{s.description[lang]}</p>
              <p className="mt-4 text-xs uppercase tracking-wider text-neutral-500">{s.duration} {t.min}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Team */}
      <section id="team" className="border-y border-line/60 bg-panel/40">
        <div className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className="font-display text-4xl">{t.teamTitle}</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {BARBERS.map((b) => (
              <div key={b.id} className="rounded-2xl border border-line bg-ink p-8 text-center">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-gold/50 bg-gradient-to-br from-gold/30 to-transparent font-display text-4xl text-gold">
                  {b.initials}
                </div>
                <h3 className="mt-5 text-xl font-medium">{b.name[lang]}</h3>
                <p className="text-sm text-neutral-400">{b.role[lang]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 py-20 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-4xl">{t.visitUs}</h2>
          <p className="mt-6 text-neutral-300">{SHOP.address[lang]}</p>
          <p className="mt-2 text-neutral-300">{SHOP.phone}</p>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-6">
          <h3 className="font-medium">{t.openingHours}</h3>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-400">{t.monSat}</dt><dd>{SHOP.openHour}:00 – {SHOP.closeHour}:00</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-400">{t.sunday}</dt><dd>{t.closed}</dd></div>
          </dl>
          <Link href={`/${lang}/book`} className="mt-6 block rounded-full bg-gold py-3 text-center font-medium text-ink hover:bg-gold-soft">
            {t.bookNow}
          </Link>
        </div>
      </section>
    </>
  );
}
