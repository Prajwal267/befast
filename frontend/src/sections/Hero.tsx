import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, CalendarDays, Lock, MapPin, Search, Stethoscope } from "lucide-react";
import { heroContent } from "../data/content";
import heroImage from "../assets/images/hero.jpg";

export default function Hero() {
  const nav = useNavigate();
  const [type, setType] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [date, setDate] = useState("");

  const go = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (type) p.set("type", type);
    if (specialty.trim()) p.set("specialty", specialty.trim());
    if (city.trim()) p.set("city", city.trim());
    if (date) p.set("date", date);
    nav(`/search?${p.toString()}`);
  };

  return (
    <section id="home" className="relative overflow-hidden bg-gradient-to-br from-white via-healthcare-light to-primary-50">
      <div className="container-custom pb-28 pt-10 md:pt-16 lg:pb-32 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }} className="text-center lg:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-primary-100 px-4 py-2 text-sm font-medium text-primary-700">
              <Stethoscope className="h-4 w-4" /> Healthcare Excellence
            </div>
            <h1 className="mb-5 text-4xl font-bold leading-tight text-healthcare-dark sm:text-5xl lg:text-6xl">
              {heroContent.title.split(" ").map((w, i) => (
                <span key={i} className={w === "Healthcare" || w === "Consultancy" ? "text-primary-600" : ""}>{w} </span>
              ))}
            </h1>
            <p className="mb-5 text-xl font-medium text-primary-600 md:text-2xl">{heroContent.subtitle}</p>
            <p className="mx-auto mb-8 max-w-xl text-base text-healthcare-muted md:text-lg lg:mx-0">{heroContent.description}</p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link to="/search" className="btn-primary group !px-6 !py-3">
                Book home care <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <a href="#services" className="btn-outline !px-6 !py-3">Our Core Services</a>
            </div>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-healthcare-muted lg:justify-start">
              <li className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-primary-600" /> Verified registrations</li>
              <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary-600" /> Live availability</li>
              <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-primary-600" /> Secure payments</li>
            </ul>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.2 }} className="relative">
            <img src={heroImage} alt="BEFAST: shaping affordable, accessible and innovative healthcare for families" className="relative z-10 mx-auto w-full max-w-md rounded-3xl shadow-2xl lg:max-w-lg" width={922} height={922} />
            <motion.div animate={{ y: [0, -18, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="absolute -right-4 -top-6 h-24 w-24 rounded-full bg-primary-200 opacity-60 blur-xl" />
            <motion.div animate={{ y: [0, 18, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="absolute -bottom-6 -left-4 h-32 w-32 rounded-full bg-secondary-200 opacity-60 blur-xl" />
            <div className="absolute -bottom-5 left-4 z-20 hidden items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-card sm:flex md:left-10">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-primary-600"><BadgeCheck className="h-5 w-5" /></span>
              <div><p className="text-sm font-semibold">Time is life</p><p className="text-xs text-healthcare-muted">Care when you need it</p></div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Floating finder card */}
      <div className="container-custom relative z-20 -mt-20 pb-10 md:-mt-24">
        <motion.form onSubmit={go} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
          className="rounded-2xl bg-white p-4 shadow-card md:p-5" aria-label="Find a nurse or doctor">
          <p className="mb-3 font-heading text-lg font-semibold">Find a nurse or doctor near you</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.4fr_1.2fr_1fr_auto]">
            <div><label htmlFor="h-type" className="sr-only">Professional</label>
              <select id="h-type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Nurse or doctor</option><option value="NURSE">Nurse</option><option value="DOCTOR">Doctor</option>
              </select></div>
            <div><label htmlFor="h-spec" className="sr-only">What care do you need</label>
              <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input id="h-spec" className="input pl-9" placeholder="e.g. elderly care, post-surgery" value={specialty} onChange={(e) => setSpecialty(e.target.value)} /></div></div>
            <div><label htmlFor="h-city" className="sr-only">City</label>
              <div className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input id="h-city" className="input pl-9" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} /></div></div>
            <div><label htmlFor="h-date" className="sr-only">Date</label>
              <input id="h-date" type="date" className="input" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <button className="btn-primary sm:col-span-2 lg:col-span-1">Search</button>
          </div>
        </motion.form>
      </div>
    </section>
  );
}
