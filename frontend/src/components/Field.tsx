import { ReactNode } from "react";

export default function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-red-700">{error}</p> : hint ? <p className="mt-1 text-xs text-ink/50">{hint}</p> : null}
    </div>
  );
}

export function StrengthMeter({ score, label }: { score: number; label: string }) {
  if (!label) return null;
  const colors = ["bg-red-500", "bg-red-400", "bg-sun", "bg-brand-500", "bg-brand-700"];
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(score, 1) ? colors[score] : "bg-ink/10"}`} />)}</div>
      <p className="mt-1 text-xs text-ink/60">Password strength: {label}</p>
    </div>
  );
}
