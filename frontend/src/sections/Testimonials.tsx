import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { testimonials } from "../data/content";
import SectionTitle from "../components/SectionTitle";

export default function Testimonials() {
  return (
    <section id="testimonials" className="bg-gradient-to-br from-primary-600 to-secondary-700 py-16 md:py-24">
      <div className="container-custom">
        <SectionTitle title="What Our Patients Say" subtitle="Real stories from real people who trusted us with their care" light />
        <div className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 pt-5 md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0">
          {testimonials.map((t, i) => (
            <motion.figure key={t.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }} whileHover={{ y: -8 }}
              className="relative w-[85%] shrink-0 snap-center rounded-2xl bg-white p-7 shadow-xl sm:w-[60%] md:w-auto">
              <div className="absolute -top-4 left-6 rounded-full bg-primary-600 p-3"><Quote className="h-5 w-5 text-white" /></div>
              <div className="mb-4 flex gap-1 pt-2" aria-label={`${t.rating} out of 5 stars`}>{Array.from({ length: t.rating }, (_, k) => <Star key={k} className="h-5 w-5 fill-yellow-400 text-yellow-400" />)}</div>
              <blockquote className="mb-6 leading-relaxed text-healthcare-muted">"{t.content}"</blockquote>
              <figcaption className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 text-lg font-bold text-white">{t.name.charAt(0)}</span>
                <span><span className="block font-bold">{t.name}</span><span className="text-sm text-healthcare-muted">{t.role}</span></span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
