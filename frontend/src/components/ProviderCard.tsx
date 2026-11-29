import { Link } from "react-router-dom";
import { rupees } from "../api";
import FavButton from "./FavButton";
import Stars from "./Stars";

export default function ProviderCard({ p }: { p: any }) {
  const initials = p.user.name.replace(/^Dr\.?\s*/i, "").split(" ").map((s: string) => s[0]).slice(0, 2).join("");
  return (
    <div className="panel relative transition hover:border-brand-600">
      <Link to={`/providers/${p.id}`} className="flex gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-700 font-display text-lg font-bold text-white" aria-hidden>{initials}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-lg font-bold">{p.user.name}</h3>
            <span className="shrink-0 font-semibold text-brand-800">{rupees(p.hourlyRate)}<span className="text-xs font-normal text-ink/50">/hr</span></span>
          </div>
          <p className="text-sm text-ink/70">{p.user.role === "DOCTOR" ? "Doctor" : "Nurse"}, {p.specialty}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pr-20 text-sm text-ink/70">
            <Stars value={p.ratingAvg} count={p.ratingCount} />
            <span>{p.yearsExperience} yrs experience</span>
            <span>{p.city}</span>
          </div>
        </div>
      </Link>
      <div className="absolute bottom-4 right-4"><FavButton providerId={p.id} /></div>
    </div>
  );
}
