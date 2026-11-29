import { useEffect, useState } from "react";
import { api } from "../api";
import { isProvider, useAuth } from "../auth";
import Field, { StrengthMeter } from "../components/Field";
import { useToast } from "../components/Toast";
import { passwordStrength, validators } from "../lib/validate";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
interface Slot { dayOfWeek: number; startTime: string; endTime: string }

function ChangePassword() {
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const nextErr = next ? validators.password(next) : "";
  const submit = async () => {
    if (!cur || !next || validators.password(next)) return setErr("Enter your current password and a valid new one.");
    setBusy(true); setErr("");
    try { await api("/me/password", { body: { currentPassword: cur, newPassword: next } }); toast.show("Password changed"); setCur(""); setNext(""); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <div className="panel mt-6 space-y-4">
      <h2 className="text-lg font-bold">Change password</h2>
      <Field id="cp-cur" label="Current password"><input id="cp-cur" type="password" className="input" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></Field>
      <Field id="cp-new" label="New password" error={nextErr}><input id="cp-new" type="password" className="input" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /><StrengthMeter {...passwordStrength(next)} /></Field>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn-ghost" disabled={busy} onClick={submit}>{busy ? "Saving…" : "Update password"}</button>
    </div>
  );
}

export default function Profile() {
  const { user, refresh } = useAuth();
  const provider = isProvider(user);
  const [f, setF] = useState({ name: "", phone: "", city: "", address: "", specialty: "", bio: "", yearsExperience: "0", hourlyRate: "0", qualifications: "" });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    const p = user.provider;
    setF({
      name: user.name, phone: user.phone ?? "",
      city: (provider ? p?.city : user.patient?.city) ?? "", address: user.patient?.address ?? "",
      specialty: p?.specialty ?? "", bio: p?.bio ?? "", yearsExperience: String(p?.yearsExperience ?? 0),
      hourlyRate: String(p?.hourlyRate ?? 0), qualifications: (p?.qualifications ?? []).join(", "),
    });
    setSlots((p?.availability ?? []).map((a: Slot) => ({ dayOfWeek: a.dayOfWeek, startTime: a.startTime, endTime: a.endTime })));
  }, [user, provider]);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    setMsg(""); setErr("");
    const problem =
      validators.name(f.name) || validators.phone(f.phone) ||
      (provider && (validators.number("Experience", 0, 60)(f.yearsExperience) || validators.number("Hourly rate", 100, 50000)(f.hourlyRate))) ||
      (provider && slots.find((s) => s.startTime >= s.endTime) ? "Each availability window must end after it starts" : "");
    if (problem) { setErr(problem); return; }
    try {
      const body: Record<string, unknown> = { name: f.name, phone: f.phone || null, city: f.city };
      if (provider) Object.assign(body, { specialty: f.specialty, bio: f.bio || null, yearsExperience: Number(f.yearsExperience), hourlyRate: Number(f.hourlyRate), qualifications: f.qualifications.split(",").map((s) => s.trim()).filter(Boolean) });
      else body.address = f.address;
      await api("/me", { method: "PUT", body });
      if (provider) await api("/me/availability", { method: "PUT", body: { slots } });
      await refresh();
      setMsg("Profile saved.");
    } catch (e: any) { setErr(e.message); }
  };

  const upd = (i: number, patch: Partial<Slot>) => setSlots(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  if (!user) return null;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">Your profile</h1>
      {provider && <p className="mt-2 text-sm">{user.provider?.verified ? "Verified. You appear in search." : "Waiting for verification. You'll appear in search once approved."}</p>}
      <div className="panel mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="p-name">Full name</label><input id="p-name" className="input" value={f.name} onChange={set("name")} /></div>
          <div><label className="label" htmlFor="p-phone">Mobile number</label><input id="p-phone" className="input" value={f.phone} onChange={set("phone")} /></div>
          <div><label className="label" htmlFor="p-city">City</label><input id="p-city" className="input" value={f.city} onChange={set("city")} /></div>
          <div><label className="label" htmlFor="p-email">Email</label><input id="p-email" className="input bg-ink/5" value={user.email} disabled /></div>
        </div>
        {!provider && <div><label className="label" htmlFor="p-addr">Home address for visits</label><textarea id="p-addr" rows={2} className="input" value={f.address} onChange={set("address")} /></div>}
        {provider && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className="label" htmlFor="p-spec">Specialty</label><input id="p-spec" className="input" value={f.specialty} onChange={set("specialty")} /></div>
              <div><label className="label" htmlFor="p-yrs">Years of experience</label><input id="p-yrs" type="number" min={0} className="input" value={f.yearsExperience} onChange={set("yearsExperience")} /></div>
              <div><label className="label" htmlFor="p-rate">Hourly rate (₹)</label><input id="p-rate" type="number" min={100} className="input" value={f.hourlyRate} onChange={set("hourlyRate")} /></div>
            </div>
            <div><label className="label" htmlFor="p-q">Qualifications (comma separated)</label><input id="p-q" className="input" value={f.qualifications} onChange={set("qualifications")} /></div>
            <div><label className="label" htmlFor="p-bio">About you</label><textarea id="p-bio" rows={3} className="input" value={f.bio} onChange={set("bio")} /></div>

            <div>
              <p className="label">Weekly availability</p>
              <div className="space-y-2">
                {slots.map((s, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <select aria-label="Day" className="input !w-36" value={s.dayOfWeek} onChange={(e) => upd(i, { dayOfWeek: Number(e.target.value) })}>{DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}</select>
                    <input aria-label="Start time" type="time" className="input !w-32" value={s.startTime} onChange={(e) => upd(i, { startTime: e.target.value })} />
                    <span>to</span>
                    <input aria-label="End time" type="time" className="input !w-32" value={s.endTime} onChange={(e) => upd(i, { endTime: e.target.value })} />
                    <button type="button" className="btn-danger" onClick={() => setSlots(slots.filter((_, j) => j !== i))}>Remove</button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn-ghost mt-3" onClick={() => setSlots([...slots, { dayOfWeek: 1, startTime: "09:00", endTime: "17:00" }])}>Add hours</button>
              <p className="mt-2 text-xs text-ink/50">Times are in Indian Standard Time. Patients book in one-hour steps within these windows.</p>
            </div>
          </>
        )}
        {msg && <p role="status" className="text-sm text-brand-800">{msg}</p>}
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="btn-primary" onClick={save}>Save changes</button>
      </div>
      <ChangePassword />
    </div>
  );
}
