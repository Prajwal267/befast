import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { useFavorites } from "../favorites";

export default function FavButton({ providerId, label = false }: { providerId: string; label?: boolean }) {
  const { user } = useAuth();
  const { ids, toggle } = useFavorites();
  const nav = useNavigate();
  const loc = useLocation();
  if (user && user.role !== "PATIENT") return null;
  const on = ids.has(providerId);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? "Remove from saved" : "Save professional"}
      onClick={() => (user ? toggle(providerId) : nav("/login", { state: { from: loc.pathname } }))}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${on ? "border-red-200 bg-red-50 text-red-700" : "border-ink/15 bg-white text-ink/70 hover:border-red-200 hover:text-red-700"}`}>
      <span aria-hidden>{on ? "♥" : "♡"}</span>
      {label && <span>{on ? "Saved" : "Save"}</span>}
    </button>
  );
}
