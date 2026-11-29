import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import ProviderCard from "../components/ProviderCard";

const QUICK = ["Elderly care", "Post-surgery", "Pediatrics", "Physician", "Wound care", "Physiotherapy"];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<{ items: any[]; total: number; pages: number } | null>(null);
  const [err, setErr] = useState("");
  const get = (k: string) => params.get(k) ?? "";
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    v ? p.set(k, v) : p.delete(k);
    p.delete("page");
    setParams(p, { replace: true });
  };

  useEffect(() => {
    setErr("");
    const t = setTimeout(() => {
      api(`/providers?${params.toString()}`).then(setData).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [params]);

  const page = Number(get("page")) || 1;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Find care at home</h1>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Popular specialties">
        {QUICK.map((q) => (
          <button key={q} type="button" aria-pressed={get("specialty").toLowerCase() === q.toLowerCase()} onClick={() => set("specialty", get("specialty").toLowerCase() === q.toLowerCase() ? "" : q)}
            className={`rounded-full border px-3 py-1.5 text-sm ${get("specialty").toLowerCase() === q.toLowerCase() ? "border-brand-700 bg-brand-700 text-white" : "border-ink/15 bg-white hover:border-brand-600"}`}>{q}</button>
        ))}
      </div>
      <div className="mt-6 grid gap-8 md:grid-cols-[260px_1fr]">
        <aside className="panel h-fit space-y-4">
          <div>
            <label className="label" htmlFor="f-type">Professional</label>
            <select id="f-type" className="input" value={get("type")} onChange={(e) => set("type", e.target.value)}>
              <option value="">Nurses and doctors</option>
              <option value="NURSE">Nurses</option>
              <option value="DOCTOR">Doctors</option>
            </select>
          </div>
          <div><label className="label" htmlFor="f-spec">Specialty</label><input id="f-spec" className="input" placeholder="e.g. pediatrics" value={get("specialty")} onChange={(e) => set("specialty", e.target.value)} /></div>
          <div><label className="label" htmlFor="f-city">City</label><input id="f-city" className="input" value={get("city")} onChange={(e) => set("city", e.target.value)} /></div>
          <div><label className="label" htmlFor="f-date">Available on</label><input id="f-date" type="date" className="input" min={new Date().toISOString().slice(0, 10)} value={get("date")} onChange={(e) => set("date", e.target.value)} /></div>
          <div>
            <label className="label" htmlFor="f-rating">Minimum rating</label>
            <select id="f-rating" className="input" value={get("minRating")} onChange={(e) => set("minRating", e.target.value)}>
              <option value="">Any</option><option value="3">3 stars and up</option><option value="4">4 stars and up</option><option value="4.5">4.5 stars and up</option>
            </select>
          </div>
          <div><label className="label" htmlFor="f-rate">Max rate per hour (₹)</label><input id="f-rate" type="number" min={0} className="input" value={get("maxRate")} onChange={(e) => set("maxRate", e.target.value)} /></div>
          <div>
            <label className="label" htmlFor="f-sort">Sort by</label>
            <select id="f-sort" className="input" value={get("sort")} onChange={(e) => set("sort", e.target.value)}>
              <option value="">Top rated</option><option value="price">Lowest price</option><option value="experience">Most experienced</option>
            </select>
          </div>
          <button className="btn-ghost w-full" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
        </aside>

        <section aria-live="polite">
          {err && <p role="alert" className="text-red-700">{err}</p>}
          {!data && !err && <div className="space-y-4" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-ink/10" />)}</div>}
          {data && <p className="mb-4 text-sm text-ink/60">{data.total} professional{data.total === 1 ? "" : "s"} found</p>}
          {data && data.items.length === 0 && (
            <div className="panel text-center">
              <p className="font-semibold">No one matches those filters yet.</p>
              <p className="mt-1 text-sm text-ink/60">Try a different date, remove the rating filter, or search a nearby city.</p>
            </div>
          )}
          <div className="space-y-4">{data?.items.map((p) => <ProviderCard key={p.id} p={p} />)}</div>
          {data && data.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <button className="btn-ghost" disabled={page <= 1} onClick={() => { const p = new URLSearchParams(params); p.set("page", String(page - 1)); setParams(p); }}>Previous</button>
              <span className="text-sm">Page {page} of {data.pages}</span>
              <button className="btn-ghost" disabled={page >= data.pages} onClick={() => { const p = new URLSearchParams(params); p.set("page", String(page + 1)); setParams(p); }}>Next</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
