import { motion } from "framer-motion";
import visionImage from "../assets/images/vision.jpg";

export default function Vision() {
  return (
    <section className="bg-healthcare-light py-16 md:py-24">
      <div className="container-custom">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="mb-10 text-center md:mb-12">
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">Our Vision in Action</h2>
          <p className="mx-auto max-w-2xl text-base text-healthcare-muted md:text-lg">Witness how we're transforming healthcare delivery through innovation and compassion</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.2 }} className="relative overflow-hidden rounded-2xl shadow-2xl">
          <img src={visionImage} alt="BEFAST's vision in action" className="h-72 w-full object-cover sm:h-96 md:h-auto" loading="lazy" width={1200} height={677} />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-900/60 to-transparent" />
          <p className="absolute inset-x-0 bottom-0 p-5 text-center text-lg font-medium text-white md:p-8 md:text-2xl">Building a healthier tomorrow, one patient at a time</p>
        </motion.div>
      </div>
    </section>
  );
}
