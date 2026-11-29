// Client-side validators. The server re-validates everything; these just give instant feedback.
// Each returns an error message, or "" when the value is fine.

export const validators = {
  required: (label: string) => (v: string) => (v.trim() ? "" : `Enter ${label}`),
  name: (v: string) => (v.trim().length < 2 ? "Enter your full name" : ""),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Enter a valid email address"),
  phone: (v: string, required = false) =>
    !v.trim()
      ? required ? "Enter your mobile number" : ""
      : /^(\+91[\s-]?)?[6-9]\d{9}$/.test(v.trim()) ? "" : "Enter a valid 10-digit Indian mobile number",
  password: (v: string) =>
    v.length < 10 ? "Use at least 10 characters" : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Include at least one letter and one number" : "",
  number: (label: string, min: number, max: number) => (v: string) => {
    const n = Number(v);
    return v.trim() === "" || !Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max
      ? `${label} must be a whole number between ${min} and ${max}`
      : "";
  },
};

export function passwordStrength(v: string): { score: number; label: string } {
  let score = 0;
  if (v.length >= 10) score++;
  if (v.length >= 14) score++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
  if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) score++;
  if (!v) return { score: 0, label: "" };
  return { score, label: ["Too weak", "Weak", "Okay", "Good", "Strong"][score] };
}
