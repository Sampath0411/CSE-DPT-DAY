"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import type { SiteSettings } from "@/data/site";

interface LiveNotice {
  enabled: boolean;
  text: string;
  updatedAt: string;
}

export default function SiteChrome({
  site,
  maintenance,
  liveNotice,
  children,
}: {
  site: SiteSettings;
  maintenance?: boolean;
  liveNotice?: LiveNotice;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isStaffPortal =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/organizer" ||
    pathname.startsWith("/organizer/");
  const bare =
    isStaffPortal ||
    pathname === "/certificates" ||
    pathname.startsWith("/certificates/") ||
    pathname === "/certificate" ||
    pathname.startsWith("/certificate/");

  const isStaffTool =
    pathname === "/certificates" || pathname.startsWith("/certificates/");

  if (maintenance && !isStaffPortal && !isStaffTool) {
    return (
      <main className="maintenance-screen">
        <div className="maintenance-inner">
          <div className="maintenance-brand">
            <span className="maintenance-mark" aria-hidden="true">
              27
            </span>
            <div>
              <b>{site.name}</b>
              <small>{site.tagline}</small>
            </div>
          </div>

          <div className="maintenance-panel">
            <span className="maintenance-kicker">Maintenance mode</span>
            <h1>Under maintenance</h1>
            <p className="maintenance-lead">We&apos;ll be back soon.</p>
            <p className="maintenance-copy">
              The {site.name} website is getting a quick update. Please check back in a
              little while.
            </p>
          </div>

          <p className="maintenance-foot">
            {site.name} / {site.dates}
          </p>
        </div>
      </main>
    );
  }

  if (bare) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar site={site} liveNotice={liveNotice} />
      <main>{children}</main>
      <Footer site={site} />
    </>
  );
}
