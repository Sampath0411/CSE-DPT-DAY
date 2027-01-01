"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function StudentLogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await fetch("/api/student/logout", { method: "POST" });
    } catch {
      // Even if the network call fails, send the student back to the login page.
    } finally {
      router.push("/");
      router.refresh();
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={handleLogout}
      disabled={busy}
    >
      <LogOut size={14} />
      {busy ? "Logging out..." : "Log out"}
    </button>
  );
}
