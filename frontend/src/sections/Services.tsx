import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Phone } from "lucide-react";
import { nursingServices, siteInfo } from "../data/content";
import { icons } from "../lib/icons";
import SectionTitle from "../components/SectionTitle";
import nursingImage from "../assets/images/nursing.jpg";

export default function Services() {
  return (
    <section id="services" className="bg-white py-16 md:py-24">
      <div className="container-custom">
        <SectionTitle eyebrow="What we do" title="Home Nursing Services" subtitle="Trusted, compassionate, and professional care at your doorstep" />

        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="relative mx-auto mb-12 max-w-5xl overflow-hidden rounded-2xl shadow-lg md:mb-16">
          <img src={nursingImage} alt="BEFAST nurse caring for a patient at home" className="h-56 w-full object-cover sm:h-72 md:h-auto" loading="lazy" width={1280} height={720} />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-900/60 via-transparent to-transparent" />
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {nursingServices.map((s, i) => {
            const Icon = icons[s.icon] ?? icons.Stethoscope;
            return (
              <motion.article key={s.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.5, delay: (i % 3) * 0.1 }} whileHover={{ y: -5 }}
                className="group flex flex-col rounded-xl bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover">
                <div className="mb-4 w-fit rounded-xl bg-gradient-to-br from-primary-100 to-secondary-100 p-4 transition-transform group-hover:scale-105"><Icon className="h-8 w-8 text-primary-600" /></div>
                <h3 className="mb-3 text-xl font-bold text-healthcare-dark">{s.title}</h3>
                <p className="flex-1 leading-relaxed text-healthcare-muted">{s.description}</p>
                {s.cta.kind === "search" ? (
                  <Link to={`/search?${s.cta.query}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:gap-2.5 hover:text-primary-800">
                    Find a professional <ArrowRight className="h-4 w-4 transition-all" />
                  </Link>
                ) : (
                  <a href={`tel:${siteInfo.phone}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800"><Phone className="h-4 w-4" /> {s.cta.label}</a>
                )}
              </motion.article>
            );
          })}
        </div>

        <div className="mt-12 text-center"><Link to="/search" className="btn-primary !px-8 !py-3">Book a Service</Link></div>
      </div>
    </section>
  );
}
