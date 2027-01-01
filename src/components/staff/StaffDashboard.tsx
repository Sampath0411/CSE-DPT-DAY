"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CalendarDays,
  ClipboardList,
  Clock3,
  ExternalLink,
  House,
  LogOut,
  Megaphone,
  MessageCircleQuestionMark,
  SlidersHorizontal,
  Trophy,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { SiteContent } from "@/data/site";
import type { Staff, StaffRole } from "@/lib/auth";
import type { Registration } from "@/lib/registrations";
import ContentEditor, { type ContentTab } from "@/components/staff/ContentEditor";
import RegistrationsPanel from "@/components/staff/RegistrationsPanel";
import OrganizersPanel from "@/components/staff/OrganizersPanel";
import SettingsPanel from "@/components/staff/SettingsPanel";

interface SessionInfo {
  staff: Staff | null;
  needsSetup: boolean;
  usingDefaultPassword: boolean;
  seedUsername: string;
  available: boolean;
}

type Tab = ContentTab | "registrations" | "organizers" | "settings";

interface TabDef {
  id: Tab;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  count?: number;
}

type Status = { kind: "ok" | "error"; text: string } | null;

export default function StaffDashboard({ portal }: { portal: StaffRole }) {
  const isAdminPortal = portal === "admin";
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [content, setContent] = useState<SiteContent | null>(null);
  const [contentError, setContentError] = useState<string | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("site");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as Partial<SessionInfo>;
      setSession({
        staff: data.staff ?? null,
        needsSetup: Boolean(data.needsSetup),
        usingDefaultPassword: Boolean(data.usingDefaultPassword),
        seedUsername: data.seedUsername ?? "admin",
        available: Boolean(data.available),
      });
    } catch {
      setSession({
        staff: null,
        needsSetup: false,
        usingDefaultPassword: false,
        seedUsername: "admin",
        available: false,
      });
      setLoginError("Could not reach the server. Is the site running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const loadContent = useCallback(async () => {
    setContentError(null);
    try {
      const res = await fetch("/api/staff/content", { cache: "no-store" });
      if (res.status === 401) {
        setSession((prev) => (prev ? { ...prev, staff: null } : prev));
        setContent(null);
        setLoginError("Session expired. Log in again.");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as SiteContent & { error?: string };
      if (!res.ok || !data || !data.site) {
        setContentError(data.error ?? "Could not load content from Supabase.");
        return;
      }
      setContent(data);
    } catch {
      setContentError("Could not reach the server. Check your connection and try again.");
    }
  }, []);

  const loadRegistrations = useCallback(async () => {
    setRegLoading(true);
    setRegError(null);
    try {
      const res = await fetch("/api/staff/registrations", { cache: "no-store" });
      if (res.status === 401) {
        setSession((prev) => (prev ? { ...prev, staff: null } : prev));
        setContent(null);
        setLoginError("Session expired. Log in again.");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        registrations?: Registration[];
        error?: string;
      };
      if (!res.ok || !data.registrations) {
        setRegError(data.error ?? "Could not load registrations.");
        return;
      }
      setRegistrations(data.registrations);
    } catch {
      setRegError("Could not reach the server. Check your connection and try again.");
    } finally {
      setRegLoading(false);
    }
  }, []);

  const activeStaff = session?.staff ?? null;
  const roleMatches = Boolean(activeStaff && activeStaff.role === portal);

  useEffect(() => {
    if (roleMatches && !content && !contentError) {
      void loadContent();
    }
  }, [roleMatches, content, contentError, loadContent]);

  useEffect(() => {
    if (roleMatches && content && registrations.length === 0 && !regLoading && !regError) {
      void loadRegistrations();
    }
  }, [roleMatches, content, registrations.length, regLoading, regError, loadRegistrations]);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError(null);
    if (!username.trim() || !password) {
      setLoginError("Enter your username and password.");
      return;
    }
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, portal }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error ?? "Login failed.");
        return;
      }
      setPassword("");
      setContent(null);
      setContentError(null);
      setRegistrations([]);
      setRegError(null);
      setTab("site");
      setStatus(null);
      await loadSession();
    } catch {
      setLoginError("Could not reach the server. Is the site running?");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setSession((prev) =>
      prev
        ? { ...prev, staff: null }
        : { staff: null, needsSetup: false, usingDefaultPassword: false, seedUsername: "admin", available: true },
    );
    setContent(null);
    setContentError(null);
    setRegistrations([]);
    setRegError(null);
    setTab("site");
    setStatus(null);
    setLoginError(null);
    setPassword("");
  }

  async function persist(next: SiteContent, message: string) {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/staff/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.status === 401) {
        setSession((prev) => (prev ? { ...prev, staff: null } : prev));
        setContent(null);
        setLoginError("Session expired. Log in again.");
        return false;
      }
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        content?: SiteContent;
      };
      if (!res.ok || !data.content) {
        setStatus({ kind: "error", text: data.error ?? "Could not save changes." });
        return false;
      }
      setContent(data.content);
      setStatus({ kind: "ok", text: message });
      return true;
    } catch {
      setStatus({ kind: "error", text: "Could not reach the server." });
      return false;
    } finally {
      setSaving(false);
    }
  }

  /* ---------- login / loading / gate screens ---------- */

  if (loading) {
    return (
      <div className="admin-shell">
        <div className="admin-wrap">
          <p className="admin-loading">Checking session...</p>
        </div>
      </div>
    );
  }

  if (activeStaff && !roleMatches) {
    const correctHref = activeStaff.role === "admin" ? "/admin" : "/organizer";
    const correctLabel = activeStaff.role === "admin" ? "Open the admin dashboard" : "Open the organizer dashboard";
    return (
      <div className="admin-shell">
        <div className="admin-wrap">
          <div className="admin-login">
            <span className="admin-kicker">{isAdminPortal ? "Main admin portal" : "Organizer portal"} / CSE 2K27</span>
            <h1>Wrong portal</h1>
            <p className="admin-login-copy">
              You are signed in as <b>{activeStaff.name}</b> (@{activeStaff.username}), which is{" "}
              {activeStaff.role === "admin" ? "the main admin" : "an organizer"} account.{" "}
              {isAdminPortal
                ? "Only the main admin can use this dashboard."
                : "Organizer accounts use the organizer login, not the admin login."}
            </p>
            <div className="admin-editor-actions">
              <Link href={correctHref} className="btn btn-coral btn-sm">
                {correctLabel}
              </Link>
              <button type="button" className="admin-icon-btn" onClick={() => void handleLogout()}>
                <LogOut size={14} /> Log out
              </button>
            </div>
            <Link href="/" className="admin-back-link">
              <ArrowLeft size={14} /> Back to the site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!activeStaff) {
    return (
      <div className="admin-shell">
        <div className="admin-wrap">
          <form className="admin-login" onSubmit={handleLogin}>
            <span className="admin-kicker">
              {isAdminPortal ? "Main admin portal" : "Organizer portal"} / CSE 2K27
            </span>
            <h1>{isAdminPortal ? "Admin login" : "Organizer login"}</h1>
            <p className="admin-login-copy">
              {isAdminPortal
                ? "Sign in with the main admin account to edit all site content, run the registrations desk, manage organizers, send QR passes and change admin settings."
                : "Sign in with your organizer username and password to edit site content and work at the registrations desk: search, check-in, CSV export and certificate printing."}
            </p>

            <div className="admin-field">
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                type="text"
                autoCapitalize="none"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isAdminPortal ? "admin" : "your organizer username"}
                autoFocus
              />
            </div>
            <div className="admin-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            {loginError && (
              <div className="admin-alert error" role="alert">
                <span>{loginError}</span>
              </div>
            )}

            {session && !session.available && (
              <div className="admin-alert error" role="alert">
                <span>
                  Supabase is not configured on this server, so staff login is unavailable
                  right now. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY and reload.
                </span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-coral btn-sm"
              disabled={loggingIn || (session ? !session.available : false)}
            >
              {loggingIn ? "Checking..." : "Log in"}
            </button>

            {isAdminPortal && session?.needsSetup && (
              <p className="admin-login-hint">
                First-time setup: log in with the <code>ADMIN_USERNAME</code> (default{" "}
                <code>{session.seedUsername}</code>) and <code>ADMIN_PASSWORD</code> set on
                the server. That creates the main admin account. Change the username and
                password later in Settings.
              </p>
            )}
            {isAdminPortal && !session?.needsSetup && session?.usingDefaultPassword && (
              <p className="admin-login-hint">
                Default password is <code>cse2k27</code>. Change it in Settings after logging
                in.
              </p>
            )}
            {!isAdminPortal && (
              <p className="admin-login-hint">
                Organizer accounts are created by the main admin in the Organizers tab.
                Do not have one yet? Ask the main admin.
              </p>
            )}

            <div className="admin-login-links">
              <Link href="/" className="admin-back-link">
                <ArrowLeft size={14} /> Back to the site
              </Link>
              <Link href={isAdminPortal ? "/organizer" : "/admin"} className="admin-back-link">
                {isAdminPortal ? "Organizer login" : "Admin login"}
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="admin-shell">
        <div className="admin-wrap">
          <div className="admin-login">
            <span className="admin-kicker">
              {isAdminPortal ? "Main admin" : "Organizer"} / {activeStaff.name}
            </span>
            <h1>{contentError ? "Could not load the dashboard" : "Loading dashboard..."}</h1>
            {contentError ? (
              <>
                <p className="admin-login-copy">{contentError}</p>
                <div className="admin-editor-actions">
                  <button
                    type="button"
                    className="btn btn-coral btn-sm"
                    onClick={() => {
                      setContentError(null);
                      void loadContent();
                    }}
                  >
                    Try again
                  </button>
                  <button type="button" className="admin-icon-btn" onClick={() => void handleLogout()}>
                    <LogOut size={14} /> Log out
                  </button>
                </div>
              </>
            ) : (
              <p className="admin-login-copy">Fetching site content and registrations...</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------- dashboard ---------- */

  const tabs: TabDef[] = [
    { id: "site", label: "Site & banner", icon: House },
    { id: "events", label: "Events", icon: CalendarDays, count: content.events.length },
    { id: "schedule", label: "Schedule", icon: Clock3, count: content.schedule.length },
    { id: "winners", label: "Wall of Fame", icon: Trophy, count: content.winners.length },
    { id: "team", label: "Core Team", icon: Users, count: content.team.length },
    { id: "faq", label: "FAQ", icon: MessageCircleQuestionMark, count: content.faqs.length },
    { id: "extras", label: "Sponsors & copy", icon: Megaphone },
    { id: "certificate", label: "Certificates", icon: Award },
    {
      id: "registrations",
      label: "Registrations",
      icon: ClipboardList,
      count: registrations.length,
    },
    { id: "organizers", label: "Organizers", icon: UserCog, adminOnly: true },
    { id: "settings", label: "Settings", icon: SlidersHorizontal, adminOnly: true },
  ];
  const visibleTabs = tabs.filter((item) => !item.adminOnly || isAdminPortal);
  const activeTab = visibleTabs.find((item) => item.id === tab) ?? visibleTabs[0];

  function selectTab(next: Tab) {
    setTab(next);
    setStatus(null);
    if (next === "registrations") void loadRegistrations();
  }

  return (
    <div className="admin-shell admin-shell-workspace">
      <div className="admin-frame">
        <aside className="admin-sidebar">
          <div className="admin-brand">
            <span className="mark" aria-hidden="true">
              27
            </span>
            <div>
              <strong>
                {content.site.name} {isAdminPortal ? "Admin" : "Organizers"}
              </strong>
              <span>
                {activeStaff.role === "admin" ? "Main admin" : "Organizer"} / @
                {activeStaff.username}
              </span>
            </div>
          </div>

          <div className="admin-menu-caption">Menu</div>
          <div
            className="admin-tabs"
            role="tablist"
            aria-orientation="vertical"
            aria-label="Dashboard sections"
          >
            {visibleTabs.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  className={tab === item.id ? "active" : ""}
                  onClick={() => selectTab(item.id)}
                >
                  <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span className="admin-tab-label">{item.label}</span>
                  {typeof item.count === "number" && (
                    <span className="admin-tab-count">{item.count}</span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="admin-side-note">Changes go live as soon as you save.</p>
        </aside>

        <div className="admin-main">
          <div className="admin-main-inner">
            <header className="admin-top">
              <div className="admin-top-title">
                <span className="admin-top-kicker">
                  {isAdminPortal ? "Admin dashboard" : "Organizer dashboard"}
                </span>
                <strong>{activeTab.label}</strong>
              </div>
              <div className="admin-top-actions">
                <Link href="/" className="admin-link" target="_blank" rel="noreferrer">
                  View site <ExternalLink size={13} />
                </Link>
                <button type="button" className="admin-link" onClick={() => void handleLogout()}>
                  Log out <LogOut size={13} />
                </button>
              </div>
            </header>

            {status && (
              <div className={`admin-alert ${status.kind}`} role="status">
                <span>{status.text}</span>
                <button type="button" onClick={() => setStatus(null)} aria-label="Dismiss">
                  <X size={14} />
                </button>
              </div>
            )}

            {tab === "registrations" ? (
              <RegistrationsPanel
                registrations={registrations}
                content={content}
                role={portal}
                loading={regLoading}
                error={regError}
                onReload={loadRegistrations}
                onLocalUpdate={(registration) =>
                  setRegistrations((prev) =>
                    prev.map((item) => (item.id === registration.id ? registration : item)),
                  )
                }
                onLocalDelete={(id) =>
                  setRegistrations((prev) => prev.filter((item) => item.id !== id))
                }
              />
            ) : tab === "organizers" && isAdminPortal ? (
              <OrganizersPanel onStatus={setStatus} />
            ) : tab === "settings" && isAdminPortal ? (
              <SettingsPanel
                content={content}
                staff={activeStaff}
                onStatus={setStatus}
                onControls={(controls) =>
                  setContent((prev) => (prev ? { ...prev, controls } : prev))
                }
                onReset={(nextContent) => {
                  setContent(nextContent);
                  setTab("site");
                }}
                onStaffUpdated={(staff) =>
                  setSession((prev) => (prev ? { ...prev, staff } : prev))
                }
              />
            ) : (
              <ContentEditor
                tab={tab === "organizers" || tab === "settings" ? null : tab}
                content={content}
                saving={saving}
                onSave={persist}
                onError={(text) => setStatus(text ? { kind: "error", text } : null)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
