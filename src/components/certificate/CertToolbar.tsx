"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export default function CertToolbar({
  backHref = "/pass",
  backLabel = "Back",
  title,
  note,
}: {
  backHref?: string;
  backLabel?: string;
  title: string;
  note?: string;
}) {
  return (
    <div className="cert-toolbar">
      <div className="cert-toolbar-text">
        <strong>{title}</strong>
        {note && <span>{note}</span>}
      </div>
      <div className="cert-toolbar-actions">
        <Link href={backHref} className="admin-link">
          <ArrowLeft size={14} /> {backLabel}
        </Link>
        <button type="button" className="btn btn-coral btn-sm" onClick={() => window.print()}>
          <Printer size={15} />
          Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
