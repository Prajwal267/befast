import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Makes links like /#services scroll to the section, and resets scroll on normal page changes. */
export default function ScrollToHash() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 80);
    return () => clearTimeout(t);
  }, [pathname, hash]);
  return null;
}
