"use client";

import { useState, type FormEvent } from "react";
import { RotateCcw, Save, ShieldAlert } from "lucide-react";
import type { SiteContent, SiteControls } from "@/data/site";
import type { Staff } from "@/lib/auth";

type Status = { kind: "ok" | "error"; text: string } | null;

type BoolControlKey =
  | "maintenanceMode"
  | "registrationsPaused"
  | "showCounts"
  | "certificatesReleased"
  | "liveNoticeEnabled";

const controlCopy: {
  key: BoolControlKey;
  label: string;
  hint: string;
}[] = [
  {
    key: "liveNoticeEnabled",
    label: "Show event-day live notice",
    hint: "Shows the live notice below the navbar on every public page. Use it for venue changes, delays or urgent updates during the fest.",
  },
  {
    key: "maintenanceMode",
    label: "Maintenance mode",
    hint: "Shows an Under maintenance / We'll be back soon page to every public visitor. Admin and organizer portals stay reachable so you can switch it off again.",
  },
  {
    key: "registrationsPaused",
    label: "Pause registrations",
    hint: "Temporarily stops new sign-ups on every event. Existing passes, pass lookup and check-in keep working. Event pages show Registrations paused instead of the form.",
  },
  {
    key: "showCounts",
    label: "Show live counts publicly",
    hint: "Shows how many students have registered and how many seats are left on event cards, event pages and in the register picker. Turn off to hide numbers from students.",
  },
  {
    key: "certificatesReleased",
    label: "Release certificates to students",
    hint: "Lets students download their participation certificate from their pass page. Keep this off until you are ready to hand them out.",
  },
];

