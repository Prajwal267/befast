import { useEffect, useState } from "react";
import { api, fmtDateTime } from "../api";

export default function Notifications() {
  const [items, setItems] = useState<any[] | null>(null);
  const load = () => api("/notifications").then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Alerts</h1>
        <button className="btn-ghost" onClick={() => api("/notifications/read-all", { method: "POST" }).then(load)}>Mark all as read</button>
      </div>
      {!items && <p className="mt-6 text-ink/60">Loading…</p>}
      {items?.length === 0 && <p className="panel mt-6 text-center text-ink/60">You're all caught up. Booking and payment updates will show up here.</p>}
      <ul className="mt-6 space-y-3">
        {items?.map((n) => (
          <li key={n.id} className={`panel ${n.readAt ? "" : "border-brand-600"}`}>
            <p className="font-semibold">{n.type}</p>
            <p className="text-sm text-ink/80">{n.body}</p>
            <p className="mt-1 text-xs text-ink/50">{fmtDateTime(n.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
