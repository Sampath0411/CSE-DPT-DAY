"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Send,
  Share2,
  X,
} from "lucide-react";
import type { FestEvent, SiteSettings } from "@/data/site";
import type { Registration } from "@/lib/registrations";
import { buildPassImage, dataUrlToFile, type PassImageItem } from "@/components/staff/passImage";

interface PhoneGroup {
  phone: string;
  name: string;
  items: PassImageItem[];
  allSent: boolean;
}

type Filter = "pending" | "all" | "sent";

function buildCaption(group: PhoneGroup, site: SiteSettings) {
  const firstName = group.name.split(" ")[0] || "there";
  if (group.items.length === 1) {
    const item = group.items[0];
    const eventName = item.event?.name ?? item.registration.eventSlug;
    return [
      `Hi ${firstName}, here is your entry pass for ${eventName} at ${site.name} (${site.dates}).`,
      `Pass code: ${item.registration.passCode}`,
      "Scan at entry. Show this QR at the registration desk.",
    ].join("\n");
  }
  const lines = group.items
    .map((item, index) => {
      const eventName = item.event?.name ?? item.registration.eventSlug;
      return `${index + 1}. ${eventName} / Pass ${item.registration.passCode}`;
    })
    .join("\n");
  return [
    `Hi ${firstName}, here are your entry passes for ${site.name} (${site.dates}):`,
    "",
    lines,
    "",
    "Scan at entry. Show the QR for each event at the registration desk.",
  ].join("\n");
}

function filenameFor(site: SiteSettings, phone: string, count: number) {
  const base = site.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
  return `${base || "fest"}-${phone}-${count > 1 ? "passes" : "pass"}.png`;
}

