import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import Field, { StrengthMeter } from "../components/Field";
import { useToast } from "../components/Toast";
import { passwordStrength, validators } from "../lib/validate";

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const emailErr = submitted ? validators.email(email) : "";
  const pwErr = submitted && !password ? "Enter your password" : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErr("");
    if (validators.email(email) || !password) return;
    setBusy(true);
    try {
      const u = await login(email, password);
      toast.show(`Welcome back, ${u.name.split(" ")[0]}`);
      nav(loc.state?.from ?? "/dashboard", { replace: true });
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <form onSubmit={submit} noValidate className="panel mt-6 space-y-4">
        <Field id="email" label="Email" error={emailErr}>
          <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!emailErr} />
        </Field>
        <Field id="pw" label="Password" error={pwErr}>
          <div className="relative">
            <input id="pw" type={show ? "text" : "password"} className="input pr-16" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" aria-invalid={!!pwErr} />
            <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-brand-700" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </div>
        </Field>
        {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="text-center text-sm"><Link to="/forgot-password" className="font-semibold text-brand-700 underline">Forgot your password?</Link></p>
      </form>
      <p className="mt-4 text-sm text-ink/70">New to BEFAST? <Link to="/register" className="font-semibold text-brand-700 underline">Create an account</Link></p>
    </div>
  );
}

