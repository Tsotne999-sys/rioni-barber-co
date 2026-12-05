"use client";

import { useCallback, useEffect, useState } from "react";
import { BARBERS, getBarber, getService, SHOP, SLOT_MINUTES } from "@/lib/data";
import { DICTS, type Dict, type Locale } from "@/lib/i18n";

type Booking = {
  id: number; barber_id: string; service_id: string; date: string;
  start_time: string; duration: number; name: string; phone: string;
};
type User = { id: string; role: "owner" | "barber" };

const input = "w-full rounded-lg border border-line bg-panel px-4 py-3 outline-none focus:border-gold";

export default function AdminPanel({ lang }: { lang: Locale }) {
  const t = DICTS[lang];
  // undefined = still checking the session, null = logged out
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, []);

  const onUnauthorized = useCallback(() => setUser(null), []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  if (user === undefined) return <p className="mt-8 text-neutral-500">{t.loading}</p>;
  if (user === null) return <LoginForm t={t} lang={lang} onLogin={setUser} />;

  const name = user.role === "owner" ? t.owner : getBarber(user.id)?.name[lang];
  return (
    <div className="mt-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-sm">
        <span className="text-neutral-400">
          {t.loggedInAs} <span className="font-medium text-gold">{name}</span>
        </span>
        <button onClick={logout} className="text-neutral-400 hover:text-gold">{t.logout}</button>
      </div>
      <Bookings t={t} lang={lang} user={user} onUnauthorized={onUnauthorized} />
      <TimeOff t={t} lang={lang} user={user} />
      {user.role === "owner" && <Staff t={t} lang={lang} />}
    </div>
  );
}

function LoginForm({ t, lang, onLogin }: { t: Dict; lang: Locale; onLogin: (u: User) => void }) {
  const [username, setUsername] = useState(BARBERS[0].id);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    setBusy(false);
    if (!res.ok) return setError(t.wrongLogin);
    onLogin((await res.json()).user);
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-sm space-y-4">
      <h2 className="text-lg font-medium">{t.loginTitle}</h2>
      <label className="block">
        <span className="text-sm text-neutral-400">{t.who}</span>
        <select value={username} onChange={(e) => setUsername(e.target.value)} className={`mt-1 ${input}`}>
          {BARBERS.map((b) => <option key={b.id} value={b.id}>{b.name[lang]}</option>)}
          <option value="owner">{t.owner}</option>
        </select>
      </label>
      <label className="block">
        <span className="text-sm text-neutral-400">{t.password}</span>
        <input type="password" autoComplete="current-password" required value={password}
          onChange={(e) => setPassword(e.target.value)} className={`mt-1 ${input}`} />
      </label>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button disabled={busy} className="w-full rounded-full bg-gold py-3 font-medium text-ink hover:bg-gold-soft disabled:opacity-60">
        {busy ? t.loading : t.login}
      </button>
    </form>
  );
}

