import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { siteInfo } from "../data/content";

export default function WhatsAppButton() {
  return (
    <motion.a href={`https://wa.me/${siteInfo.whatsapp}`} target="_blank" rel="noopener noreferrer"
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1, type: "spring", stiffness: 200 }}
      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
      className="whatsapp-pulse fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg"
      aria-label="Chat with us on WhatsApp">
      <MessageCircle className="h-7 w-7 fill-white text-white" />
    </motion.a>
  );
}
