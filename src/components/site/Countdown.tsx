"use client";

import { useEffect, useState } from "react";

interface Parts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function diffTo(target: number): Parts {
  const total = Math.max(0, Math.floor((target - Date.now()) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export default function Countdown({ targetISO }: { targetISO: string }) {
  const [parts, setParts] = useState<Parts | null>(null);

  useEffect(() => {
    const target = new Date(targetISO).getTime();
    const tick = () => setParts(diffTo(target));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetISO]);

  const cells = [
    { label: "Days", value: parts ? pad(parts.days) : "--" },
    { label: "Hours", value: parts ? pad(parts.hours) : "--" },
    { label: "Mins", value: parts ? pad(parts.minutes) : "--" },
    { label: "Secs", value: parts ? pad(parts.seconds) : "--" },
  ];

  return (
    <div className="hero-countdown-row">
      <span className="countdown-label">Kickoff in</span>
      <div className="countdown-grid" role="timer" aria-label="Time until CSE 2K27 begins">
        {cells.map((cell) => (
          <div className="countdown-cell" key={cell.label}>
            <b>{cell.value}</b>
            <span>{cell.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
