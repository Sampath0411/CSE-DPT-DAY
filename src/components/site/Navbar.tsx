"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Magnet from "@/components/reactbits/Magnet/Magnet";
import type { SiteSettings } from "@/data/site";

const links = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Schedule", href: "/#schedule" },
  { label: "Wall of Fame", href: "/#wall" },
  { label: "Team", href: "/#team" },
  { label: "FAQ", href: "/#faq" },
];

export default function Navbar({ site }: { site: SiteSettings }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const closeMenu = () => {
    document.body.style.overflow = "";
    setOpen(false);
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/events") return pathname === "/events" || pathname.startsWith("/events/");
    return false;
  };

  return (
    <>
      <header className="site-nav">
        <div className={`nav-pill ${scrolled ? "scrolled" : ""}`}>
          <Link href="/" className="brand" aria-label={`${site.name} home`}>
            <span className="brand-mark" aria-hidden="true">
              27
            </span>
            <span className="brand-text">
              <strong>{site.name}</strong>
              <span>{site.tagline}</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link ${isActive(link.href) ? "active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="nav-actions">
            <span className="nav-date">
              <i />
              {site.dates}
            </span>
            <Magnet padding={36} magnetStrength={1.4} wrapperClassName="nav-cta-wrap">
              <Link href="/register" className="btn btn-lime btn-sm">
                Get a pass
                <ArrowUpRight size={15} strokeWidth={2.4} />
              </Link>
            </Magnet>
            <button
              type="button"
              className="nav-toggle"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu ${open ? "open" : ""}`} aria-hidden={!open}>
        <nav aria-label="Mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={closeMenu}>
              {link.label}
            </Link>
          ))}
        </nav>
        <Link href="/register" className="btn btn-lime btn-lg" onClick={closeMenu}>
          Get a pass
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </>
  );
}
