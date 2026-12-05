import Link from "next/link";
import { BARBERS, SERVICES, SHOP } from "@/lib/data";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(201,164,92,0.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-5 py-28 text-center sm:py-36">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-gold">Est. 2026 · {SHOP.city}</p>
          <h1 className="font-display text-5xl leading-tight sm:text-7xl">
            Sharp cuts.<br />No waiting.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-neutral-400">
            Classic barbering with a modern edge. Pick your barber, pick your time, and walk in like you own the place.
          </p>
          <div className="mt-10 flex justify-center gap-4">
            <Link href="/book" className="rounded-full bg-gold px-7 py-3 font-medium text-ink hover:bg-gold-soft">
              Book an appointment
            </Link>
            <a href="#services" className="rounded-full border border-line px-7 py-3 hover:border-gold">
              View prices
            </a>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="font-display text-4xl">Services</h2>
        <p className="mt-2 text-neutral-400">Honest prices, no surprises.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <div key={s.id} className="rounded-2xl border border-line bg-panel p-6 transition hover:border-gold/60">
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-medium">{s.name}</h3>
                <span className="font-display text-2xl text-gold">{s.price} ₾</span>
              </div>
              <p className="mt-2 text-sm text-neutral-400">{s.description}</p>
              <p className="mt-4 text-xs uppercase tracking-wider text-neutral-500">{s.duration} min</p>
            </div>
          ))}
        </div>
      </section>

      {/* Team */}
      <section id="team" className="border-y border-line/60 bg-panel/40">
        <div className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className="font-display text-4xl">Meet the team</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {BARBERS.map((b) => (
              <div key={b.id} className="rounded-2xl border border-line bg-ink p-8 text-center">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-gold/50 bg-gradient-to-br from-gold/30 to-transparent font-display text-4xl text-gold">
                  {b.initials}
                </div>
                <h3 className="mt-5 text-xl font-medium">{b.name}</h3>
                <p className="text-sm text-neutral-400">{b.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 py-20 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-4xl">Visit us</h2>
          <p className="mt-6 text-neutral-300">{SHOP.address}</p>
          <p className="mt-2 text-neutral-300">{SHOP.phone}</p>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-6">
          <h3 className="font-medium">Opening hours</h3>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-400">Mon – Sat</dt><dd>{SHOP.openHour}:00 – {SHOP.closeHour}:00</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-400">Sunday</dt><dd>Closed</dd></div>
          </dl>
          <Link href="/book" className="mt-6 block rounded-full bg-gold py-3 text-center font-medium text-ink hover:bg-gold-soft">
            Book now
          </Link>
        </div>
      </section>
    </>
  );
}
