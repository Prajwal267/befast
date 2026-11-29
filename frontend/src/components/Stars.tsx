export default function Stars({ value, count }: { value: number; count?: number }) {
  if (!count) return <span className="text-sm text-ink/50">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`${value} out of 5 stars`}>
      <span className="text-sun" aria-hidden>★</span>
      <span className="font-semibold">{value.toFixed(1)}</span>
      <span className="text-ink/50">({count})</span>
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          className={`text-2xl ${n <= value ? "text-sun" : "text-ink/20"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
