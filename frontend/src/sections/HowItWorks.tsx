import { motion } from "framer-motion";
import { howItWorks } from "../data/content";
import { icons } from "../lib/icons";
import SectionTitle from "../components/SectionTitle";

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-healthcare-light py-16 md:py-24">
      <div className="container-custom">
        <SectionTitle eyebrow="Simple and fast" title="How booking works" subtitle="From search to a confirmed home visit in a few minutes" />
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {howItWorks.map((s, i) => {
            const Icon = icons[s.icon] ?? icons.Search;
            return (
              <motion.li key={s.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="relative rounded-xl bg-white p-6 shadow-card">
                <span className="absolute right-5 top-4 font-heading text-4xl font-bold text-primary-100" aria-hidden>{i + 1}</span>
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-600 text-white"><Icon className="h-6 w-6" /></span>
                <h3 className="mb-2 text-lg font-bold">{s.title}</h3>
                <p className="text-sm leading-relaxed text-healthcare-muted">{s.text}</p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