export default function SettingsPanel({
  content,
  staff,
  onStatus,
  onControls,
  onReset,
  onStaffUpdated,
}: {
  content: SiteContent;
  staff: Staff;
  onStatus: (status: Status) => void;
  onControls: (controls: SiteControls) => void;
  onReset: (content: SiteContent) => void;
  onStaffUpdated: (staff: Staff) => void;
}) {
  const [controls, setControls] = useState<SiteControls>({ ...content.controls });
  const [savingControls, setSavingControls] = useState(false);

  const [name, setName] = useState(staff.name);
  const [username, setUsername] = useState(staff.username);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountError, setAccountError] = useState<string | null>(null);
  const [savingAccount, setSavingAccount] = useState(false);

  const [resetting, setResetting] = useState(false);

  async function saveControls() {
    onStatus(null);
    if (controls.liveNoticeEnabled && !controls.liveNoticeText.trim()) {
      onStatus({ kind: "error", text: "Write the live notice text before turning it on." });
      return;
    }
    setSavingControls(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(controls),
      });
      const data = (await res.json().catch(() => ({}))) as {
        controls?: SiteControls;
        error?: string;
      };
      if (!res.ok || !data.controls) {
        onStatus({ kind: "error", text: data.error ?? "Could not save the switches." });
        return;
      }
      setControls(data.controls);
      onControls(data.controls);
      onStatus({ kind: "ok", text: "Switches saved. The public site reflects them immediately." });
    } catch {
      onStatus({ kind: "error", text: "Could not reach the server." });
    } finally {
      setSavingControls(false);
    }
  }

  async function saveAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAccountError(null);
    onStatus(null);

    if (!currentPassword) {
      setAccountError("Enter your current password to confirm the change.");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setAccountError("The new password must be at least 8 characters.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setAccountError("The new password and confirmation do not match.");
      return;
    }
    if (!newPassword && username.trim().toLowerCase() === staff.username && name.trim() === staff.name) {
      setAccountError("Change your name, username or password first.");
      return;
    }

    setSavingAccount(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          currentPassword,
          ...(newPassword ? { newPassword } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { staff?: Staff; error?: string };
      if (!res.ok || !data.staff) {
        setAccountError(data.error ?? "Could not update the admin account.");
        return;
      }
      onStaffUpdated(data.staff);
      setName(data.staff.name);
      setUsername(data.staff.username);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onStatus({
        kind: "ok",
        text: "Admin account updated. Use the new details the next time you log in.",
      });
    } catch {
      setAccountError("Could not reach the server.");
    } finally {
      setSavingAccount(false);
    }
  }

  async function resetDefaults() {
    const confirmed = window.confirm(
      "Reset all site content and switches to the original defaults? Events, schedule, wall of fame, core team, FAQ, sponsors, arenas, section copy and certificate text will be replaced. Registrations and staff accounts are not touched.",
    );
    if (!confirmed) return;
    onStatus(null);
    setResetting(true);
    try {
      const res = await fetch("/api/admin/reset", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        content?: SiteContent;
        error?: string;
      };
      if (!res.ok || !data.content) {
        onStatus({ kind: "error", text: data.error ?? "Could not reset the content." });
        return;
      }
      setControls({ ...data.content.controls });
      onReset(data.content);
      onStatus({ kind: "ok", text: "Site content restored to the original defaults." });
    } catch {
      onStatus({ kind: "error", text: "Could not reach the server." });
    } finally {
      setResetting(false);
    }
  }

  return (
    <>
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h1>Site switches</h1>
            <p>
              Admin-only controls for live notices, maintenance mode, registration
              availability, public counts and student certificate downloads. Changes go
              live as soon as you save.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-coral btn-sm"
            onClick={() => void saveControls()}
            disabled={savingControls}
          >
            <Save size={15} />
            {savingControls ? "Saving..." : "Save switches"}
          </button>
        </div>

        <div className="staff-toggles">
          {controlCopy.map((item) => (
            <label
              key={item.key}
              className={`staff-toggle ${controls[item.key] ? "on" : ""}`}
            >
              <input
                type="checkbox"
                checked={controls[item.key]}
                onChange={(e) => setControls({ ...controls, [item.key]: e.target.checked })}
              />
              <span className="staff-toggle-ui" aria-hidden="true" />
              <span className="staff-toggle-text">
                <b>{item.label}</b>
                <small>{item.hint}</small>
              </span>
            </label>
          ))}
        </div>

        <div className="live-notice-editor">
          <label htmlFor="live-notice-text">Live notice text</label>
          <textarea
            id="live-notice-text"
            rows={3}
            maxLength={300}
            value={controls.liveNoticeText}
            onChange={(e) =>
              setControls({ ...controls, liveNoticeText: e.target.value })
            }
            placeholder="Example: Hackathon moved to Lab 3. Reporting at 10:00 AM."
          />
          <small>
            Up to 300 characters. Shown with a Live update label and timestamp on public
            pages when the switch is on.
            {controls.liveNoticeUpdatedAt
              ? ` Last updated: ${new Date(controls.liveNoticeUpdatedAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}.`
              : ""}
          </small>
        </div>

        <p className="staff-panel-note">
          Currently on the public site:{" "}
          <b>{content.controls.maintenanceMode ? "maintenance mode on (public site hidden)" : "live"}</b>
          ,{" "}
          <b>{content.controls.registrationsPaused ? "registrations paused" : "registrations open"}</b>
          , counts {content.controls.showCounts ? "shown" : "hidden"}, certificates{" "}
          {content.controls.certificatesReleased ? "released to students" : "not released yet"},
          live notice {content.controls.liveNoticeEnabled ? "on" : "off"}.
        </p>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h1>Main admin account</h1>
            <p>
              Change the name, username or password for the main admin login at{" "}
              <code>/admin</code>. Organizer accounts are managed in the Organizers tab.
            </p>
          </div>
        </div>

        <form onSubmit={saveAccount} noValidate>
          <div className="admin-grid">
            <div className="admin-field">
              <label htmlFor="admin-name">Display name</label>
              <input
                id="admin-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="admin-username">Username</label>
              <input
                id="admin-username"
                type="text"
                autoCapitalize="none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
              <small>3 to 32 lowercase letters, numbers, dots, underscores or hyphens.</small>
            </div>
            <div className="admin-field">
              <label htmlFor="admin-current-password">Current password</label>
              <input
                id="admin-current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Required to save any change"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="admin-new-password">New password (optional)</label>
              <input
                id="admin-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
              <small>Leave blank to keep the current password.</small>
            </div>
            <div className="admin-field">
              <label htmlFor="admin-confirm-password">Confirm new password</label>
              <input
                id="admin-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Repeat the new password"
              />
            </div>
          </div>

          {accountError && (
            <div className="admin-alert error" role="alert">
              <span>{accountError}</span>
            </div>
          )}

          <div className="admin-editor-foot">
            <button type="submit" className="btn btn-coral btn-sm" disabled={savingAccount}>
              <Save size={15} />
              {savingAccount ? "Saving..." : "Update admin account"}
            </button>
          </div>
        </form>
      </section>

      <section className="admin-panel staff-danger">
        <div className="admin-panel-head">
          <div>
            <h1>Reset to defaults</h1>
            <p>
              Restores the bundled original content: site details, banner, events,
              schedule, wall of fame, core team, FAQ, sponsors, arenas, section copy,
              certificate text and the switches above. Registrations and staff accounts
              stay untouched.
            </p>
          </div>
          <button
            type="button"
            className="admin-icon-btn danger"
            onClick={() => void resetDefaults()}
            disabled={resetting}
          >
            <RotateCcw size={14} />
            {resetting ? "Resetting..." : "Reset to defaults"}
          </button>
        </div>
        <p className="staff-panel-note">
          <ShieldAlert size={14} aria-hidden="true" /> This cannot be undone. Export your
          registrations CSV first if you need a backup.
        </p>
      </section>
    </>
  );
}