type Role = "PATIENT" | "NURSE" | "DOCTOR";
const EMPTY = { name: "", email: "", password: "", phone: "", city: "", address: "", specialty: "", licenseNumber: "", yearsExperience: "", hourlyRate: "", qualifications: "", bio: "" };
const OTP_EMPTY = { sentTo: "", code: "", token: "", email: "", busy: false, err: "", cooldown: 0 };

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [role, setRole] = useState<Role>("PATIENT");
  const [f, setF] = useState(EMPTY);
  const [terms, setTerms] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [otp, setOtp] = useState(OTP_EMPTY);
  const provider = role !== "PATIENT";

  useEffect(() => {
    api<{ emailOtpRequired?: boolean }>("/config").then((c) => setOtpRequired(!!c.emailOtpRequired)).catch(() => {});
  }, []);
  useEffect(() => {
    if (otp.cooldown <= 0) return;
    const t = setTimeout(() => setOtp((o) => ({ ...o, cooldown: o.cooldown - 1 })), 1000);
    return () => clearTimeout(t);
  }, [otp.cooldown]);

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const blur = (k: string) => () => setTouched({ ...touched, [k]: true });

  const emailNorm = f.email.trim().toLowerCase();
  const verified = !!otp.token && otp.email === emailNorm; // changing the email afterwards cancels the verification
  const codeSentToThis = otp.sentTo === emailNorm && emailNorm !== "";

  const sendCode = async () => {
    if (validators.email(f.email)) { setTouched({ ...touched, email: true }); return; }
    setOtp((o) => ({ ...o, busy: true, err: "" }));
    try {
      await api("/otp/send", { body: { email: emailNorm } });
      setOtp((o) => ({ ...o, busy: false, sentTo: emailNorm, code: "", cooldown: 60 }));
      toast.show("Code sent. Check your inbox and spam folder.");
    } catch (e: any) {
      setOtp((o) => ({ ...o, busy: false, err: e.message }));
    }
  };

  const verifyCode = async () => {
    if (!/^\d{6}$/.test(otp.code)) { setOtp((o) => ({ ...o, err: "Enter the 6-digit code" })); return; }
    setOtp((o) => ({ ...o, busy: true, err: "" }));
    try {
      const r = await api<{ emailToken: string }>("/otp/verify", { body: { email: emailNorm, code: otp.code } });
      setOtp((o) => ({ ...o, busy: false, token: r.emailToken, email: emailNorm }));
      toast.show("Email verified");
    } catch (e: any) {
      setOtp((o) => ({ ...o, busy: false, err: e.message }));
    }
  };

  const errors: Record<string, string> = {
    name: validators.name(f.name),
    email: validators.email(f.email),
    phone: validators.phone(f.phone, true),
    password: validators.password(f.password),
    city: validators.required("your city")(f.city),
    terms: terms ? "" : "Please accept the terms to continue",
    otp: otpRequired && !verified ? "Please verify your email with the code we send you" : "",
  };
  if (provider) {
    errors.specialty = validators.required("your specialty")(f.specialty);
    errors.licenseNumber = f.licenseNumber.trim().length < 4 ? "Enter your registration number" : "";
    errors.yearsExperience = validators.number("Experience", 0, 60)(f.yearsExperience);
    errors.hourlyRate = validators.number("Hourly rate", 100, 50000)(f.hourlyRate);
  } else {
    errors.address = f.address.trim() && f.address.trim().length < 8 ? "Enter a fuller address (house, street, area)" : "";
  }
  const showErr = (k: string) => (touched[k] || submitted ? errors[k] ?? "" : "");
  const strength = passwordStrength(f.password);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErr("");
    if (Object.values(errors).some(Boolean)) {
      setErr("Please fix the highlighted fields.");
      return;
    }
    setBusy(true);
    try {
      const body: Record<string, unknown> = { role, name: f.name.trim(), email: f.email.trim(), password: f.password, phone: f.phone.trim(), city: f.city.trim() };
      if (otpRequired) body.emailToken = otp.token;
      if (provider) {
        Object.assign(body, {
          specialty: f.specialty.trim(), licenseNumber: f.licenseNumber.trim(),
          yearsExperience: Number(f.yearsExperience), hourlyRate: Number(f.hourlyRate),
          qualifications: f.qualifications.split(",").map((s) => s.trim()).filter(Boolean), bio: f.bio.trim() || undefined,
        });
      } else if (f.address.trim()) body.address = f.address.trim();
      await register(body);
      toast.show(provider ? "Account created. We'll verify your registration shortly." : "Account created. Welcome to BEFAST!");
      nav("/dashboard", { replace: true });
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  };

  const tab = (r: Role, label: string) => (
    <button type="button" role="tab" aria-selected={role === r} onClick={() => setRole(r)} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${role === r ? "bg-white shadow-sm" : "text-ink/60"}`}>{label}</button>
  );
  const inp = (id: keyof typeof EMPTY, extra: Record<string, unknown> = {}) => (
    <input id={id} className="input" value={f[id]} onChange={set(id)} onBlur={blur(id)} aria-invalid={!!showErr(id)} {...extra} />
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <div role="tablist" className="mt-6 flex gap-1 rounded-lg bg-brand-50 p-1">{tab("PATIENT", "I need care")}{tab("NURSE", "I'm a nurse")}{tab("DOCTOR", "I'm a doctor")}</div>
      <form onSubmit={submit} noValidate className="panel mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="name" label="Full name" error={showErr("name")}>{inp("name", { autoComplete: "name" })}</Field>
          <Field id="phone" label="Mobile number" error={showErr("phone")} hint="10 digits, e.g. 98xxxxxxxx">{inp("phone", { autoComplete: "tel", inputMode: "tel" })}</Field>
        </div>
        <Field id="email" label="Email" error={showErr("email")}>{inp("email", { type: "email", autoComplete: "email" })}</Field>

        {otpRequired && (
          <div className="rounded-lg border border-ink/10 bg-primary-50/50 p-3 text-sm">
            {verified ? (
              <p className="font-semibold text-primary-700">✓ Email verified</p>
            ) : (
              <>
                <p className="mb-2 text-ink/70">We'll email a 6-digit code to confirm this address.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className="btn-ghost" disabled={otp.busy || otp.cooldown > 0 || !emailNorm} onClick={sendCode}>
                    {otp.cooldown > 0 ? `Resend in ${otp.cooldown}s` : codeSentToThis ? "Resend code" : "Send code"}
                  </button>
                  {codeSentToThis && (
                    <>
                      <label htmlFor="otp-code" className="sr-only">6-digit code</label>
                      <input id="otp-code" className="input !w-36 tracking-widest" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" value={otp.code}
                        onChange={(e) => setOtp((o) => ({ ...o, code: e.target.value.replace(/\D/g, "") }))} />
                      <button type="button" className="btn-primary" disabled={otp.busy} onClick={verifyCode}>Verify</button>
                    </>
                  )}
                </div>
                {(otp.err || showErr("otp")) && <p role="alert" className="mt-2 text-red-700">{otp.err || showErr("otp")}</p>}
              </>
            )}
          </div>
        )}

        <Field id="password" label="Password" error={showErr("password")} hint="At least 10 characters, with a letter and a number">
          {inp("password", { type: "password", autoComplete: "new-password" })}
          <StrengthMeter {...strength} />
        </Field>
        <Field id="city" label="City" error={showErr("city")}>{inp("city")}</Field>
        {!provider && <Field id="address" label="Home address for visits (optional)" error={showErr("address")}>{inp("address")}</Field>}
        {provider && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="specialty" label="Specialty" error={showErr("specialty")}>{inp("specialty", { placeholder: role === "DOCTOR" ? "e.g. General physician" : "e.g. Elderly care" })}</Field>
              <Field id="licenseNumber" label="Registration / license number" error={showErr("licenseNumber")}>{inp("licenseNumber")}</Field>
              <Field id="yearsExperience" label="Years of experience" error={showErr("yearsExperience")}>{inp("yearsExperience", { type: "number", min: 0, max: 60 })}</Field>
              <Field id="hourlyRate" label="Hourly rate (₹)" error={showErr("hourlyRate")} hint="Between ₹100 and ₹50,000">{inp("hourlyRate", { type: "number", min: 100 })}</Field>
            </div>
            <Field id="qualifications" label="Qualifications (comma separated)">{inp("qualifications", { placeholder: "B.Sc Nursing, Wound Care Certificate" })}</Field>
            <Field id="bio" label="About you" hint={`${f.bio.length}/1500`}><textarea id="bio" rows={3} maxLength={1500} className="input" value={f.bio} onChange={set("bio")} /></Field>
            <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">Your profile goes live after our team verifies your registration number.</p>
          </>
        )}
        <div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>I agree to the Terms of Service and Privacy Policy, and understand BEFAST connects me with independent professionals and is not for emergencies.</span></label>
          {showErr("terms") && <p role="alert" className="mt-1 text-sm text-red-700">{showErr("terms")}</p>}
        </div>
        {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="mt-4 text-sm text-ink/70">Already have an account? <Link to="/login" className="font-semibold text-brand-700 underline">Sign in</Link></p>
    </div>
  );
}
