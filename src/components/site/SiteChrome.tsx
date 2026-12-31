"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import type { SiteSettings } from "@/data/site";

export default function SiteChrome({
  site,
  children,
}: {
  site: SiteSettings;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const bare =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/organizer" ||
    pathname.startsWith("/organizer/") ||
    pathname === "/certificates" ||
    pathname.startsWith("/certificates/") ||
    pathname === "/certificate" ||
    pathname.startsWith("/certificate/");

  if (bare) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar site={site} />
      <main>{children}</main>
      <Footer site={site} />
    </>
  );
}
