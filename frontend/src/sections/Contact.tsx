import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { api } from "../api";
import { siteInfo } from "../data/content";
import Field from "../components/Field";
import SectionTitle from "../components/SectionTitle";
import { validators } from "../lib/validate";

const TOPICS = ["Home nursing", "Doctor consultation", "Healthcare consultancy", "Something else"];
const items = [
  { icon: MapPin, label: "Address", value: `BEFAST Healthcare, ${siteInfo.address}` },
  { icon: Phone, label: "Phone", value: siteInfo.phone, href: `tel:${siteInfo.phone}` },
  { icon: Mail, label: "Email", value: siteInfo.email, href: `mailto:${siteInfo.email}` },
  { icon: Clock, label: "Working Hours", value: siteInfo.hours },
];

export default function Contact() {
  const [f, setF] = useState({ name: "", phone: "", email: "", topic: TOPICS[0], message: "", website: "" });
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const errors = {
    name: validators.name(f.name),
    phone: validators.phone(f.phone, true),
    email: f.email.trim() ? validators.email(f.email) : "",
    message: f.message.trim().length < 10 ? "Please tell us a little more (at least 10 characters)" : "",
  };
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : "");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErr("");
    if (Object.values(errors).some(Boolean)) return;
    setBusy(true);
    try {
      await api("/contact", { body: { name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(), topic: f.topic, message: f.message.trim(), website: f.website } });
      setSent(true);
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <section id="contact" className="bg-healthcare-light py-16 md:py-24">
      <div className="container-custom">
        <SectionTitle eyebrow="Contact" title="Get in Touch" subtitle="We're here to help you with your healthcare needs" />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="space-y-8">
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-xl bg-white p-6 shadow-card md:p-8">
              <h3 className="mb-6 text-2xl font-bold">Contact Information</h3>
              <div className="space-y-5">
                {items.map((it) => (
                  <div key={it.label} className="flex items-start gap-4">
                    <div className="shrink-0 rounded-xl bg-primary-100 p-3"><it.icon className="h-5 w-5 text-primary-600" /></div>
                    <div className="min-w-0"><p className="mb-0.5 text-sm text-healthcare-muted">{it.label}</p>
                      {it.href ? <a href={it.href} className="break-words font-medium hover:text-primary-600">{it.value}</a> : <p className="font-medium">{it.value}</p>}</div>
                  </div>
                ))}
              </div>
              <a href={`https://wa.me/${siteInfo.whatsapp}`} target="_blank" rel="noopener noreferrer" className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-[#1da851] py-4 font-medium text-white transition-colors hover:bg-[#188f45]">
                <MessageCircle className="h-5 w-5" /> Chat on WhatsApp
              </a>
            </motion.div>

            <motion.form onSubmit={submit} noValidate initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-xl bg-white p-6 shadow-card md:p-8" aria-label="Send us an enquiry">
              <h3 className="mb-1 text-2xl font-bold">Send an enquiry</h3>
              <p className="mb-5 text-sm text-healthcare-muted">We'll call you back during working hours.</p>
              {sent ? (
                <div role="status" className="rounded-lg bg-primary-50 p-5 text-center">
                  <CheckCircle className="mx-auto mb-2 h-8 w-8 text-primary-600" />
                  <p className="font-semibold">Thank you, we've got your message.</p>
                  <p className="mt-1 text-sm text-healthcare-muted">Our team will get back to you soon.</p>
                  <button type="button" className="btn-ghost mt-4" onClick={() => { setSent(false); setSubmitted(false); setF({ name: "", phone: "", email: "", topic: TOPICS[0], message: "", website: "" }); }}>Send another</button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="c-name" label="Your name" error={show("name")}><input id="c-name" className="input" value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!show("name")} /></Field>
                    <Field id="c-phone" label="Mobile number" error={show("phone")}><input id="c-phone" className="input" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={!!show("phone")} /></Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="c-email" label="Email (optional)" error={show("email")}><input id="c-email" type="email" className="input" value={f.email} onChange={set("email")} autoComplete="email" /></Field>
                    <Field id="c-topic" label="I need help with"><select id="c-topic" className="input" value={f.topic} onChange={set("topic")}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></Field>
                  </div>
                  <Field id="c-msg" label="Message" error={show("message")} hint={`${f.message.length}/1500`}><textarea id="c-msg" rows={4} maxLength={1500} className="input" value={f.message} onChange={set("message")} aria-invalid={!!show("message")} /></Field>
                  <div className="hidden" aria-hidden><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} /></label></div>
                  {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
                  <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
                </div>
              )}
            </motion.form>
          </div>

          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }} className="h-[360px] overflow-hidden rounded-xl bg-white shadow-card sm:h-[440px] lg:h-full lg:min-h-[560px]">
            <iframe src={siteInfo.mapUrl} width="100%" height="100%" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="BEFAST Healthcare location on Google Maps" className="h-full w-full" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
