"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, RefreshCw, Search, Wallet } from "lucide-react";
import type { Student } from "@/lib/students";
import { formatPhone } from "@/lib/registration-rules";
import { initials } from "@/components/site/helpers";

function joinedOn(iso: string) {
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

export default function StudentsPanel({
  onStatus,
}: {
  onStatus: (status: { kind: "ok" | "error"; text: string } | null) => void;
}) {
  const [list, setList] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/students", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as {
        students?: Student[];
        error?: string;
      };
      if (!res.ok || !data.students) {
        setError(data.error ?? "Could not load student accounts.");
        return;
      }
      setList(data.students);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((student) =>
      [
        student.fullName,
        student.email,
        student.phone,
        `91${student.phone}`,
        student.regNumber,
        student.year,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [list, query]);

  const stats = useMemo(() => {
    const paid = list.filter((student) => student.feePaid).length;
    return { total: list.length, paid, pending: list.length - paid };
  }, [list]);

  async function toggleFee(student: Student) {
    const nextPaid = !student.feePaid;
    setBusyId(student.id);
    onStatus(null);
    try {
      const res = await fetch(`/api/admin/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feePaid: nextPaid }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        student?: Student;
        error?: string;
      };
      if (!res.ok || !data.student) {
        onStatus({ kind: "error", text: data.error ?? "Could not update the fee status." });
        return;
      }
      const updated = data.student;
      setList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      onStatus({
        kind: "ok",
        text: updated.feePaid
          ? `${updated.fullName}'s fee is marked as paid. They can register for events now.`
          : `${updated.fullName}'s fee is marked as unpaid. Event registration is blocked.`,
      });
    } catch {
      onStatus({ kind: "error", text: "Could not reach the server." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h1>Students</h1>
          <p>
            Only the main admin can mark a student&apos;s fee as paid. Students whose fee
            is not marked see &quot;Please pay the fee amount&quot; on the Register page
            and cannot register for any event until you mark their fee here.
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

      <div className="reg-stats">
        <div className="reg-stat">
          <span>Student accounts</span>
          <b>{stats.total}</b>
          <small>Everyone who created an account</small>
        </div>
        <div className="reg-stat">
          <span>Fee marked</span>
          <b>{stats.paid}</b>
          <small>Can register for events</small>
        </div>
        <div className="reg-stat">
          <span>Fee pending</span>
          <b>{stats.pending}</b>
          <small>Blocked from registering</small>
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
            placeholder="Search name, email, phone or registration no."
            aria-label="Search students"
          />
        </label>
      </div>

      {loading && list.length === 0 ? (
        <div className="admin-empty">Loading students...</div>
      ) : list.length === 0 ? (
        <div className="admin-empty">
          No student accounts yet. They appear here as soon as a student signs up on the
          Register page.
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-empty">
          No students match this search. Clear the search to see all {list.length}.
        </div>
      ) : (
        <>
          <p className="reg-count-line" aria-live="polite">
            Showing {filtered.length} of {list.length} students
          </p>
          <div className="admin-event-list">
            {filtered.map((student) => {
              const busy = busyId === student.id;
              return (
                <article className="admin-event-row" key={student.id}>
                  <span className="staff-avatar" aria-hidden="true">
                    {initials(student.fullName) || "?"}
                  </span>
                  <div className="admin-event-main">
                    <div className="admin-event-title">
                      <h2>{student.fullName}</h2>
                      {student.feePaid ? (
                        <span className="reg-badge ok">
                          <Check size={11} /> Fee paid
                        </span>
                      ) : (
                        <span className="reg-badge warn">Fee pending</span>
                      )}
                    </div>
                    <p className="admin-event-meta">
                      {student.regNumber} / {student.email} /{" "}
                      {formatPhone(student.phone)} / {student.year} / joined{" "}
                      {joinedOn(student.createdAt)}
                    </p>
                    {!student.feePaid && (
                      <p className="student-fee-line">Please pay the fee amount</p>
                    )}
                  </div>
                  <div className="admin-event-actions">
                    <button
                      type="button"
                      className={student.feePaid ? "admin-icon-btn" : "btn btn-coral btn-sm"}
                      onClick={() => void toggleFee(student)}
                      disabled={busy}
                    >
                      <Wallet size={14} />
                      {busy
                        ? "Saving..."
                        : student.feePaid
                          ? "Mark fee unpaid"
                          : "Mark fee paid"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
