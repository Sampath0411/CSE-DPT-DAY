"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Award, Download, ShieldCheck } from "lucide-react";
import PassQr from "@/components/site/PassQr";
import { downloadDataUrl, passUrl, useQrDataUrl } from "@/components/site/useQr";
import type { Registration } from "@/lib/registrations";

export interface ProfileEventInfo {
  name: string;
  date: string;
  day: string;
  time: string;
  venue: string;
  teamSize: string;
  fee: string;
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export default function StudentPassCard({
  registration,
  event,
  certificateReady,
}: {
  registration: Registration;
  event: ProfileEventInfo | null;
  certificateReady: boolean;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(passUrl(registration.passCode));
  }, [registration.passCode]);

  const qrData = useQrDataUrl(url, 720);
  const eventName = event?.name ?? registration.eventSlug;

  return (
    <article className="student-event-card">
      <div className="student-event-main">
        <div className="student-event-top">
          <span className="student-event-kicker">Event pass</span>
          <span className={`pass-view-status ${registration.checkedInAt ? "checked" : ""}`}>
            {registration.checkedInAt ? (
              <>
                <ShieldCheck size={12} /> Checked in
              </>
            ) : (
              "Not checked in yet"
            )}
          </span>
        </div>

        <h3>{eventName}</h3>

        <div className="student-event-rows">
          {event && (
            <div>
              <span>When</span>
              <b>
                {event.date}, {event.day} / {event.time}
              </b>
            </div>
          )}
          {event && (
            <div>
              <span>Venue</span>
              <b>{event.venue}</b>
            </div>
          )}
          {registration.teamName && (
            <div>
              <span>Team</span>
              <b>{registration.teamName}</b>
            </div>
          )}
          {registration.teammates.length > 0 && (
            <div>
              <span>Teammates</span>
              <b>{registration.teammates.map((mate) => mate.name).join(", ")}</b>
            </div>
          )}
          <div>
            <span>Registered</span>
            <b>{formatDate(registration.createdAt)}</b>
          </div>
          <div>
            <span>Entry</span>
            <b>{event?.fee || "Free"}</b>
          </div>
        </div>

        <div className="student-event-actions">
          <Link href={`/pass/${registration.passCode}`} className="btn btn-ghost btn-sm">
            Open pass
            <ArrowUpRight size={14} />
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!qrData}
            onClick={() =>
              downloadDataUrl(qrData, `${registration.passCode}-${registration.eventSlug}-qr.png`)
            }
          >
            <Download size={14} />
            Download QR PNG
          </button>
          {certificateReady ? (
            <Link
              href={`/certificate/${registration.passCode}`}
              className="btn btn-coral btn-sm"
            >
              <Award size={14} />
              Certificate
            </Link>
          ) : (
            <span className="student-cert-pending">Certificate not released yet</span>
          )}
        </div>
      </div>

      <div className="student-event-qr">
        <PassQr value={url} code={registration.passCode} size={170} />
        <span className="student-qr-code">{registration.passCode}</span>
        <span className="student-qr-note">Scan at entry</span>
      </div>
    </article>
  );
}
