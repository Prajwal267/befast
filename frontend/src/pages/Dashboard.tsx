import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, downloadFile, fmtDateTime, rupees } from "../api";
import { isProvider, useAuth } from "../auth";
import Modal from "../components/Modal";
import SlotPicker from "../components/SlotPicker";
import { StarPicker } from "../components/Stars";
import { useToast } from "../components/Toast";
import { payForBooking } from "../lib/razorpay";

const STATUS: Record<string, string> = { PENDING: "Awaiting payment", CONFIRMED: "Confirmed", COMPLETED: "Completed", CANCELLED: "Cancelled" };
const hoursOf = (b: any) => Math.round((new Date(b.endsAt).getTime() - new Date(b.startsAt).getTime()) / 3_600_000);
const hoursUntil = (b: any) => (new Date(b.startsAt).getTime() - Date.now()) / 3_600_000;

const payLabel = (b: any) => {
  const p = b.payment;
  if (!p) return "";
  const amt = rupees(p.amount / 100);
  if (p.status === "REFUNDED") return `${amt} (refunded)`;
  if (p.method === "AT_VISIT") {
    if (p.status === "PAID") return `${amt} paid at visit${p.collectedVia ? ` (${p.collectedVia.toLowerCase()})` : ""}`;
    return b.status === "CANCELLED" ? amt : `${amt} due at visit`;
  }
  return amt;
};