export default function QrSendModal({
  site,
  events,
  registrations,
  onClose,
  onMarked,
}: {
  site: SiteSettings;
  events: FestEvent[];
  registrations: Registration[];
  onClose: () => void;
  onMarked: () => void | Promise<void>;
}) {
  const [filter, setFilter] = useState<Filter>("pending");
  const [query, setQuery] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [dataUrl, setDataUrl] = useState("");
  const [building, setBuilding] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [marking, setMarking] = useState(false);

  const groups = useMemo<PhoneGroup[]>(() => {
    const eventMap = new Map(events.map((event) => [event.slug, event]));
    const map = new Map<string, Registration[]>();
    for (const reg of registrations) {
      const list = map.get(reg.phone) ?? [];
      list.push(reg);
      map.set(reg.phone, list);
    }
    const result: PhoneGroup[] = [];
    for (const [phone, regs] of map) {
      const sorted = [...regs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      result.push({
        phone,
        name: sorted[0]?.fullName ?? "Participant",
        items: sorted.map((registration) => ({
          registration,
          event: eventMap.get(registration.eventSlug),
        })),
        allSent: sorted.every((reg) => Boolean(reg.qrSentAt)),
      });
    }
    // Pending numbers first, then newest sign-ups.
    return result.sort((a, b) => {
      if (a.allSent !== b.allSent) return a.allSent ? 1 : -1;
      return (b.items[0]?.registration.createdAt ?? "").localeCompare(
        a.items[0]?.registration.createdAt ?? "",
      );
    });
  }, [registrations, events]);

  const pendingCount = groups.filter((group) => !group.allSent).length;
  const sentCount = groups.length - pendingCount;

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.filter((group) => {
      if (filter === "pending" && group.allSent) return false;
      if (filter === "sent" && !group.allSent) return false;
      if (!q) return true;
      if (group.name.toLowerCase().includes(q)) return true;
      if (group.phone.includes(q)) return true;
      return group.items.some((item) => {
        const haystack = `${item.registration.passCode} ${item.registration.email} ${
          item.event?.name ?? item.registration.eventSlug
        }`.toLowerCase();
        return haystack.includes(q);
      });
    });
  }, [groups, filter, query]);

  const selectedGroup = groups.find((group) => group.phone === selectedPhone) ?? null;

  // Pick a default group when the modal opens or the list changes.
  useEffect(() => {
    if (selectedPhone && groups.some((group) => group.phone === selectedPhone)) return;
    const first = visibleGroups[0] ?? groups[0] ?? null;
    setSelectedPhone(first?.phone ?? null);
  }, [groups, visibleGroups, selectedPhone]);

  // Keep the selection visible when the filter hides it.
  useEffect(() => {
    if (!selectedGroup) return;
    if (visibleGroups.some((group) => group.phone === selectedGroup.phone)) return;
    if (visibleGroups.length > 0) setSelectedPhone(visibleGroups[0].phone);
  }, [filter, query, visibleGroups, selectedGroup]);

  const itemsKey = selectedGroup
    ? `${selectedGroup.phone}:${selectedGroup.items.map((item) => item.registration.id).join(",")}`
    : "";

  useEffect(() => {
    if (!selectedGroup) {
      setDataUrl("");
      return;
    }
    let cancelled = false;
    setBuilding(true);
    setImageError(null);
    setDataUrl("");
    buildPassImage({
      site,
      items: selectedGroup.items,
      origin: window.location.origin,
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setImageError(error instanceof Error ? error.message : "Could not build the QR image.");
        }
      })
      .finally(() => {
        if (!cancelled) setBuilding(false);
      });
    return () => {
      cancelled = true;
    };
    // Rebuild only when the selected phone or its list of passes changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, site]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Clear stale feedback when the admin deliberately picks another number.
  // Auto-advancing after "Mark as sent" keeps the confirmation on screen.
  // (Message is reset in the group, tab and search handlers.)

  const caption = selectedGroup ? buildCaption(selectedGroup, site) : "";
  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function";

  const handleShare = async () => {
    if (!selectedGroup || !dataUrl) return;
    setMessage(null);
    try {
      const file = dataUrlToFile(
        dataUrl,
        filenameFor(site, selectedGroup.phone, selectedGroup.items.length),
      );
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${site.name} entry pass`,
          text: caption,
        });
        setMessage({
          kind: "ok",
          text: "Shared. Mark this number as sent once the message is delivered.",
        });
      } else {
        setMessage({
          kind: "error",
          text: "This browser cannot attach the image through the share sheet. Download the QR image and attach it in WhatsApp instead.",
        });
      }
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setMessage({ kind: "error", text: "Sharing failed. Try downloading the QR image instead." });
    }
  };

  const handleDownload = () => {
    if (!selectedGroup || !dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filenameFor(site, selectedGroup.phone, selectedGroup.items.length);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopy = async () => {
    if (!caption) return;
    try {
      await navigator.clipboard.writeText(caption);
      setMessage({ kind: "ok", text: "Message copied. Paste it in the WhatsApp chat with the QR image." });
    } catch {
      setMessage({ kind: "error", text: "Could not copy automatically. Select the message text and copy it." });
    }
  };

  const handleWhatsApp = () => {
    if (!selectedGroup) return;
    const url = `https://wa.me/91${selectedGroup.phone}?text=${encodeURIComponent(caption)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setMessage({
      kind: "ok",
      text: "WhatsApp chat opened in a new tab. Attach the QR image there, then mark this number as sent.",
    });
  };

  const handleMarkSent = async () => {
    if (!selectedGroup) return;
    setMarking(true);
    setMessage(null);
    try {
      const ids = selectedGroup.items.map((item) => item.registration.id);
      const res = await fetch("/api/staff/registrations/qr-sent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, via: "whatsapp" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; updated?: number };
      if (!res.ok) {
        setMessage({ kind: "error", text: data.error ?? "Could not mark this number as sent." });
        return;
      }
      // Move to the next phone number that still needs its pass.
      const nextPending =
        groups.find((group) => group.phone !== selectedGroup.phone && !group.allSent) ?? null;
      setMessage({
        kind: "ok",
        text: `Marked ${ids.length} pass${ids.length === 1 ? "" : "es"} for +91 ${selectedGroup.phone} as sent.`,
      });
      await onMarked();
      if (nextPending) setSelectedPhone(nextPending.phone);
    } catch {
      setMessage({ kind: "error", text: "Could not reach the server. Try again." });
    } finally {
      setMarking(false);
    }
  };

  return (
    <div
      className="qr-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="qr-modal" role="dialog" aria-modal="true" aria-label="Send QR passes on WhatsApp">
        <div className="qr-modal-head">
          <div>
            <span className="admin-kicker">Admin only / QR desk</span>
            <h2>Send QR passes</h2>
            <p>
              One message per phone number. Students registered for several events get
              one image with every event and pass listed.
            </p>
          </div>
          <button type="button" className="qr-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="qr-modal-body">
          <aside className="qr-groups">
            <div className="qr-filters">
              <div className="qr-tabs" role="tablist" aria-label="Filter phone numbers">
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === "pending"}
                  className={filter === "pending" ? "active" : ""}
                  onClick={() => setFilter("pending")}
                >
                  Pending <span>{pendingCount}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === "all"}
                  className={filter === "all" ? "active" : ""}
                  onClick={() => setFilter("all")}
                >
                  All <span>{groups.length}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === "sent"}
                  className={filter === "sent" ? "active" : ""}
                  onClick={() => setFilter("sent")}
                >
                  Sent <span>{sentCount}</span>
                </button>
              </div>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, phone or pass code"
                aria-label="Search phone numbers"
              />
            </div>

            <div className="qr-group-list">
              {visibleGroups.length === 0 && (
                <div className="qr-empty">
                  {filter === "pending"
                    ? "Every phone number has been marked as sent."
                    : "No phone numbers match this filter."}
                </div>
              )}
              {visibleGroups.map((group) => (
                <button
                  key={group.phone}
                  type="button"
                  className={`qr-group ${group.phone === selectedPhone ? "active" : ""}`}
                  onClick={() => setSelectedPhone(group.phone)}
                >
                  <b>{group.name}</b>
                  <span>+91 {group.phone}</span>
                  <em>
                    {group.items.length} pass{group.items.length === 1 ? "" : "es"} /{" "}
                    {group.items
                      .map((item) => item.event?.name ?? item.registration.eventSlug)
                      .join(", ")}
                  </em>
                  <i className={group.allSent ? "sent" : "pending"}>
                    {group.allSent ? "Sent" : "Pending"}
                  </i>
                </button>
              ))}
            </div>
          </aside>

          <section className="qr-preview">
            {!selectedGroup ? (
              <div className="qr-empty">Pick a phone number to preview its QR pass image.</div>
            ) : (
              <>
                <div className="qr-preview-head">
                  <div>
                    <strong>{selectedGroup.name}</strong>
                    <span>
                      +91 {selectedGroup.phone} / {selectedGroup.items.length} pass
                      {selectedGroup.items.length === 1 ? "" : "es"}
                    </span>
                  </div>
                  {selectedGroup.allSent && (
                    <span className="reg-badge ok">
                      <Check size={11} /> Sent
                    </span>
                  )}
                </div>

                {building && <div className="qr-image-loading">Building the QR image...</div>}
                {imageError && (
                  <div className="admin-alert error" role="alert">
                    {imageError}
                  </div>
                )}
                {dataUrl && (
                  // Local PNG data URL built in the browser; no remote image optimisation.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="qr-image"
                    src={dataUrl}
                    alt={`QR passes for ${selectedGroup.name}`}
                  />
                )}

                <div className="qr-caption" aria-label="WhatsApp message">
                  {caption}
                </div>

                <div className="qr-actions">
                  {canShareFiles && (
                    <button
                      type="button"
                      className="btn btn-coral btn-sm"
                      onClick={handleShare}
                      disabled={!dataUrl}
                    >
                      <Share2 size={15} />
                      Share QR photo
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleDownload}
                    disabled={!dataUrl}
                  >
                    <Download size={15} />
                    Download QR image
                  </button>
                  <button
                    type="button"
                    className="btn btn-coral btn-sm"
                    onClick={handleWhatsApp}
                  >
                    <MessageCircle size={15} />
                    Open WhatsApp chat
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopy}>
                    <Copy size={15} />
                    Copy message
                  </button>
                  <button
                    type="button"
                    className="btn btn-ink-outline btn-sm"
                    onClick={handleMarkSent}
                    disabled={marking || selectedGroup.allSent}
                  >
                    {selectedGroup.allSent ? <Check size={15} /> : <Send size={15} />}
                    {selectedGroup.allSent
                      ? "Marked as sent"
                      : marking
                        ? "Marking..."
                        : "Mark as sent"}
                  </button>
                </div>

                {message && (
                  <div className={`admin-alert ${message.kind}`} role="status">
                    <span>{message.text}</span>
                  </div>
                )}

                <ol className="qr-steps">
                  <li>
                    <b>1</b>{" "}
                    {canShareFiles
                      ? "On a phone, Share QR photo opens the share sheet with the image and message attached. Pick WhatsApp and the student's chat."
                      : "This browser cannot attach images directly. Download the QR image first."}
                  </li>
                  <li>
                    <b>2</b>{" "}
                    <span>
                      On desktop, open the WhatsApp chat (the message is pre-filled), attach the
                      downloaded QR image, and check the message says Scan at entry.{" "}
                      <a
                        href={`https://wa.me/91${selectedGroup.phone}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        wa.me/91{selectedGroup.phone} <ExternalLink size={11} />
                      </a>
                    </span>
                  </li>
                  <li>
                    <b>3</b> Mark as sent so the registration desk knows this number is done.
                  </li>
                </ol>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
