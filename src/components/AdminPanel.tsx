"use client";

import { useCallback, useEffect, useState } from "react";
import { BARBERS, getBarber, getService } from "@/lib/data";
import { DICTS, type Locale } from "@/lib/i18n";

type Booking = {
  id: number; barber_id: string; service_id: string; date: string;
  start_time: string; duration: number; name: string; phone: string;
};

export default function AdminPanel({ lang }: { lang: Locale }) {
  const t = DICTS[lang];
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState<string>();

  const load = useCallback(async (pw: string) => {
    const res = await fetch("/api/admin/bookings", { headers: { "x-admin-password": pw } });
    if (!res.ok) {
      setError(t.wrongPassword);
      setAuthed(false);
      sessionStorage.removeItem("adminPw");
      return;
    }
    setError(undefined);
    setAuthed(true);
    sessionStorage.setItem("adminPw", pw);
    setBookings((await res.json()).bookings);
  }, [t]);

  useEffect(() => {
    const saved = sessionStorage.getItem("adminPw");
    if (saved) {
      setPassword(saved);
      load(saved);
    }
  }, [load]);

  async function cancel(id: number) {
    if (!confirm(t.confirmCancel)) return;
    await fetch(`/api/admin/bookings/${id}`, { method: "DELETE", headers: { "x-admin-password": password } });
    load(password);
  }

  if (!authed) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); load(password); }} className="mt-8 max-w-sm space-y-4">
        <input type="password" placeholder={t.adminPassword} value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-line bg-panel px-4 py-3 outline-none focus:border-gold" />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="w-full rounded-full bg-gold py-3 font-medium text-ink">{t.login}</button>
      </form>
    );
  }

  const shown = bookings.filter((b) => filter === "all" || b.barber_id === filter);

  return (
    <div className="mt-8">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {["all", ...BARBERS.map((b) => b.id)].map((id) => (
          <button key={id} onClick={() => setFilter(id)}
            className={`rounded-full border px-4 py-1.5 text-sm ${filter === id ? "border-gold bg-gold text-ink" : "border-line hover:border-gold/50"}`}>
            {id === "all" ? t.allBarbers : getBarber(id)?.name[lang]}
          </button>
        ))}
        <button onClick={() => load(password)} className="ml-auto text-sm text-neutral-400 hover:text-gold">{t.refresh}</button>
      </div>

      {shown.length === 0 ? (
        <p className="text-neutral-500">{t.noBookings}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-panel text-xs uppercase tracking-wider text-neutral-400">
              <tr><th className="p-3">{t.colDate}</th><th className="p-3">{t.colTime}</th><th className="p-3">{t.colClient}</th><th className="p-3">{t.colService}</th><th className="p-3">{t.colBarber}</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {shown.map((b) => (
                <tr key={b.id} className="border-t border-line">
                  <td className="p-3">{b.date}</td>
                  <td className="p-3">{b.start_time}</td>
                  <td className="p-3">{b.name}<div className="text-xs text-neutral-500">{b.phone}</div></td>
                  <td className="p-3">{getService(b.service_id)?.name[lang]}<div className="text-xs text-neutral-500">{b.duration} {t.min}</div></td>
                  <td className="p-3">{getBarber(b.barber_id)?.name[lang]}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => cancel(b.id)} className="text-red-400 hover:text-red-300">{t.cancel}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