function CompleteModal({ booking, onClose, onDone }: { booking: any; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const go = async (collected: "CASH" | "UPI" | "NONE") => {
    setBusy(collected);
    try { await api(`/bookings/${booking.id}/complete`, { body: { collected } }); toast.show("Visit marked as completed"); onDone(); }
    catch (e: any) { toast.show(e.message, "error"); setBusy(""); }
  };
  return (
    <Modal title="Visit completed" onClose={onClose}>
      <p className="text-sm text-ink/80">The patient owes <strong>{rupees(booking.payment.amount / 100)}</strong> for this visit. How did they pay you?</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <button className="btn-primary" disabled={!!busy} onClick={() => go("CASH")}>{busy === "CASH" ? "Saving…" : "Paid in cash"}</button>
        <button className="btn-primary" disabled={!!busy} onClick={() => go("UPI")}>{busy === "UPI" ? "Saving…" : "Paid by UPI"}</button>
      </div>
      <button className="btn-ghost mt-2 w-full" disabled={!!busy} onClick={() => go("NONE")}>Not collected yet</button>
      <p className="mt-3 text-xs text-ink/50">Only record a payment you actually received. The patient is notified either way.</p>
    </Modal>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return <div className="panel !p-4"><p className="text-sm text-ink/60">{label}</p><p className="mt-1 text-2xl font-extrabold">{value}</p></div>;
}

function ReviewForm({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await api("/reviews", { body: { bookingId, rating, comment: comment.trim() || undefined } }); toast.show("Thanks for your review"); onDone(); }
    catch (e: any) { toast.show(e.message, "error"); setBusy(false); }
  };
  return (
    <div className="mt-3 rounded-lg bg-brand-50 p-3">
      <p className="text-sm font-semibold">How was your visit?</p>
      <StarPicker value={rating} onChange={setRating} />
      <textarea className="input mt-2" rows={2} maxLength={1000} placeholder="Share a few words (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-primary mt-2" disabled={busy} onClick={submit}>{busy ? "Sending…" : "Submit review"}</button>
    </div>
  );
}

function RescheduleModal({ booking, onClose, onDone }: { booking: any; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [workDays, setWorkDays] = useState<number[] | null>(null);
  const [start, setStart] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api(`/providers/${booking.provider.id}`).then((p) => setWorkDays([...new Set<number>(p.availability.map((a: any) => a.dayOfWeek))])).catch((e) => setErr(e.message));
  }, [booking.provider.id]);

  const confirm = async () => {
    setBusy(true); setErr("");
    try { await api(`/bookings/${booking.id}/reschedule`, { body: { startsAt: start } }); toast.show("Visit rescheduled"); onDone(); }
    catch (e: any) { setErr(e.message); setBusy(false); }
  };

  return (
    <Modal title="Reschedule visit" onClose={onClose}>
      <p className="mb-4 text-sm text-ink/70">Currently {fmtDateTime(booking.startsAt)}. Same {hoursOf(booking)}-hour duration, no extra charge.</p>
      {workDays ? <SlotPicker providerId={booking.provider.id} workDays={workDays} hours={hoursOf(booking)} value={start} onChange={(iso) => setStart(iso)} /> : <p className="text-sm text-ink/60">{err || "Loading…"}</p>}
      {err && workDays && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Keep current time</button>
        <button className="btn-primary" disabled={!start || busy} onClick={confirm}>{busy ? "Saving…" : "Confirm new time"}</button>
      </div>
    </Modal>
  );
}

function CancelModal({ booking, byProvider, onClose, onDone }: { booking: any; byProvider: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const paid = booking.payment?.status === "PAID";
  const pct = !paid ? 0 : byProvider || hoursUntil(booking) >= 24 ? 100 : hoursUntil(booking) >= 0 ? 50 : 0;
  const amount = booking.payment ? (booking.payment.amount / 100) * (pct / 100) : 0;
  const go = async () => {
    setBusy(true);
    try { await api(`/bookings/${booking.id}/cancel`, { method: "POST" }); toast.show("Visit cancelled"); onDone(); }
    catch (e: any) { toast.show(e.message, "error"); setBusy(false); }
  };
  return (
    <Modal title="Cancel this visit?" onClose={onClose}>
      <p className="text-sm text-ink/80">{fmtDateTime(booking.startsAt)}, {hoursOf(booking)} hr</p>
      <p className="mt-3 rounded-lg bg-brand-50 p-3 text-sm">
        {!paid ? "You haven't been charged, so nothing will be refunded."
          : pct === 100 ? `You'll get a full refund of ${rupees(amount)}.`
          : pct === 50 ? `This is within 24 hours of the visit, so you'll get a 50% refund of ${rupees(amount)}.`
          : "This visit has already started, so no refund applies."}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Keep visit</button>
        <button className="btn-danger" disabled={busy} onClick={go}>{busy ? "Cancelling…" : "Cancel visit"}</button>
      </div>
    </Modal>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [items, setItems] = useState<any[] | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"upcoming" | "past" | "all">("upcoming");
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [resched, setResched] = useState<any>(null);
  const [cancelling, setCancelling] = useState<any>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<any>(null);

  const load = useCallback(() => {
    api("/stats").then(setStats).catch(() => {});
    if (user?.role === "ADMIN") return;
    api("/bookings").then(setItems).catch((e) => setErr(e.message));
  }, [user]);
  useEffect(load, [load]);
  useEffect(() => { if (params.get("paid")) toast.show("Payment received. Your visit is confirmed."); /* eslint-disable-next-line */ }, []);

  if (!user) return null;

  if (user.role === "ADMIN") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <h1 className="text-3xl font-bold">Admin</h1>
        {stats && <div className="mt-6 grid gap-3 sm:grid-cols-3"><Tile label="Waiting for verification" value={stats.pending} /><Tile label="Users" value={stats.users} /><Tile label="Completed visits" value={stats.completed} /></div>}
        <Link to="/admin" className="btn-primary mt-6">Review pending professionals</Link>
      </div>
    );
  }

  const provider = isProvider(user);
  const done = () => { setResched(null); setCancelling(null); setCompleting(null); load(); };
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.show(ok); load(); } catch (e: any) { toast.show(e.message, "error"); }
  };
  const pay = async (b: any) => {
    setPayingId(b.id);
    try { const r = await payForBooking(b.id, user); toast.show(r.status === "REFUNDED" ? "That slot was taken, so your payment was refunded." : "Payment received. Your visit is confirmed.", r.status === "REFUNDED" ? "error" : "success"); load(); }
    catch (e: any) { toast.show(e.message, "error"); }
    setPayingId(null);
  };

  const upcoming = items?.filter((b) => b.status === "PENDING" || b.status === "CONFIRMED") ?? [];
  const past = items?.filter((b) => b.status === "COMPLETED" || b.status === "CANCELLED") ?? [];
  const shown = tab === "upcoming" ? upcoming : tab === "past" ? past : items ?? [];

  const card = (b: any) => {
    const other = provider ? b.patient.user : b.provider.user;
    const unpaid = b.payment?.status === "UNPAID" && b.status === "PENDING";
    const canResched = !provider && b.status === "CONFIRMED" && hoursUntil(b) >= 24;
    return (
      <div key={b.id} className="panel">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-bold">{other.name}</p>
            <p className="text-sm text-ink/70">{fmtDateTime(b.startsAt)}, {hoursOf(b)} hr</p>
            <p className="text-sm text-ink/60">{b.address}</p>
          </div>
          <div className="text-right">
            <span className={`chip ${b.status === "CANCELLED" ? "!bg-red-50 !text-red-700" : ""}`}>{STATUS[b.status]}</span>
            {b.payment && <p className="mt-1 text-sm">{payLabel(b)}</p>}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {!provider && unpaid && <button className="btn-primary" disabled={payingId === b.id} onClick={() => pay(b)}>{payingId === b.id ? "Opening…" : "Complete payment"}</button>}
          {b.status === "CONFIRMED" && <button className="btn-ghost" onClick={() => act(() => downloadFile(`/bookings/${b.id}/calendar`, "befast-visit.ics"), "Calendar file downloaded")}>Add to calendar</button>}
          {canResched && <button className="btn-ghost" onClick={() => setResched(b)}>Reschedule</button>}
          {provider && b.status === "CONFIRMED" && new Date(b.startsAt) <= new Date() && <button className="btn-sun" onClick={() => (b.payment?.method === "AT_VISIT" && b.payment.status === "UNPAID" ? setCompleting(b) : act(() => api(`/bookings/${b.id}/complete`, { method: "POST" }), "Visit marked as completed"))}>Mark completed</button>}
          {!provider && b.status === "COMPLETED" && !b.review && <button className="btn-ghost" onClick={() => setReviewing(reviewing === b.id ? null : b.id)}>Leave a review</button>}
          {b.status !== "CANCELLED" && <Link to={`/messages/${other.id}`} className="btn-ghost">Message</Link>}
          {(b.status === "CONFIRMED" || b.status === "PENDING") && <button className="btn-danger" onClick={() => setCancelling(b)}>Cancel</button>}
        </div>
        {reviewing === b.id && <ReviewForm bookingId={b.id} onDone={() => { setReviewing(null); load(); }} />}
      </div>
    );
  };

  const tabBtn = (k: typeof tab, label: string, n: number) => (
    <button role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${tab === k ? "bg-white shadow-sm" : "text-ink/60"}`}>{label} <span className="text-ink/40">{n}</span></button>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">{provider ? "Your bookings" : `Hello, ${user.name.split(" ")[0]}`}</h1>
      {provider && user.provider && !user.provider.verified && (
        <p className="mt-4 rounded-lg bg-sun/20 p-3 text-sm">Your profile is waiting for verification. Patients can't see you until our team approves your registration. <Link to="/profile" className="font-semibold underline">Check your profile and hours</Link>.</p>
      )}

      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {provider ? (<>
            <Tile label="Upcoming visits" value={stats.upcoming} /><Tile label="Completed" value={stats.completed} />
            <Tile label="Earned" value={rupees(stats.earned)} /><Tile label="Rating" value={stats.ratingCount ? `${stats.ratingAvg.toFixed(1)} ★` : "New"} />
          </>) : (<>
            <Tile label="Upcoming visits" value={stats.upcoming} /><Tile label="Completed" value={stats.completed} />
            <Tile label="Spent" value={rupees(stats.spent)} /><Tile label="Saved" value={stats.saved} />
          </>)}
        </div>
      )}

      {err && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}

      <div role="tablist" className="mt-8 inline-flex gap-1 rounded-lg bg-brand-50 p-1">{tabBtn("upcoming", "Upcoming", upcoming.length)}{tabBtn("past", "Past", past.length)}{tabBtn("all", "All", items?.length ?? 0)}</div>
      {!items && !err && <div className="mt-4 space-y-3">{[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-ink/10" />)}</div>}
      <div className="mt-4 space-y-3">
        {items && shown.length === 0 && (
          <div className="panel text-center">
            <p className="font-semibold">{tab === "past" ? "No past visits yet." : provider ? "No visits here yet." : "No visits booked yet."}</p>
            {!provider && <Link to="/search" className="btn-primary mt-3">Find a nurse or doctor</Link>}
          </div>
        )}
        {shown.map(card)}
      </div>

      {completing && <CompleteModal booking={completing} onClose={() => setCompleting(null)} onDone={done} />}
      {resched && <RescheduleModal booking={resched} onClose={() => setResched(null)} onDone={done} />}
      {cancelling && <CancelModal booking={cancelling} byProvider={provider} onClose={() => setCancelling(null)} onDone={done} />}
    </div>
  );
}
