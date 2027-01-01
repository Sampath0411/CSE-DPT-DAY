"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import type { ActivityEntry } from "@/lib/activity";

function when(iso: string) {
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

function roleLabel(role: string) {
  if (role === "admin") return "Admin";
  if (role === "organizer") return "Organizer";
  return "Public";
}

export default function ActivityPanel() {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/activity?limit=150", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as {
        entries?: ActivityEntry[];
        error?: string;
      };
      if (!res.ok || !data.entries) {
        setError(data.error ?? "Could not load the activity log.");
        return;
      }
      setEntries(data.entries);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) =>
      [
        entry.actorName,
        entry.actorUsername,
        entry.actorRole,
        entry.action,
        entry.target,
        entry.detail,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [entries, query]);

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Activity log</h1>
          <p>
            Recent desk and dashboard actions by the main admin, organizers and public
            registrations. Newest entries appear first.
          </p>
        </div>
        <div className="admin-editor-actions">
          <button
            type="button"
            className="admin-link"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="admin-alert error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void load()}>
            Retry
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
            placeholder="Search action, person, pass code or event"
            aria-label="Search activity log"
          />
        </label>
      </div>

      {loading && entries.length === 0 ? (
        <div className="admin-empty">Loading activity...</div>
      ) : entries.length === 0 ? (
        <div className="admin-empty">
          No activity recorded yet. Check-ins, QR sends, content saves and registration
          updates will appear here.
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-empty">
          No activity matches this search. Clear the search to see all {entries.length}.
        </div>
      ) : (
        <>
          <p className="reg-count-line" aria-live="polite">
            Showing {filtered.length} of {entries.length} entries
          </p>
          <div className="admin-event-list">
            {filtered.map((entry) => (
              <article className="admin-event-row activity-row" key={entry.id}>
                <div className="admin-event-main">
                  <div className="admin-event-title">
                    <h2>{entry.action}</h2>
                    <span className={`reg-badge ${entry.actorRole === "public" ? "" : "ok"}`}>
                      {roleLabel(entry.actorRole)}
                    </span>
                  </div>
                  <p className="admin-event-meta">
                    {entry.actorName} ({entry.actorUsername}) / {when(entry.createdAt)}
                  </p>
                  {entry.target || entry.detail ? (
                    <p className="activity-detail">
                      {[entry.target, entry.detail].filter(Boolean).join(" / ")}
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
