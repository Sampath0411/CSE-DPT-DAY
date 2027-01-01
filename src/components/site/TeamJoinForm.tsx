"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, UserPlus } from "lucide-react";

export default function TeamJoinForm({
  code,
  teamName,
  eventName,
  leaderName,
  maxMembers,
  currentCount,
}: {
  code: string;
  teamName: string;
  eventName: string;
  leaderName: string;
  maxMembers: number;
  currentCount: number;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState<{ name: string; email: string } | null>(null);

  const full = currentCount >= maxMembers;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const res = await fetch("/api/teams/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, email }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        name?: string;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not join the team. Please try again.");
        return;
      }
      setJoined({ name: data.name ?? name, email: data.email ?? email });
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setJoining(false);
    }
  }

  if (joined) {
    return (
      <div className="team-join-success" role="status">
        <span className="reg-badge ok">
          <Check size={12} /> Joined
        </span>
        <h2>You&apos;re on {teamName}.</h2>
        <p>
          {joined.name} ({joined.email}) has been added to {teamName} for {eventName}.
          The team leader&apos;s pass now lists you as a teammate.
        </p>
      </div>
    );
  }

  if (full) {
    return (
      <div className="team-join-success">
        <span className="reg-badge warn">Team full</span>
        <h2>{teamName} is full.</h2>
        <p>
          This team already has {maxMembers} members including the leader ({leaderName}).
          Ask the team leader or the registration desk if you still want to join.
        </p>
      </div>
    );
  }

  return (
    <form className="register-form-card team-join-form" onSubmit={submit} noValidate>
      <div className="form-head">
        <div>
          <h2>Join {teamName}</h2>
          <p>
            Enter your name and email to add yourself to this team. No account needed.
          </p>
        </div>
      </div>
      <div className="form-grid">
        <div className="form-field full">
          <label htmlFor="join-name">Full name</label>
          <input
            id="join-name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>
        <div className="form-field full">
          <label htmlFor="join-email">Email</label>
          <input
            id="join-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
      </div>
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}
      <div className="form-actions">
        <span className="foot-note">
          {maxMembers - currentCount} spot{maxMembers - currentCount === 1 ? "" : "s"} left
          including you. Team size: {maxMembers}.
        </span>
        <button type="submit" className="btn btn-coral" disabled={joining}>
          <UserPlus size={16} />
          {joining ? "Joining team..." : "Join team"}
        </button>
      </div>
    </form>
  );
}
