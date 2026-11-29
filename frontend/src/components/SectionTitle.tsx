import { motion } from "framer-motion";

export default function SectionTitle({ eyebrow, title, subtitle, centered = true, light = false }: { eyebrow?: string; title: string; subtitle?: string; centered?: boolean; light?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className={`mb-10 md:mb-14 ${centered ? "text-center" : ""}`}>
      {eyebrow && <p className={`mb-2 text-sm font-semibold uppercase tracking-widest ${light ? "text-primary-100" : "text-primary-600"}`}>{eyebrow}</p>}
      <h2 className={`text-3xl font-bold md:text-4xl ${light ? "text-white" : "text-healthcare-dark"}`}>{title}</h2>
      {subtitle && <p className={`mt-4 max-w-2xl text-base md:text-lg ${centered ? "mx-auto" : ""} ${light ? "text-primary-50" : "text-healthcare-muted"}`}>{subtitle}</p>}
      <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.3 }} className={`mt-5 h-1 w-20 origin-left rounded-full ${light ? "bg-white/70" : "bg-primary-500"} ${centered ? "mx-auto" : ""}`} />
    </motion.div>
  );
}
