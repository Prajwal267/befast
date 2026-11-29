import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, fmtDateTime } from "../api";
import { useToast } from "../components/Toast";

type Tab = "pending" | "verified" | "enquiries";

export default function Admin() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = (["pending", "verified", "enquiries"].includes(params.get("tab") ?? "") ? params.get("tab") : "pending") as Tab;
  const [items, setItems] = useState<any[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    setItems(null);
    setErr("");
    const path = tab === "enquiries" ? "/admin/contact" : `/admin/providers?verified=${tab === "verified"}`;
    api(path).then(setItems).catch((e) => setErr(e.message));
  }, [tab]);
  useEffect(load, [load]);

  const toggle = async (id: string, verified: boolean) => {
    try { await api(`/admin/providers/${id}/verify`, { body: { verified } }); toast.show(verified ? "Professional verified" : "Listing removed"); load(); } catch (e: any) { toast.show(e.message, "error"); }
  };
  const handle = async (id: string, handled: boolean) => {
    try { await api(`/admin/contact/${id}/handled`, { body: { handled } }); load(); } catch (e: any) { toast.show(e.message, "error"); }
  };

  const tabBtn = (k: Tab, label: string) => <button className={tab === k ? "btn-primary" : "btn-ghost"} onClick={() => setParams({ tab: k })}>{label}</button>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Admin</h1>
      <p className="mt-2 text-sm text-ink/70">Check each registration number against the relevant council's public register before approving.</p>
      <div className="mt-5 flex flex-wrap gap-2">{tabBtn("pending", "Waiting for review")}{tabBtn("verified", "Verified")}{tabBtn("enquiries", "Website enquiries")}</div>
      {err && <p role="alert" className="mt-4 text-red-700">{err}</p>}
      {!items && !err && <div className="mt-6 space-y-3">{[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-ink/10" />)}</div>}
      {items?.length === 0 && <p className="panel mt-6 text-center text-ink/60">Nothing here.</p>}

      <div className="mt-6 space-y-3">
        {tab !== "enquiries" && items?.map((p) => (
          <div key={p.id} className="panel">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-bold">{p.user.name} <span className="chip ml-1">{p.user.role === "DOCTOR" ? "Doctor" : "Nurse"}</span></p>
                <p className="text-sm text-ink/70">{p.specialty}, {p.city}, {p.yearsExperience} yrs</p>
                <p className="text-sm">Registration no: <span className="font-mono">{p.licenseNumber}</span></p>
                <p className="text-sm text-ink/70">{p.qualifications.join(", ") || "No qualifications listed"}</p>
                <p className="text-sm text-ink/60">{p.user.email}{p.user.phone ? `, ${p.user.phone}` : ""}</p>
              </div>
              {tab === "pending" ? <button className="btn-primary" onClick={() => toggle(p.id, true)}>Verify</button> : <button className="btn-danger" onClick={() => toggle(p.id, false)}>Remove listing</button>}
            </div>
          </div>
        ))}
        {tab === "enquiries" && items?.map((m) => (
          <div key={m.id} className={`panel ${m.handledAt ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">{m.name} <span className="chip ml-1">{m.topic}</span></p>
                <p className="text-sm"><a className="text-primary-700 underline" href={`tel:${m.phone}`}>{m.phone}</a>{m.email && <> · <a className="text-primary-700 underline" href={`mailto:${m.email}`}>{m.email}</a></>}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-ink/80">{m.message}</p>
                <p className="mt-2 text-xs text-ink/50">{fmtDateTime(m.createdAt)}</p>
              </div>
              <button className={m.handledAt ? "btn-ghost" : "btn-primary"} onClick={() => handle(m.id, !m.handledAt)}>{m.handledAt ? "Reopen" : "Mark handled"}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
