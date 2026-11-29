import { Link } from "react-router-dom";
import { Heart, Mail, MapPin, Phone } from "lucide-react";
import { siteInfo } from "../data/content";
import logo from "../assets/images/logo.jpg";

const quick: { label: string; to: string | { pathname: string; hash: string } }[] = [
  { label: "Home", to: "/" },
  { label: "Services", to: { pathname: "/", hash: "#services" } },
  { label: "About", to: { pathname: "/", hash: "#about" } },
  { label: "Testimonials", to: { pathname: "/", hash: "#testimonials" } },
  { label: "Contact", to: { pathname: "/", hash: "#contact" } },
];
const account = [["Find a nurse or doctor", "/search"], ["Create an account", "/register"], ["Sign in", "/login"], ["Join as a professional", "/register"]];

export default function Footer() {
  return (
    <footer className="bg-healthcare-dark text-white">
      <div className="container-custom py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <img src={logo} alt="" className="h-12 w-12 rounded-lg object-cover" />
              <h3 className="font-heading text-xl font-bold text-primary-300">BEFAST Healthcare</h3>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-gray-400">{siteInfo.tagline}</p>
          </div>
          <div>
            <h4 className="mb-4 text-lg font-semibold">Quick Links</h4>
            <ul className="space-y-2">{quick.map((q) => <li key={q.label}><Link to={q.to} className="text-sm text-gray-400 transition-colors hover:text-primary-300">{q.label}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className="mb-4 text-lg font-semibold">For patients and professionals</h4>
            <ul className="space-y-2">{account.map(([l, to]) => <li key={l}><Link to={to} className="text-sm text-gray-400 transition-colors hover:text-primary-300">{l}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className="mb-4 text-lg font-semibold">Contact</h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0" /><a href={`tel:${siteInfo.phone}`} className="hover:text-primary-300">{siteInfo.phone}</a></li>
              <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0" /><a href={`mailto:${siteInfo.email}`} className="break-all hover:text-primary-300">{siteInfo.email}</a></li>
              <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{siteInfo.address}</li>
              <li>{siteInfo.hours}</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-gray-700 pt-6 text-center text-sm text-gray-400">
          <p className="mb-2">BEFAST connects you with independent, verified professionals. For emergencies call 108 or go to the nearest hospital.</p>
          <p className="flex flex-wrap items-center justify-center gap-1">© {new Date().getFullYear()} BEFAST Healthcare Clinic. Made with <Heart className="h-4 w-4 fill-current text-red-500" aria-label="love" /> All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
