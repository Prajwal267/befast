import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, fmtDateTime, rupees } from "../api";
import { useAuth } from "../auth";
import Field from "../components/Field";
import SlotPicker from "../components/SlotPicker";
import { useToast } from "../components/Toast";
import { payForBooking } from "../lib/razorpay";

export default function Book() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [p, setP] = useState<any>(null);
  const [hours, setHours] = useState(1);
  const [start, setStart] = useState("");
  const [address, setAddress] = useState(user?.patient?.address ?? "");
  const [notes, setNotes] = useState("");
  const [touched, setTouched] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null); // booking created but payment not finished
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<"ONLINE" | "AT_VISIT">("ONLINE");
  const [cfg, setCfg] = useState({ payAtVisit: true, razorpayEnabled: true });

  useEffect(() => { api(`/providers/${id}`).then(setP).catch((e) => setErr(e.message)); }, [id]);
  useEffect(() => {
    api<{ payAtVisit: boolean; razorpayEnabled: boolean }>("/config").then((c) => {
      setCfg(c);
      if (!c.razorpayEnabled && c.payAtVisit) setMethod("AT_VISIT");
    }).catch(() => {});
  }, []);

  if (!p) return <p className="p-10 text-center text-ink/60">{err || "Loading…"}</p>;

  const addrErr = touched && address.trim().length < 8 ? "Enter the full address (house, street, area)" : "";
  const ready = !!start && address.trim().length >= 8;
  const total = p.hourlyRate * hours;
  const workDays: number[] = [...new Set<number>(p.availability.map((a: any) => a.dayOfWeek))];

  const pay = async () => {
    if (!user) return;
    setTouched(true);
    if (!ready) return;
    setBusy(true);
    setErr("");
    try {
      let bookingId = pendingId;
      if (!bookingId) {
        const booking = await api<{ id: string }>("/bookings", { body: { providerId: p.id, startsAt: start, hours, address: address.trim(), notes: notes.trim() || undefined, paymentMethod: method } });
        bookingId = booking.id;
        if (method === "AT_VISIT") {
          toast.show("Visit confirmed. Pay the professional in cash or UPI at the visit.");
          nav("/dashboard", { replace: true });
          return;
        }
        setPendingId(bookingId);
      }
      const r = await payForBooking(bookingId, user);
      if (r.status === "REFUNDED") throw new Error("That slot was taken while you paid, so you've been refunded. Please pick another time.");
      toast.show("Payment received. Your visit is confirmed.");
      nav("/dashboard?paid=1", { replace: true });
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link to={`/providers/${p.id}`} className="text-sm text-brand-700 underline">Back to profile</Link>
      <h1 className="mt-2 text-3xl font-bold">Book {p.user.name}</h1>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="panel space-y-6">
          <Field id="b-hours" label="How long?">
            <div className="flex gap-2" role="group" aria-label="Duration">
              {[1, 2, 3, 4].map((h) => (
                <button key={h} type="button" disabled={!!pendingId} aria-pressed={hours === h} onClick={() => setHours(h)}
                  className={`rounded-lg border px-4 py-2 text-sm font-semibold ${hours === h ? "border-brand-700 bg-brand-700 text-white" : "border-ink/15 bg-white hover:border-brand-600"} disabled:opacity-50`}>{h} hr</button>
              ))}
            </div>
          </Field>

          <div>
            <p className="label">When?</p>
            {pendingId ? <p className="text-sm text-ink/70">Your slot is held for {fmtDateTime(start)}. Finish the payment to confirm it.</p>
              : <SlotPicker providerId={p.id} workDays={workDays} hours={hours} value={start} onChange={(iso) => setStart(iso)} />}
          </div>

          <Field id="b-addr" label="Address for the visit" error={addrErr}>
            <textarea id="b-addr" rows={2} className="input" value={address} disabled={!!pendingId} onChange={(e) => setAddress(e.target.value)} onBlur={() => setTouched(true)} aria-invalid={!!addrErr} />
          </Field>
          <Field id="b-notes" label="Notes for your professional (optional)" hint={`${notes.length}/500. Keep it brief; you can share more by message after booking.`}>
            <textarea id="b-notes" rows={2} maxLength={500} className="input" value={notes} disabled={!!pendingId} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        <aside className="h-fit rounded-xl border border-ink/10 bg-white p-5 md:sticky md:top-20">
          <h2 className="text-lg font-bold">Your booking</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink/60">Professional</dt><dd className="font-medium">{p.user.name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink/60">Time</dt><dd className="text-right font-medium">{start ? fmtDateTime(start) : "Not chosen yet"}</dd></div>
            <div className="flex justify-between"><dt className="text-ink/60">Duration</dt><dd className="font-medium">{hours} hour{hours > 1 ? "s" : ""}</dd></div>
            <div className="flex justify-between"><dt className="text-ink/60">Rate</dt><dd className="font-medium">{rupees(p.hourlyRate)}/hr</dd></div>
          </dl>
          {!pendingId && (cfg.payAtVisit || cfg.razorpayEnabled) && (
            <fieldset className="mt-4 space-y-2">
              <legend className="label">How would you like to pay?</legend>
              {cfg.razorpayEnabled && (
                <label className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${method === "ONLINE" ? "border-primary-600 bg-primary-50" : "border-ink/15"}`}>
                  <input type="radio" name="pay-method" className="mt-1" checked={method === "ONLINE"} onChange={() => setMethod("ONLINE")} />
                  <span><span className="block font-semibold">Pay online now</span><span className="text-ink/60">UPI, card or netbanking. Confirmed instantly.</span></span>
                </label>
              )}
              {cfg.payAtVisit && (
                <label className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${method === "AT_VISIT" ? "border-primary-600 bg-primary-50" : "border-ink/15"}`}>
                  <input type="radio" name="pay-method" className="mt-1" checked={method === "AT_VISIT"} onChange={() => setMethod("AT_VISIT")} />
                  <span><span className="block font-semibold">Pay at the visit</span><span className="text-ink/60">Pay the professional in cash or UPI when they arrive. Confirmed instantly, nothing to pay now.</span></span>
                </label>
              )}
            </fieldset>
          )}
          {!cfg.payAtVisit && !cfg.razorpayEnabled && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Booking is temporarily unavailable. Please call us.</p>}
          <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4"><span className="text-ink/60">Total</span><span className="text-2xl font-extrabold">{rupees(total)}</span></div>
          <button className="btn-primary mt-4 w-full" disabled={busy || (!ready && !pendingId) || (!cfg.payAtVisit && !cfg.razorpayEnabled)} onClick={pay}>{busy ? "Processing…" : pendingId ? "Retry payment" : method === "AT_VISIT" ? "Confirm booking" : `Pay ${rupees(total)} and confirm`}</button>
          {!ready && !pendingId && <p className="mt-2 text-xs text-ink/50">{!start ? "Choose a date and start time." : "Enter the visit address."}</p>}
          {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <p className="mt-3 text-xs text-ink/50">{method === "AT_VISIT" ? "Pay the professional directly at the visit; no online payment is taken. You can cancel or reschedule from your dashboard." : "Secure payment by Razorpay. Free cancellation 24 hours or more before the visit; 50% refund after that."} You can reschedule up to 24 hours ahead.</p>
        </aside>
      </div>
    </div>
  );
}
