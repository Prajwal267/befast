import { useEffect, useMemo, useState } from "react";
import { api, ymd } from "../api";

interface Slot { startsAt: string; label: string; available: boolean }
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 14-day date strip plus time slots. A start time is only offered if `hours` consecutive free slots follow it. */
export default function SlotPicker({ providerId, workDays, hours, value, onChange }: {
  providerId: string; workDays: number[]; hours: number; value: string; onChange: (startIso: string, date: string) => void;
}) {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const [date, setDate] = useState(() => ymd(days.find((d) => workDays.includes(d.getDay())) ?? days[0]));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setSlots(null);
    setErr("");
    onChange("", date);
    api<Slot[]>(`/providers/${providerId}/slots?date=${date}`).then(setSlots).catch((e) => setErr(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerId, date]);

  const fits = (i: number) => {
    if (!slots) return false;
    const t0 = new Date(slots[i].startsAt).getTime();
    for (let k = 0; k < hours; k++) {
      const s = slots[i + k];
      if (!s || !s.available || new Date(s.startsAt).getTime() !== t0 + k * 3_600_000) return false;
    }
    return true;
  };

  // If the chosen duration no longer fits the chosen start, clear the selection
  useEffect(() => {
    if (!slots || !value) return;
    const i = slots.findIndex((s) => s.startsAt === value);
    if (i === -1 || !fits(i)) onChange("", date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours, slots]);

  const anyFits = slots?.some((_, i) => fits(i));

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Choose a date">
        {days.map((d) => {
          const key = ymd(d);
          const works = workDays.includes(d.getDay());
          const active = key === date;
          return (
            <button key={key} type="button" disabled={!works} aria-pressed={active} onClick={() => setDate(key)} title={works ? "" : "Not working this day"}
              className={`flex w-16 shrink-0 flex-col items-center rounded-lg border px-2 py-2 text-xs ${active ? "border-brand-700 bg-brand-700 text-white" : works ? "border-ink/15 bg-white hover:border-brand-600" : "cursor-not-allowed border-ink/10 bg-ink/5 text-ink/30"}`}>
              <span>{DOW[d.getDay()]}</span>
              <span className="text-lg font-bold leading-tight">{d.getDate()}</span>
              <span>{MON[d.getMonth()]}</span>
            </button>
          );
        })}
      </div>

      <p className="label mt-4">Start time</p>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      {!slots && !err && <div className="flex flex-wrap gap-2" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <span key={i} className="h-10 w-16 animate-pulse rounded-lg bg-ink/10" />)}</div>}
      {slots && !anyFits && <p className="text-sm text-ink/60">No {hours}-hour openings on this day. Try another date or a shorter visit.</p>}
      {slots && anyFits && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a start time">
          {slots.map((s, i) => (
            <button key={s.startsAt} type="button" disabled={!fits(i)} aria-pressed={value === s.startsAt} onClick={() => onChange(s.startsAt, date)}
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${value === s.startsAt ? "border-brand-700 bg-brand-700 text-white" : fits(i) ? "border-ink/15 bg-white hover:border-brand-600" : "cursor-not-allowed border-ink/10 bg-ink/5 text-ink/30 line-through"}`}>
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
