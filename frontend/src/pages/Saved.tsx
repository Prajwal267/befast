import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useFavorites } from "../favorites";
import ProviderCard from "../components/ProviderCard";

export default function Saved() {
  const [items, setItems] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  const { ids } = useFavorites();

  useEffect(() => { api("/favorites").then(setItems).catch((e) => setErr(e.message)); }, []);
  const visible = items?.filter((p) => ids.has(p.id));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Saved professionals</h1>
      {err && <p role="alert" className="mt-4 text-red-700">{err}</p>}
      {!items && !err && <div className="mt-6 space-y-4">{[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-ink/10" />)}</div>}
      {visible?.length === 0 && (
        <div className="panel mt-6 text-center">
          <p className="font-semibold">Nobody saved yet.</p>
          <p className="mt-1 text-sm text-ink/60">Tap the heart on a profile to keep them here for quick booking.</p>
          <Link to="/search" className="btn-primary mt-4">Find care</Link>
        </div>
      )}
      <div className="mt-6 space-y-4">{visible?.map((p) => <ProviderCard key={p.id} p={p} />)}</div>
    </div>
  );
}
