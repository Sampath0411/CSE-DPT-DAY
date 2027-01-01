"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  ExternalLink,
  MessageCircle,
  Printer,
  RefreshCw,
  ScanLine,
  Search,
  Trash2,
} from "lucide-react";
import type { SiteContent } from "@/data/site";
import type { StaffRole } from "@/lib/auth";
import type { Registration } from "@/lib/registrations";
import { formatPhone } from "@/lib/registration-rules";
import QrSendModal from "@/components/staff/QrSendModal";
import QrScanModal from "@/components/staff/QrScanModal";

interface Props {
  registrations: Registration[];
  content: SiteContent;
  role: StaffRole;
  loading: boolean;
  error: string | null;
  onReload: () => void | Promise<void>;
  onLocalUpdate: (registration: Registration) => void;
  onLocalDelete: (id: string) => void;
}

type StatusFilter = "all" | "not-checked" | "checked" | "qr-pending" | "qr-sent";

function csvCell(value: string) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function when(iso: string | null) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function RegistrationsPanel({
  registrations,
  content,
  role,
  loading,
  error,
  onReload,
  onLocalUpdate,
  onLocalDelete,
}: Props) {
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [qrOpen, setQrOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const eventNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const event of content.events) map[event.slug] = event.name;
    return map;
  }, [content.events]);

  const eventCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const reg of registrations) counts[reg.eventSlug] = (counts[reg.eventSlug] ?? 0) + 1;
    return counts;
  }, [registrations]);

  const stats = useMemo(() => {
    let checkedIn = 0;
    let qrSent = 0;
    const phones = new Set<string>();
    for (const reg of registrations) {
      if (reg.checkedInAt) checkedIn += 1;
      if (reg.qrSentAt) qrSent += 1;
      phones.add(reg.phone);
    }
    return {
      total: registrations.length,
      checkedIn,
      qrSent,
      phones: phones.size,
      events: Object.keys(eventCounts).length,
    };
  }, [registrations, eventCounts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (eventFilter !== "all" && reg.eventSlug !== eventFilter) return false;
      if (statusFilter === "not-checked" && reg.checkedInAt) return false;
      if (statusFilter === "checked" && !reg.checkedInAt) return false;
      if (statusFilter === "qr-pending" && reg.qrSentAt) return false;
      if (statusFilter === "qr-sent" && !reg.qrSentAt) return false;
      if (!q) return true;
      const haystack = [
        reg.fullName,
        reg.email,
        reg.phone,
        `91${reg.phone}`,
        reg.regNumber,
        reg.passCode,
        reg.teamName,
        ...reg.teammates.map((mate) => `${mate.name} ${mate.email}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [registrations, query, eventFilter, statusFilter]);

  // Drop a stale QR modal if the role changes (for example after logging out).
  useEffect(() => {
    if (role !== "admin" && qrOpen) setQrOpen(false);
  }, [role, qrOpen]);

  async function toggleCheckIn(reg: Registration) {
    setActionError(null);
    setBusyId(reg.id);
    try {
      const res = await fetch(`/api/staff/registrations/${reg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkedIn: !reg.checkedInAt }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        registration?: Registration;
        error?: string;
      };
      if (!res.ok || !data.registration) {
        setActionError(data.error ?? "Could not update check-in.");
        return;
      }
      onLocalUpdate(data.registration);
    } catch {
      setActionError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteRegistration(reg: Registration) {
    const eventName = eventNames[reg.eventSlug] ?? reg.eventSlug;
    const confirmed = window.confirm(
      `Delete ${reg.fullName}'s registration for ${eventName}? This cannot be undone.`,
    );
    if (!confirmed) return;
    setActionError(null);
    setBusyId(reg.id);
    try {
      const res = await fetch(`/api/staff/registrations/${reg.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setActionError(data.error ?? "Could not delete the registration.");
        return;
      }
      onLocalDelete(reg.id);
    } catch {
      setActionError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusyId(null);
    }
  }

  function exportCsv() {
    const header = [
      "Registered at",
      "Event",
      "Event slug",
      "Pass code",
      "Full name",
      "Registration number",
      "Phone",
      "Email",
      "Year of study",
      "Team name",
      "Teammates",
      "Checked in at",
      "QR sent at",
      "QR sent via",
    ];
    const rows = filtered.map((reg) => [
      when(reg.createdAt),
      eventNames[reg.eventSlug] ?? reg.eventSlug,
      reg.eventSlug,
      reg.passCode,
      reg.fullName,
      reg.regNumber,
      `+91${reg.phone}`,
      reg.email,
      reg.year,
      reg.teamName,
      reg.teammates.map((mate) => `${mate.name} <${mate.email}>`).join("; "),
      when(reg.checkedInAt),
      when(reg.qrSentAt),
      reg.qrSentVia ?? "",
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => csvCell(String(cell))).join(","))
      .join("\r\n");
    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cse2k27-registrations-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const certHref =
    eventFilter === "all"
      ? "/certificates"
      : `/certificates?event=${encodeURIComponent(eventFilter)}`;

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Registrations desk</h1>
          <p>
            Every registration from the public form lands here live. Search by name, phone,
            pass code or team, scan a pass QR to check students in at the desk, export the
            list, and print certificates.{" "}
            {role === "admin"
              ? "Sending QR passes and deleting registrations are admin-only."
              : "Sending QR passes and deleting registrations are done by the main admin."}
          </p>
        </div>
        <div className="admin-editor-actions">
          <button
            type="button"
            className="btn btn-coral btn-sm"
            onClick={() => {
              setScanOpen(true);
              void onReload();
            }}
          >
            <ScanLine size={15} />
            Scan QR pass
          </button>
          <button
            type="button"
            className="admin-link"
            onClick={() => void onReload()}
            disabled={loading}
          >
            <RefreshCw size={13} /> Refresh
          </button>
          {role === "admin" && (
            <button
              type="button"
              className="btn btn-coral btn-sm"
              onClick={() => setQrOpen(true)}
              disabled={registrations.length === 0}
            >
              <MessageCircle size={15} />
              Send QR passes
            </button>
          )}
        </div>
      </div>

      <div className="reg-stats">
        <div className="reg-stat">
          <span>Total registrations</span>
          <b>{stats.total}</b>
          <small>{stats.events} event{stats.events === 1 ? "" : "s"} with sign-ups</small>
        </div>
        <div className="reg-stat">
          <span>Checked in</span>
          <b>{stats.checkedIn}</b>
          <small>{Math.max(0, stats.total - stats.checkedIn)} still to arrive</small>
        </div>
        <div className="reg-stat">
          <span>QR passes sent</span>
          <b>{stats.qrSent}</b>
          <small>{Math.max(0, stats.total - stats.qrSent)} not marked sent</small>
        </div>
        <div className="reg-stat">
          <span>Phone numbers</span>
          <b>{stats.phones}</b>
          <small>One WhatsApp message per number</small>
        </div>
      </div>

      {error && (
        <div className="admin-alert error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void onReload()}>
            Retry
          </button>
        </div>
      )}

      {actionError && (
        <div className="admin-alert error" role="alert">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss">
            Close
          </button>
        </div>
      )}

      <div className="reg-toolbar">
        <label className="reg-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, phone, pass code, registration no. or team"
            aria-label="Search registrations"
          />
        </label>
        <select
          value={eventFilter}
          onChange={(event) => setEventFilter(event.target.value)}
          aria-label="Filter by event"
        >
          <option value="all">All events ({registrations.length})</option>
          {content.events.map((event) => (
            <option key={event.slug} value={event.slug}>
              {event.name} ({eventCounts[event.slug] ?? 0})
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          aria-label="Filter by status"
        >
          <option value="all">Any status</option>
          <option value="not-checked">Not checked in</option>
          <option value="checked">Checked in</option>
          <option value="qr-pending">QR not sent</option>
          <option value="qr-sent">QR sent</option>
        </select>
        <button
          type="button"
          className="admin-icon-btn"
          onClick={exportCsv}
          disabled={filtered.length === 0}
        >
          <Download size={14} /> Export CSV ({filtered.length})
        </button>
        <Link href={certHref} target="_blank" rel="noreferrer" className="admin-icon-btn">
          <Printer size={14} /> Print certificates
        </Link>
      </div>

      {loading && registrations.length === 0 ? (
        <div className="admin-empty">Loading registrations...</div>
      ) : registrations.length === 0 ? (
        <div className="admin-empty">
          No registrations yet. They show up here the moment a student submits the form on
          the public Register page.
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-empty">
          No registrations match this search or filter. Clear the filters to see all{" "}
          {registrations.length}.
        </div>
      ) : (
        <>
          <p className="reg-count-line" aria-live="polite">
            Showing {filtered.length} of {registrations.length} registrations
          </p>
          <div className="reg-list">
            {filtered.map((reg) => {
              const busy = busyId === reg.id;
              const eventName = eventNames[reg.eventSlug] ?? reg.eventSlug;
              return (
                <article className="reg-row" key={reg.id}>
                  <div className="reg-row-top">
                    <h2 className="reg-name">{reg.fullName}</h2>
                    <span className="admin-pill muted">{eventName}</span>
                    {reg.checkedInAt ? (
                      <span className="reg-badge ok">
                        <Check size={11} /> Checked in
                      </span>
                    ) : (
                      <span className="reg-badge">Not checked in</span>
                    )}
                    {reg.qrSentAt ? (
                      <span className="reg-badge ok">
                        <Check size={11} /> QR sent
                      </span>
                    ) : (
                      <span className="reg-badge warn">QR not sent</span>
                    )}
                  </div>
                  <p className="reg-sub">
                    {reg.passCode} / registered {when(reg.createdAt)}
                    {reg.qrSentAt ? ` / QR sent ${when(reg.qrSentAt)}` : ""}
                  </p>
                  <div className="reg-details">
                    <span>
                      Email <b>{reg.email}</b>
                    </span>
                    <span>
                      Phone <b>{formatPhone(reg.phone)}</b>
                    </span>
                    <span>
                      Reg. no <b>{reg.regNumber}</b>
                    </span>
                    <span>
                      Year <b>{reg.year}</b>
                    </span>
                    {reg.teamName && (
                      <span>
                        Team <b>{reg.teamName}</b>
                      </span>
                    )}
                    {reg.teammates.length > 0 && (
                      <span>
                        Teammates{" "}
                        <b>
                          {reg.teammates
                            .map((mate) => `${mate.name} (${mate.email})`)
                            .join(", ")}
                        </b>
                      </span>
                    )}
                  </div>
                  <div className="reg-actions">
                    <button
                      type="button"
                      className={`admin-icon-btn ${reg.checkedInAt ? "" : "solid"}`}
                      onClick={() => void toggleCheckIn(reg)}
                      disabled={busy}
                    >
                      <Check size={14} />
                      {reg.checkedInAt ? "Undo check-in" : "Check in"}
                    </button>
                    <Link
                      href={`/pass/${reg.passCode}`}
                      target="_blank"
                      rel="noreferrer"
                      className="admin-icon-btn"
                    >
                      <ExternalLink size={14} /> View pass
                    </Link>
                    <Link
                      href={`/certificates?ids=${reg.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="admin-icon-btn"
                    >
                      <Printer size={14} /> Certificate
                    </Link>
                    {role === "admin" && (
                      <button
                        type="button"
                        className="admin-icon-btn danger"
                        onClick={() => void deleteRegistration(reg)}
                        disabled={busy}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {scanOpen && (
        <QrScanModal
          registrations={registrations}
          eventNames={eventNames}
          onClose={() => setScanOpen(false)}
          onUpdated={onLocalUpdate}
        />
      )}

      {qrOpen && role === "admin" && (
        <QrSendModal
          site={content.site}
          events={content.events}
          registrations={registrations}
          onClose={() => setQrOpen(false)}
          onMarked={async () => {
            await onReload();
          }}
        />
      )}
    </section>
  );
}
