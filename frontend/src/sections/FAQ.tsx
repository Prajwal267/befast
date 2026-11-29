import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { faqs } from "../data/content";
import SectionTitle from "../components/SectionTitle";

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bg-white py-16 md:py-24">
      <div className="container-custom max-w-3xl">
        <SectionTitle eyebrow="Good to know" title="Frequently asked questions" />
        <div className="divide-y divide-ink/10 rounded-2xl border border-ink/10">
          {faqs.map((f, i) => (
            <div key={f.q}>
              <h3>
                <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold hover:bg-primary-50" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                  {f.q}
                  <Plus className={`h-5 w-5 shrink-0 text-primary-600 transition-transform ${open === i ? "rotate-45" : ""}`} />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                    <p className="px-5 pb-5 leading-relaxed text-healthcare-muted">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
