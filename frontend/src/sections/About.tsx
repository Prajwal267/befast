import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Briefcase, CheckCircle, Eye, Heart, MessageSquare, Target } from "lucide-react";
import { aboutContent } from "../data/content";
import { icons } from "../lib/icons";
import SectionTitle from "../components/SectionTitle";

function Card({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ duration: 0.5, delay }} whileHover={{ y: -4 }}
      className={`rounded-xl bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover ${className}`}>
      {children}
    </motion.div>
  );
}

export default function About() {
  return (
    <section id="about" className="bg-white py-16 md:py-24">
      <div className="container-custom">
        <SectionTitle eyebrow="Who we are" title="About Us" subtitle="Transforming healthcare through expertise, innovation, and compassion" />
        <motion.p initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mx-auto mb-12 max-w-4xl text-center text-base text-healthcare-muted md:mb-16 md:text-lg">
          {aboutContent.overview}
        </motion.p>

        <div className="mb-12 grid gap-6 md:grid-cols-2 md:gap-8">
          <Card delay={0.1} className="border-l-4 border-primary-500">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-primary-100 p-3"><Eye className="h-6 w-6 text-primary-600" /></div>
              <div><h3 className="mb-3 text-xl font-bold">Our Vision</h3><p className="leading-relaxed text-healthcare-muted">{aboutContent.vision}</p></div>
            </div>
          </Card>
          <Card delay={0.2} className="border-l-4 border-secondary-500">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-secondary-100 p-3"><Target className="h-6 w-6 text-secondary-600" /></div>
              <div><h3 className="mb-3 text-xl font-bold">Our Mission</h3>
                <ul className="space-y-2">{aboutContent.mission.map((m) => <li key={m} className="flex items-start gap-2 text-sm text-healthcare-muted"><CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-secondary-600" />{m}</li>)}</ul></div>
            </div>
          </Card>
          <Card delay={0.3} className="border-l-4 border-primary-400">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-primary-100 p-3"><Briefcase className="h-6 w-6 text-primary-600" /></div>
              <div><h3 className="mb-3 text-xl font-bold">Core Services</h3>
                <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">{aboutContent.services.map((s) => <li key={s} className="flex items-center gap-2 text-sm text-healthcare-muted"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />{s}</li>)}</ul></div>
            </div>
          </Card>
          <Card delay={0.4} className="border-l-4 border-secondary-400">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-secondary-100 p-3"><Heart className="h-6 w-6 text-secondary-600" /></div>
              <div className="flex-1"><h3 className="mb-3 text-xl font-bold">Core Values</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {aboutContent.values.map((v) => { const Icon = icons[v.icon] ?? Heart; return (
                    <div key={v.name} className="flex items-start gap-2"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                      <div><p className="text-sm font-semibold">{v.name}</p><p className="text-xs text-healthcare-muted">{v.description}</p></div></div>
                  ); })}
                </div></div>
            </div>
          </Card>
        </div>

        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-2xl bg-gradient-to-r from-primary-600 to-secondary-600 p-8 text-center text-white md:p-10">
          <MessageSquare className="mx-auto mb-4 h-10 w-10 opacity-80" />
          <p className="mx-auto max-w-3xl text-lg font-medium md:text-xl">{aboutContent.specialNote}</p>
        </motion.div>
      </div>
    </section>
  );
}
