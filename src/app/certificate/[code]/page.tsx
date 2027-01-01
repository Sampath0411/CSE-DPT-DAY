import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import CertToolbar from "@/components/certificate/CertToolbar";
import CertificateSheet from "@/components/certificate/CertificateSheet";
import { getContent } from "@/lib/content";
import { getRegistrationByCode, normalizePassCode } from "@/lib/registrations";
import { allowCodeLookup } from "@/lib/lookup-limit";

export const metadata: Metadata = {
  title: "Certificate",
  robots: { index: false, follow: false },
};

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalized = normalizePassCode(decodeURIComponent(code));
  const allowed = await allowCodeLookup("certificate");
  const [content, registration] = await Promise.all([
    getContent(),
    allowed ? getRegistrationByCode(normalized) : Promise.resolve(null),
  ]);
  const released = content.controls.certificatesReleased;

  if (!registration || !released) {
    return (
      <div className="cert-page-dark">
        <div className="cert-message">
          <span className="admin-kicker">CSE 2K27 / Certificates</span>
          <h1>{registration ? "Certificates are not out yet" : "No pass found"}</h1>
          <p>
            {registration
              ? "Participation certificates have not been released yet. Keep your pass safe and check back after the fest. We will announce it on the site and Instagram."
              : `We could not find a pass with the code ${normalized || "you entered"}. Check the code on your pass page and try again.`}
          </p>
          <div className="cert-message-actions">
            <Link href={registration ? `/pass/${registration.passCode}` : "/pass"} className="btn btn-coral btn-sm">
              {registration ? "Back to my pass" : "Find your pass"}
            </Link>
            <Link href="/" className="admin-link">
              <ChevronRight size={14} /> Back to the site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cert-single">
      <CertToolbar
        backHref={`/pass/${registration.passCode}`}
        backLabel="Back to my pass"
        title={`Certificate / ${registration.fullName}`}
        note="Printing on A4 landscape works best. Save as PDF to keep a copy."
      />
      <div className="cert-scroll">
        <CertificateSheet content={content} registration={registration} />
      </div>
    </div>
  );
}