function Bookings({ t, lang, user, onUnauthorized }: {
  t: Dict; lang: Locale; user: User; onUnauthorized: () => void;
}) {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [filter, setFilter] = useState("all");
  const isOwner = user.role === "owner";

  const [reload, setReload] = useState(0); // bump to fetch again
  const load = () => setReload((n) => n + 1);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/bookings").then(async (res) => {
      if (cancelled) return;
      if (res.status === 401) return onUnauthorized();
      const data = await res.json();
      if (!cancelled) setBookings(data.bookings ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [reload, onUnauthorized]);

  async function cancel(id: number) {
    if (!confirm(t.confirmCancel)) return;
    await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
    load();
  }

  if (bookings === null) return <p className="text-neutral-500">{t.loading}</p>;
  const shown = bookings.filter((b) => filter === "all" || b.barber_id === filter);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {isOwner ? (
          ["all", ...BARBERS.map((b) => b.id)].map((id) => (
            <button key={id} onClick={() => setFilter(id)}
              className={`rounded-full border px-4 py-1.5 text-sm ${filter === id ? "border-gold bg-gold text-ink" : "border-line hover:border-gold/50"}`}>
              {id === "all" ? t.allBarbers : getBarber(id)?.name[lang]}
            </button>
          ))
        ) : (
          <h2 className="text-lg font-medium">{t.myBookings}</h2>
        )}
        <button onClick={load} className="ml-auto text-sm text-neutral-400 hover:text-gold">{t.refresh}</button>
      </div>

      {shown.length === 0 ? (
        <p className="text-neutral-500">{t.noBookings}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-panel text-xs uppercase tracking-wider text-neutral-400">
              <tr>
                <th className="p-3">{t.colDate}</th><th className="p-3">{t.colTime}</th>
                <th className="p-3">{t.colClient}</th><th className="p-3">{t.colService}</th>
                {isOwner && <th className="p-3">{t.colBarber}</th>}
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {shown.map((b) => (
                <tr key={b.id} className="border-t border-line">
                  <td className="p-3">{b.date}</td>
                  <td className="p-3">{b.start_time}</td>
                  <td className="p-3">
                    {b.name}
                    <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="block text-xs text-neutral-500 hover:text-gold">{b.phone}</a>
                  </td>
                  <td className="p-3">
                    {getService(b.service_id)?.name[lang]}
                    <div className="text-xs text-neutral-500">{b.duration} {t.min}</div>
                  </td>
                  {isOwner && <td className="p-3">{getBarber(b.barber_id)?.name[lang]}</td>}
                  <td className="p-3 text-right">
                    <button onClick={() => cancel(b.id)} className="text-red-400 hover:text-red-300">{t.cancel}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Owner only: set or reset each barber's password. */
function Staff({ t, lang }: { t: Dict; lang: Locale }) {
  const [staff, setStaff] = useState<{ barberId: string; hasPassword: boolean }[]>([]);
  const [editing, setEditing] = useState<string>();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const [reload, setReload] = useState(0); // bump to fetch again
  const load = () => setReload((n) => n + 1);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/staff")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && !cancelled && setStaff(data.staff));
    return () => {
      cancelled = true;
    };
  }, [reload]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setMessage({ ok: false, text: t.passwordTooShort });
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barberId: editing, password }),
    });
    if (!res.ok) return setMessage({ ok: false, text: t.errGeneric });
    setMessage({ ok: true, text: t.passwordSaved });
    setEditing(undefined);
    setPassword("");
    load();
  }

  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl">{t.staffTitle}</h2>
      <p className="mt-1 text-sm text-neutral-400">{t.staffText}</p>
      {message && (
        <p className={`mt-4 text-sm ${message.ok ? "text-emerald-400" : "text-red-400"}`}>{message.text}</p>
      )}
      <div className="mt-6 space-y-3">
        {staff.map((s) => (
          <div key={s.barberId} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-medium">{getBarber(s.barberId)?.name[lang]}</div>
                <div className={`text-xs ${s.hasPassword ? "text-emerald-400" : "text-neutral-500"}`}>
                  {s.hasPassword ? `✓ ${t.canLogIn}` : t.noPasswordYet}
                </div>
              </div>
              {editing !== s.barberId && (
                <button onClick={() => { setEditing(s.barberId); setPassword(""); setMessage(undefined); }}
                  className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-gold">
                  {s.hasPassword ? t.resetPassword : t.setPassword}
                </button>
              )}
            </div>
            {editing === s.barberId && (
              <form onSubmit={save} className="mt-4 flex flex-wrap gap-2">
                <input type="text" autoComplete="new-password" placeholder={t.newPassword} value={password}
                  onChange={(e) => setPassword(e.target.value)} className={`flex-1 ${input}`} autoFocus />
                <button className="rounded-full bg-gold px-5 font-medium text-ink hover:bg-gold-soft">{t.setPassword}</button>
                <button type="button" onClick={() => setEditing(undefined)} className="px-3 text-sm text-neutral-400 hover:text-gold">
                  ✕
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

type Period = {
  id: number; barber_id: string; date_from: string; date_to: string;
  time_from: string | null; time_to: string | null; note: string;
};

/** Every slot boundary from opening to closing: 10:00, 10:30, ... 20:00 */
const SLOT_TIMES = Array.from(
  { length: ((SHOP.closeHour - SHOP.openHour) * 60) / SLOT_MINUTES + 1 },
  (_, i) => {
    const m = SHOP.openHour * 60 + i * SLOT_MINUTES;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  },
);

/** Days or hours a barber doesn't work. Barbers manage their own; the owner manages all. */
function TimeOff({ t, lang, user }: { t: Dict; lang: Locale; user: User }) {
  const isOwner = user.role === "owner";
  const [periods, setPeriods] = useState<Period[]>([]);
  const [reload, setReload] = useState(0);
  const [open, setOpen] = useState(false);
  const [barberId, setBarberId] = useState(isOwner ? BARBERS[0].id : user.id);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [wholeDay, setWholeDay] = useState(true);
  const [timeFrom, setTimeFrom] = useState("14:00");
  const [timeTo, setTimeTo] = useState("16:00");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [conflicts, setConflicts] = useState<Booking[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/time-off")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && !cancelled && setPeriods(data.timeOff));
    return () => {
      cancelled = true;
    };
  }, [reload]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setConflicts([]);
    const res = await fetch("/api/admin/time-off", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        barberId, dateFrom, dateTo: dateTo || dateFrom, note,
        ...(wholeDay ? {} : { timeFrom, timeTo }),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setMessage({ ok: false, text: data.error ?? t.errGeneric });
    setMessage({ ok: true, text: t.timeOffSaved });
    setConflicts(data.conflicts ?? []);
    setOpen(false);
    setDateFrom(""); setDateTo(""); setNote("");
    setReload((n) => n + 1);
  }

  async function remove(id: number) {
    if (!confirm(t.confirmRemove)) return;
    await fetch(`/api/admin/time-off/${id}`, { method: "DELETE" });
    setReload((n) => n + 1);
  }

  const when = (p: Period) => {
    const days = p.date_from === p.date_to ? p.date_from : `${p.date_from} → ${p.date_to}`;
    return p.time_from ? `${days} · ${p.time_from}–${p.time_to}` : `${days} · ${t.wholeDay}`;
  };

  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">{t.timeOffTitle}</h2>
          <p className="mt-1 text-sm text-neutral-400">{t.timeOffText}</p>
        </div>
        {!open && (
          <button onClick={() => { setOpen(true); setMessage(undefined); setConflicts([]); }}
            className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-gold">
            + {t.addTimeOff}
          </button>
        )}
      </div>

      {message && <p className={`mt-4 text-sm ${message.ok ? "text-emerald-400" : "text-red-400"}`}>{message.text}</p>}

      {conflicts.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          <p>{t.conflictsWarning}</p>
          <ul className="mt-2 space-y-1">
            {conflicts.map((b) => (
              <li key={b.id}>• {b.date} {b.start_time} · {b.name} · {b.phone}</li>
            ))}
          </ul>
        </div>
      )}

      {open && (
        <form onSubmit={save} className="mt-6 grid gap-4 rounded-xl border border-line bg-panel p-4 sm:grid-cols-2">
          {isOwner && (
            <label className="block sm:col-span-2">
              <span className="text-sm text-neutral-400">{t.colBarber}</span>
              <select value={barberId} onChange={(e) => setBarberId(e.target.value)} className={`mt-1 ${input}`}>
                {BARBERS.map((b) => <option key={b.id} value={b.id}>{b.name[lang]}</option>)}
              </select>
            </label>
          )}
          <label className="block">
            <span className="text-sm text-neutral-400">{t.fromDate}</span>
            <input type="date" required value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); if (!dateTo || dateTo < e.target.value) setDateTo(e.target.value); }}
              className={`mt-1 ${input} [color-scheme:dark]`} />
          </label>
          <label className="block">
            <span className="text-sm text-neutral-400">{t.toDate}</span>
            <input type="date" required min={dateFrom} value={dateTo} onChange={(e) => setDateTo(e.target.value)}
              className={`mt-1 ${input} [color-scheme:dark]`} />
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input type="checkbox" checked={wholeDay} onChange={(e) => setWholeDay(e.target.checked)} className="h-4 w-4 accent-[#c9a45c]" />
            <span>{t.wholeDay}</span>
          </label>
          {!wholeDay && (
            <>
              <label className="block">
                <span className="text-sm text-neutral-400">{t.fromTime}</span>
                <select value={timeFrom} onChange={(e) => setTimeFrom(e.target.value)} className={`mt-1 ${input}`}>
                  {SLOT_TIMES.slice(0, -1).map((x) => <option key={x}>{x}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-neutral-400">{t.toTime}</span>
                <select value={timeTo} onChange={(e) => setTimeTo(e.target.value)} className={`mt-1 ${input}`}>
                  {SLOT_TIMES.slice(1).filter((x) => x > timeFrom).map((x) => <option key={x}>{x}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="block sm:col-span-2">
            <span className="text-sm text-neutral-400">{t.note}</span>
            <input value={note} maxLength={100} placeholder={t.notePlaceholder} onChange={(e) => setNote(e.target.value)} className={`mt-1 ${input}`} />
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <button className="rounded-full bg-gold px-6 py-2.5 font-medium text-ink hover:bg-gold-soft">{t.save}</button>
            <button type="button" onClick={() => setOpen(false)} className="px-3 text-sm text-neutral-400 hover:text-gold">✕</button>
          </div>
        </form>
      )}

      <div className="mt-6 space-y-2">
        {periods.length === 0 && !open && <p className="text-sm text-neutral-500">{t.noTimeOff}</p>}
        {periods.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-sm">
            <div>
              {isOwner && <span className="mr-2 font-medium text-gold">{getBarber(p.barber_id)?.name[lang]}</span>}
              <span>{when(p)}</span>
              {p.note && <span className="ml-2 text-neutral-500">· {p.note}</span>}
            </div>
            <button onClick={() => remove(p.id)} className="text-red-400 hover:text-red-300">{t.remove}</button>
          </div>
        ))}
      </div>
    </section>
  );
}
