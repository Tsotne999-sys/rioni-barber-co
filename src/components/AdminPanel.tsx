"use client";

import { useCallback, useEffect, useState } from "react";
import { BARBERS, getBarber, getService } from "@/lib/data";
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
