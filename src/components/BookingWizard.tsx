"use client";

import { useEffect, useState } from "react";
import { BARBERS, SERVICES, SHOP } from "@/lib/data";
import { dayMonth, DICTS, weekdayName, type Locale } from "@/lib/i18n";

type Step = 1 | 2 | 3 | 4;

/** Next 14 days as YYYY-MM-DD (local), skipping closed weekdays. */
function upcomingDays(lang: Locale) {
  const out: { iso: string; label: string; day: string }[] = [];
  const d = new Date();
  for (let i = 0; out.length < 12 && i < 21; i++) {
    const cur = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    if (SHOP.closedWeekdays.includes(cur.getDay())) continue;
    const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
    out.push({
      iso,
      day: weekdayName(cur, lang),
      label: dayMonth(cur, lang),
    });
  }
  return out;
}

export default function BookingWizard({ lang }: { lang: Locale }) {
  const t = DICTS[lang];
  const [step, setStep] = useState<Step>(1);
  const [service, setService] = useState<string>();
  const [barber, setBarber] = useState<string>();
  const [date, setDate] = useState<string>();
  const [time, setTime] = useState<string>();
  const [times, setTimes] = useState<string[] | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  // Computed after mount: the date depends on the visitor's clock, not build time.
  const [days, setDays] = useState<ReturnType<typeof upcomingDays>>([]);
  useEffect(() => setDays(upcomingDays(lang)), [lang]);
  const svc = SERVICES.find((s) => s.id === service);
  const brb = BARBERS.find((b) => b.id === barber);

  // Load free times whenever barber/service/date changes.
  useEffect(() => {
    if (!service || !barber || !date) return;
    let cancelled = false;
    setTimes(null);
    fetch(`/api/availability?barber=${barber}&service=${service}&date=${date}`)
      .then((r) => r.json())
      .then((d) => !cancelled && setTimes(d.times ?? []))
      .catch(() => !cancelled && setTimes([]));
    return () => {
      cancelled = true;
    };
  }, [service, barber, date]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setSubmitting(true);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service, barber, date, time, name, phone }),
    });
    setSubmitting(false);
    if (res.ok) return setDone(true);
    if (res.status !== 409) return setError(t.errGeneric);
    setError(t.errSlotTaken);
    {
      // Slot got taken: send the user back to pick another time.
      setTime(undefined);
      setStep(3);
      setTimes(null);
      fetch(`/api/availability?barber=${barber}&service=${service}&date=${date}`)
        .then((r) => r.json())
        .then((d) => setTimes(d.times ?? []));
    }
  }

  if (done) {
    return (
      <div className="mt-10 rounded-2xl border border-gold/50 bg-panel p-10 text-center">
        <div className="text-5xl">✂️</div>
        <h2 className="mt-4 font-display text-3xl">{t.booked}</h2>
        <p className="mt-3 text-neutral-300">
          {svc?.name[lang]} {t.with} {brb?.name[lang]} · {date} {t.at} {time}
        </p>
        <p className="mt-1 text-sm text-neutral-500">{t.seeYou} {name.split(" ")[0]}!</p>
        <button
          onClick={() => {
            setDone(false); setStep(1); setService(undefined); setBarber(undefined);
            setDate(undefined); setTime(undefined); setName(""); setPhone("");
          }}
          className="mt-8 rounded-full border border-line px-6 py-2 hover:border-gold"
        >
          {t.another}
        </button>
      </div>
    );
  }

  const card = (active: boolean) =>
    `rounded-xl border p-4 text-left transition ${active ? "border-gold bg-gold/10" : "border-line bg-panel hover:border-gold/50"}`;

  return (
    <div className="mt-10">
      {/* Progress */}
      <ol className="mb-8 flex gap-2 text-xs uppercase tracking-wider">
        {[t.stepService, t.stepBarber, t.stepTime, t.stepDetails].map((label, i) => (
          <li key={label} className="flex-1">
            <div className={`h-1 rounded-full ${step > i ? "bg-gold" : "bg-line"}`} />
            <span className={`mt-2 block ${step === i + 1 ? "text-gold" : "text-neutral-500"}`}>{label}</span>
          </li>
        ))}
      </ol>

      {error && <p className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {step === 1 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <button key={s.id} className={card(service === s.id)} onClick={() => { setService(s.id); setTime(undefined); setStep(2); }}>
              <div className="flex justify-between"><span className="font-medium">{s.name[lang]}</span><span className="text-gold">{s.price} ₾</span></div>
              <span className="text-sm text-neutral-400">{s.duration} {t.min}</span>
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {BARBERS.map((b) => (
            <button key={b.id} className={card(barber === b.id)} onClick={() => { setBarber(b.id); setTime(undefined); setStep(3); }}>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 font-display text-xl text-gold">{b.initials}</div>
              <div className="font-medium">{b.name[lang]}</div>
              <div className="text-sm text-neutral-400">{b.role[lang]}</div>
            </button>
          ))}
        </div>
      )}

      {step === 3 && (
        <div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {days.map((d) => (
              <button
                key={d.iso}
                onClick={() => { setDate(d.iso); setTime(undefined); }}
                className={`min-w-20 rounded-xl border px-3 py-3 text-center ${date === d.iso ? "border-gold bg-gold/10" : "border-line bg-panel hover:border-gold/50"}`}
              >
                <div className="text-xs text-neutral-400">{d.day}</div>
                <div className="font-medium">{d.label}</div>
              </button>
            ))}
          </div>
          <div className="mt-6">
            {!date && <p className="text-neutral-500">{t.pickDay}</p>}
            {date && times === null && <p className="text-neutral-500">{t.loading}</p>}
            {date && times?.length === 0 && <p className="text-neutral-500">{t.noTimes}</p>}
            {date && times && times.length > 0 && (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {times.map((t) => (
                  <button key={t} onClick={() => { setTime(t); setError(undefined); setStep(4); }}
                    className={`rounded-lg border py-2 text-sm ${time === t ? "border-gold bg-gold text-ink" : "border-line bg-panel hover:border-gold/50"}`}>
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {step === 4 && (
        <form onSubmit={submit} className="space-y-5">
          <div className="rounded-xl border border-line bg-panel p-4 text-sm">
            <div className="flex justify-between"><span className="text-neutral-400">{t.summaryService}</span><span>{svc?.name[lang]} · {svc?.price} ₾</span></div>
            <div className="mt-1 flex justify-between"><span className="text-neutral-400">{t.summaryBarber}</span><span>{brb?.name[lang]}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-neutral-400">{t.summaryWhen}</span><span>{date} {t.at} {time}</span></div>
          </div>
          <label className="block">
            <span className="text-sm text-neutral-400">{t.fullName}</span>
            <input required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-panel px-4 py-3 outline-none focus:border-gold" />
          </label>
          <label className="block">
            <span className="text-sm text-neutral-400">{t.phone}</span>
            <input required type="tel" placeholder="+995 5XX XX XX XX" value={phone} onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-panel px-4 py-3 outline-none focus:border-gold" />
          </label>
          <button disabled={submitting} className="w-full rounded-full bg-gold py-3 font-medium text-ink hover:bg-gold-soft disabled:opacity-60">
            {submitting ? t.booking : t.confirm}
          </button>
        </form>
      )}

      {step > 1 && (
        <button onClick={() => { setError(undefined); setStep((s) => (s - 1) as Step); }} className="mt-8 text-sm text-neutral-400 hover:text-gold">
          {t.back}
        </button>
      )}
    </div>
  );
}
