import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, rupees } from "../api";
import { useAuth } from "../auth";
import Stars from "../components/Stars";
import FavButton from "../components/FavButton";
import { useToast } from "../components/Toast";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function Provider() {
  const { id } = useParams();
  const { user } = useAuth();
  const [p, setP] = useState<any>(null);
  const [err, setErr] = useState("");
  const toast = useToast();

  useEffect(() => {
    api(`/providers/${id}`).then(setP).catch((e) => setErr(e.message));
  }, [id]);

  if (err) return <p className="p-10 text-center text-red-700">{err}</p>;
  if (!p) return <p className="p-10 text-center text-ink/60">Loading…</p>;

  const canBook = !user || user.role === "PATIENT";
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1fr_320px]">
      <div>
        <p className="text-sm font-medium text-brand-700">{p.user.role === "DOCTOR" ? "Doctor" : "Nurse"}, verified registration</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-extrabold">{p.user.name}</h1>
          <div className="flex gap-2">
            <FavButton providerId={p.id} label />
            <button type="button" className="inline-flex items-center rounded-full border border-ink/15 bg-white px-3 py-1.5 text-sm font-medium text-ink/70 hover:border-brand-600"
              onClick={async () => { const url = window.location.href; try { if (navigator.share) await navigator.share({ title: p.user.name, url }); else { await navigator.clipboard.writeText(url); toast.show("Profile link copied"); } } catch { /* cancelled */ } }}>Share</button>
          </div>
        </div>
        <p className="mt-1 text-lg text-ink/70">{p.specialty} in {p.city}</p>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm"><Stars value={p.ratingAvg} count={p.ratingCount} /><span>{p.yearsExperience} years of experience</span></div>

        {p.bio && <p className="mt-6 max-w-prose text-ink/80">{p.bio}</p>}

        <h2 className="mt-8 text-xl font-bold">Qualifications</h2>
        <div className="mt-2 flex flex-wrap gap-2">{p.qualifications.length ? p.qualifications.map((q: string) => <span key={q} className="chip">{q}</span>) : <span className="text-sm text-ink/60">None listed</span>}</div>

        <h2 className="mt-8 text-xl font-bold">Weekly availability</h2>
        <ul className="mt-2 divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white">
          {DAYS.map((d, i) => {
            const slots = p.availability.filter((a: any) => a.dayOfWeek === i);
            return <li key={d} className="flex justify-between px-4 py-2 text-sm"><span>{d}</span><span className={slots.length ? "font-medium" : "text-ink/40"}>{slots.length ? slots.map((s: any) => `${s.startTime} to ${s.endTime}`).join(", ") : "Not available"}</span></li>;
          })}
        </ul>

        <h2 className="mt-8 text-xl font-bold">Reviews</h2>
        {p.reviews.length === 0 && <p className="mt-2 text-sm text-ink/60">No reviews yet. Reviews appear after completed visits.</p>}
        <div className="mt-3 space-y-3">
          {p.reviews.map((r: any) => (
            <div key={r.id} className="panel">
              <div className="flex items-center justify-between"><Stars value={r.rating} count={1} /><span className="text-xs text-ink/50">{new Date(r.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span></div>
              {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
              <p className="mt-1 text-xs text-ink/50">{r.authorName}</p>
            </div>
          ))}
        </div>
      </div>

      <aside className="h-fit rounded-xl border border-ink/10 bg-white p-5 md:sticky md:top-20">
        <p className="text-3xl font-extrabold text-brand-800">{rupees(p.hourlyRate)}<span className="text-sm font-normal text-ink/50"> per hour</span></p>
        <p className="mt-2 text-sm text-ink/70">Choose a time, pay online, and the visit is confirmed instantly.</p>
        {canBook ? (
          <Link to={`/book/${p.id}`} className="btn-primary mt-4 w-full">Book a visit</Link>
        ) : (
          <p className="mt-4 rounded-lg bg-brand-50 p-3 text-sm">Only patient accounts can book visits.</p>
        )}
      </aside>
    </div>
  );
}
