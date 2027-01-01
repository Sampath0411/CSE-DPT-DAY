"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Download, ShieldCheck } from "lucide-react";
import PassQr from "@/components/site/PassQr";
import { downloadDataUrl, passUrl, useQrDataUrl } from "@/components/site/useQr";
import type { Registration } from "@/lib/registrations";

interface PassEventInfo {
  name: string;
  date: string;
  day: string;
  time: string;
  venue: string;
  teamSize: string;
  fee: string;
}

export default function PassView({
  registration,
  event,
  siteName,
  siteDates,
  certificateReady,
}: {
  registration: Registration;
  event: PassEventInfo | null;
  siteName: string;
  siteDates: string;
  certificateReady: boolean;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl(passUrl(registration.passCode));
  }, [registration.passCode]);
  const qrData = useQrDataUrl(url, 800);
  const eventName = event?.name ?? registration.eventSlug;

  return (
    <div className="pass-view">
      <div className="pass-view-card">
        <div className="pass-view-head">
          <span>{siteName} / Entry pass</span>
          <span>{siteDates}</span>
        </div>

        <div className="pass-view-grid">
          <div className="pass-view-info">
            <span className="pass-view-kicker">Participant</span>
            <h1>{registration.fullName}</h1>
            <div className="pass-view-rows">
              <div>
                <span>Event</span>
                <b>{eventName}</b>
              </div>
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
              <div>
                <span>Registration no.</span>
                <b>{registration.regNumber}</b>
              </div>
              <div>
                <span>Year of study</span>
                <b>{registration.year}</b>
              </div>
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
                <span>Entry</span>
                <b>{event?.fee || "Free"}</b>
              </div>
            </div>
          </div>

          <div className="pass-view-qr">
            <PassQr value={url} code={registration.passCode} size={240} />
            <span className="success-pass-code">{registration.passCode}</span>
            <span className="success-scan-note">Scan at entry</span>
            {registration.checkedInAt ? (
              <span className="pass-view-status checked">
                <ShieldCheck size={13} /> Checked in
              </span>
            ) : (
              <span className="pass-view-status">Not checked in yet</span>
            )}
          </div>
        </div>

        <div className="barcode-row">
          <span className="code">{registration.passCode}</span>
          <span className="barcode" aria-hidden="true" />
        </div>
      </div>

      <div className="pass-view-actions">
        <button
          type="button"
          className="btn btn-coral btn-sm"
          disabled={!qrData}
          onClick={() =>
            downloadDataUrl(
              qrData,
              `${registration.passCode}-${registration.eventSlug}-qr.png`,
            )
          }
        >
          <Download size={15} />
          Download QR PNG
        </button>
        {certificateReady && (
          <Link
            href={`/certificate/${registration.passCode}`}
            className="btn btn-ghost btn-sm"
          >
            Download certificate
            <ArrowUpRight size={15} />
          </Link>
        )}
        {registration.teamName ? (
          <Link
            href={`/join/${registration.passCode}`}
            className="btn btn-ghost btn-sm"
          >
            Invite teammates
            <ArrowUpRight size={15} />
          </Link>
        ) : null}
        <Link href="/register" className="btn btn-ghost btn-sm">
          Register for another event
          <ArrowUpRight size={15} />
        </Link>
      </div>

      <p className="pass-view-note">
        Keep this QR ready at the registration desk. If you registered for more than
        one event, each event has its own pass code and QR.
      </p>
    </div>
  );
}
