import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronDown, Clock, Mail, Menu, MessageSquare, Phone, X } from "lucide-react";
import { api } from "../api";
import { isProvider, useAuth } from "../auth";
import { siteInfo } from "../data/content";
import logo from "../assets/images/logo.jpg";

const links = [
  { label: "Home", to: "/" },
  { label: "Services", to: { pathname: "/", hash: "#services" } },
  { label: "About", to: { pathname: "/", hash: "#about" } },
  { label: "Find care", to: "/search" },
  { label: "Contact", to: { pathname: "/", hash: "#contact" } },
];

export default function Header() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(false);
  const [counts, setCounts] = useState({ unread: 0, unreadMessages: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMobile(false); setMenu(false); }, [loc.pathname, loc.hash]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    if (!user) return;
    const load = () => api("/notifications").then((r) => setCounts({ unread: r.unread, unreadMessages: r.unreadMessages })).catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [user]);

  const accountLinks: [string, string][] = !user ? [] :
    user.role === "PATIENT" ? [["My visits", "/dashboard"], ["Saved professionals", "/saved"], ["Messages", "/messages"], ["Profile", "/profile"]]
    : isProvider(user) ? [["Bookings", "/dashboard"], ["Messages", "/messages"], ["My profile", "/profile"]]
    : [["Overview", "/dashboard"], ["Verify professionals", "/admin"], ["Website enquiries", "/admin?tab=enquiries"]];

  const badge = (n: number) => n > 0 ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-sun px-1 text-[11px] font-bold text-ink">{n > 9 ? "9+" : n}</span> : null;
  const signOut = () => { logout(); setMenu(false); setMobile(false); nav("/"); };

  return (
    <>
      <div className="hidden bg-primary-800 text-sm text-white/90 md:block">
        <div className="container-custom flex items-center justify-between py-2">
          <div className="flex items-center gap-6">
            <a href={`tel:${siteInfo.phone}`} className="flex items-center gap-2 hover:text-white"><Phone className="h-4 w-4" />{siteInfo.phone}</a>
            <a href={`mailto:${siteInfo.email}`} className="flex items-center gap-2 hover:text-white"><Mail className="h-4 w-4" />{siteInfo.email}</a>
          </div>
          <span className="flex items-center gap-2"><Clock className="h-4 w-4" />{siteInfo.hours}</span>
        </div>
      </div>

      <header className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? "bg-white/95 shadow-soft backdrop-blur-md" : "bg-white"}`}>
        <div className="container-custom flex h-16 items-center justify-between md:h-20">
          <Link to="/" className="flex items-center gap-3" aria-label="BEFAST Healthcare home">
            <img src={logo} alt="" className="h-11 w-11 rounded-lg object-cover md:h-12 md:w-12" />
            <div className="leading-tight">
              <p className="font-heading text-lg font-bold tracking-wide text-primary-600">BEFAST</p>
              <p className="text-[11px] uppercase tracking-wider text-healthcare-muted">Healthcare</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
            {links.map((l) => (
              <Link key={l.label} to={l.to} className="group relative font-medium text-ink hover:text-primary-600">
                {l.label}
                <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-primary-500 transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                {user.role !== "ADMIN" && <Link to="/messages" aria-label="Messages" className="relative rounded-full p-2 text-ink hover:bg-primary-50"><MessageSquare className="h-5 w-5" />{badge(counts.unreadMessages)}</Link>}
                <Link to="/notifications" aria-label="Alerts" className="relative rounded-full p-2 text-ink hover:bg-primary-50"><Bell className="h-5 w-5" />{badge(counts.unread)}</Link>
                <div className="relative" ref={menuRef}>
                  <button className="flex items-center gap-2 rounded-full border border-ink/15 py-1 pl-1 pr-3 hover:bg-primary-50" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{user.name.replace(/^Dr\.?\s*/i, "")[0]}</span>
                    <span className="max-w-[110px] truncate text-sm font-medium">{user.name.split(" ")[0]}</span>
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <AnimatePresence>
                    {menu && (
                      <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-ink/10 bg-white py-1 shadow-card">
                        {accountLinks.map(([label, to]) => <Link key={label} to={to} role="menuitem" className="block px-4 py-2.5 text-sm hover:bg-primary-50">{label}</Link>)}
                        <button role="menuitem" className="block w-full border-t border-ink/10 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50" onClick={signOut}>Sign out</button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">Sign in</Link>
                <Link to="/register" className="btn-primary">Create account</Link>
              </>
            )}
          </div>

          <button className="relative rounded-lg p-2 text-ink hover:bg-primary-50 lg:hidden" aria-label={mobile ? "Close menu" : "Open menu"} aria-expanded={mobile} onClick={() => setMobile(!mobile)}>
            {mobile ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            {!mobile && badge(counts.unread + counts.unreadMessages)}
          </button>
        </div>

        <AnimatePresence>
          {mobile && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden border-t border-ink/10 bg-white lg:hidden">
              <nav className="container-custom flex max-h-[75vh] flex-col gap-1 overflow-y-auto py-4" aria-label="Mobile">
                {links.map((l) => <Link key={l.label} to={l.to} className="rounded-lg px-3 py-3 font-medium hover:bg-primary-50">{l.label}</Link>)}
                {user && (
                  <div className="mt-2 border-t border-ink/10 pt-2">
                    <p className="px-3 py-1 text-xs font-semibold text-ink/50">Hi, {user.name.split(" ")[0]}</p>
                    {accountLinks.map(([label, to]) => <Link key={label} to={to} className="block rounded-lg px-3 py-3 hover:bg-primary-50">{label}</Link>)}
                    <Link to="/notifications" className="flex items-center justify-between rounded-lg px-3 py-3 hover:bg-primary-50">Alerts {counts.unread > 0 && <span className="rounded-full bg-sun px-2 text-xs font-bold">{counts.unread}</span>}</Link>
                  </div>
                )}
                <div className="mt-3 flex flex-col gap-2 border-t border-ink/10 pt-4">
                  {user ? <button className="btn-ghost" onClick={signOut}>Sign out</button> : (
                    <div className="grid grid-cols-2 gap-2"><Link to="/login" className="btn-ghost">Sign in</Link><Link to="/register" className="btn-primary">Create account</Link></div>
                  )}
                  <a href={`tel:${siteInfo.phone}`} className="btn-outline"><Phone className="h-4 w-4" />Call {siteInfo.phone}</a>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
