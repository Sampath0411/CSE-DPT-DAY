"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Save, Trash2, UserCheck, UserX, X } from "lucide-react";
import type { Staff } from "@/lib/auth";
import { initials } from "@/components/site/helpers";

interface EditingOrganizer {
  id: string | null;
  name: string;
  username: string;
  password: string;
  active: boolean;
}

function lastLogin(iso: string | null) {
  if (!iso) return "Never logged in";
  try {
    return `Last login ${new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  } catch {
    return `Last login ${iso}`;
  }
}

export default function OrganizersPanel({
  onStatus,
}: {
  onStatus: (status: { kind: "ok" | "error"; text: string } | null) => void;
}) {
  const [list, setList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditingOrganizer | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/organizers", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { staff?: Staff[]; error?: string };
      if (!res.ok || !data.staff) {
        setError(data.error ?? "Could not load organizer accounts.");
        return;
      }
      setList(data.staff);
    } catch {
      setError("Could not reach the server. Is the site running?");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function startNew() {
    setEditing({ id: null, name: "", username: "", password: "", active: true });
    setSaveError(null);
    onStatus(null);
  }

  function startEdit(member: Staff) {
    setEditing({
      id: member.id,
      name: member.name,
      username: member.username,
      password: "",
      active: member.active,
    });
    setSaveError(null);
    onStatus(null);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setSaveError(null);

    const name = editing.name.trim();
    const username = editing.username.trim().toLowerCase();
    if (name.length < 2) {
      setSaveError("Enter the organizer's name.");
      return;
    }
    if (!username) {
      setSaveError("Enter a username.");
      return;
    }
    if (!editing.id && editing.password.length < 8) {
      setSaveError("Set a password of at least 8 characters for the new organizer.");
      return;
    }
    if (editing.id && editing.password.length > 0 && editing.password.length < 8) {
      setSaveError("The new password must be at least 8 characters, or leave it blank to keep the current one.");
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editing.id);
      const res = await fetch(
        isEdit ? `/api/admin/organizers/${editing.id}` : "/api/admin/organizers",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isEdit
              ? {
                  name,
                  username,
                  active: editing.active,
                  ...(editing.password ? { password: editing.password } : {}),
                }
              : { name, username, password: editing.password },
          ),
        },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setSaveError(data.error ?? "Could not save the organizer.");
        return;
      }
      onStatus({
        kind: "ok",
        text: isEdit ? "Organizer updated." : "Organizer account created. Share the username and password with them directly.",
      });
      setEditing(null);
      await load();
    } catch {
      setSaveError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(member: Staff) {
    setBusyId(member.id);
    onStatus(null);
    try {
      const res = await fetch(`/api/admin/organizers/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !member.active }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onStatus({ kind: "error", text: data.error ?? "Could not update the account." });
        return;
      }
      onStatus({
        kind: "ok",
        text: !member.active
          ? `${member.name} can log in again.`
          : `${member.name} is disabled and signed out everywhere.`,
      });
      await load();
    } catch {
      onStatus({ kind: "error", text: "Could not reach the server." });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(member: Staff) {
    const confirmed = window.confirm(
      `Delete the organizer account for ${member.name} (@${member.username})? Their registrations desk access ends immediately.`,
    );
    if (!confirmed) return;
    setBusyId(member.id);
    onStatus(null);
    try {
      const res = await fetch(`/api/admin/organizers/${member.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        onStatus({ kind: "error", text: data.error ?? "Could not delete the organizer." });
        return;
      }
      onStatus({ kind: "ok", text: `Deleted the organizer account for ${member.name}.` });
      if (editing?.id === member.id) setEditing(null);
      await load();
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
          <h1>Organizers</h1>
          <p>
            Organizer accounts sign in at <code>/organizer</code>. They can edit site
            content and run the registrations desk (search, check-in, CSV, certificates)
            but cannot manage organizers, change admin credentials, delete registrations,
            pause registrations, reset defaults or send QR passes.
          </p>
        </div>
        <button type="button" className="btn btn-coral btn-sm" onClick={startNew}>
          <Plus size={15} />
          New organizer
        </button>
      </div>

      {editing && (
        <form className="staff-editor" onSubmit={handleSave}>
          <div className="staff-editor-head">
            <div>
              <h2>{editing.id ? "Edit organizer" : "New organizer"}</h2>
              <p>
                {editing.id
                  ? "Update the name, username or password. Saving a new password signs this organizer out everywhere."
                  : "Create a separate login for an organizer. Usernames are lowercase letters, numbers, dots, underscores or hyphens."}
              </p>
            </div>
            <button
              type="button"
              className="qr-close"
              onClick={() => setEditing(null)}
              aria-label="Close organizer editor"
            >
              <X size={17} />
            </button>
          </div>

          <div className="admin-grid">
            <div className="admin-field">
              <label htmlFor="org-name">Name</label>
              <input
                id="org-name"
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="e.g. Priya Sharma"
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="org-username">Username</label>
              <input
                id="org-username"
                type="text"
                autoCapitalize="none"
                value={editing.username}
                onChange={(e) => setEditing({ ...editing, username: e.target.value })}
                placeholder="e.g. priya.desk"
                required
              />
            </div>
            <div className="admin-field">
              <label htmlFor="org-password">
                {editing.id ? "New password (optional)" : "Password"}
              </label>
              <input
                id="org-password"
                type="password"
                autoComplete="new-password"
                value={editing.password}
                onChange={(e) => setEditing({ ...editing, password: e.target.value })}
                placeholder={editing.id ? "Leave blank to keep current password" : "At least 8 characters"}
              />
              <small>
                {editing.id
                  ? "Leave blank to keep the current password."
                  : "Share this password with the organizer directly. It is stored hashed."}
              </small>
            </div>
            {editing.id && (
              <div className="admin-field">
                <label>Account status</label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  />
                  <span>Account can log in</span>
                </label>
              </div>
            )}
          </div>

          {saveError && (
            <div className="admin-alert error" role="alert">
              <span>{saveError}</span>
            </div>
          )}

          <div className="admin-editor-foot">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
              <Save size={15} />
              {saving ? "Saving..." : editing.id ? "Save organizer" : "Create organizer"}
            </button>
          </div>
        </form>
      )}

      {loading && list.length === 0 ? (
        <div className="admin-empty">Loading staff accounts...</div>
      ) : error ? (
        <div className="admin-alert error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : (
        <div className="admin-event-list">
          {list.map((member) => (
            <article className="admin-event-row" key={member.id}>
              <span className="staff-avatar" aria-hidden="true">
                {initials(member.name) || "?"}
              </span>
              <div className="admin-event-main">
                <div className="admin-event-title">
                  <h2>{member.name}</h2>
                  <span className={`admin-pill ${member.role === "admin" ? "" : "muted"}`}>
                    {member.role === "admin" ? "Main admin" : "Organizer"}
                  </span>
                  {!member.active && <span className="reg-badge warn">Disabled</span>}
                </div>
                <p className="admin-event-meta">
                  @{member.username} / {lastLogin(member.lastLoginAt)}
                </p>
              </div>
              {member.role === "organizer" ? (
                <div className="admin-event-actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => startEdit(member)}
                    disabled={busyId === member.id}
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => void toggleActive(member)}
                    disabled={busyId === member.id}
                  >
                    {member.active ? <UserX size={14} /> : <UserCheck size={14} />}
                    {member.active ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn danger"
                    onClick={() => void remove(member)}
                    disabled={busyId === member.id}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              ) : (
                <div className="admin-event-actions">
                  <span className="staff-row-note">Managed in Settings</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
