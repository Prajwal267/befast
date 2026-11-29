import { FormEvent, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import Field, { StrengthMeter } from "../components/Field";
import { useToast } from "../components/Toast";
import { passwordStrength, validators } from "../lib/validate";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v = validators.email(email);
    if (v) return setErr(v);
    setBusy(true);
    setErr("");
    try { await api("/auth/forgot", { body: { email } }); setSent(true); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold">Reset your password</h1>
      {sent ? (
        <div className="panel mt-6" role="status">
          <p className="font-semibold">Check your inbox</p>
          <p className="mt-1 text-sm text-ink/70">If an account exists for {email}, we've sent a link to choose a new password. It works for one hour.</p>
          <Link to="/login" className="btn-primary mt-4">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="panel mt-6 space-y-4">
          <Field id="fp-email" label="Email" error={err}><input id="fp-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <button className="btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
    </div>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const nav = useNavigate();
  const toast = useToast();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const pwErr = pw ? validators.password(pw) : "";
  const matchErr = confirm && confirm !== pw ? "Passwords don't match" : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (validators.password(pw) || pw !== confirm) return setErr("Please fix the errors above.");
    setBusy(true);
    setErr("");
    try {
      await api("/auth/reset", { body: { token, password: pw } });
      toast.show("Password updated. Please sign in.");
      nav("/login", { replace: true });
    } catch (e: any) { setErr(e.message); setBusy(false); }
  };

  if (!token) return <div className="mx-auto max-w-md p-14 text-center"><p>This reset link is incomplete.</p><Link to="/forgot-password" className="btn-primary mt-4">Request a new link</Link></div>;
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <form onSubmit={submit} noValidate className="panel mt-6 space-y-4">
        <Field id="np" label="New password" error={pwErr}><input id="np" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /><StrengthMeter {...passwordStrength(pw)} /></Field>
        <Field id="np2" label="Confirm password" error={matchErr}><input id="np2" type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></Field>
        {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
      </form>
    </div>
  );
}
