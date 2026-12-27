"use client";

import React, { useEffect, useState } from "react";

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calcTimeLeft(endsAt: string): TimeParts {
  const diff = new Date(endsAt).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, expired: false };
}

export function CountdownTimer({ endsAt, label }: { endsAt: string; label?: string }) {
  const [time, setTime] = useState<TimeParts | null>(null);

  useEffect(() => {
    setTime(calcTimeLeft(endsAt));
    const timer = setInterval(() => {
      setTime(calcTimeLeft(endsAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (time?.expired) {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
        Offer Window Ended
      </span>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="inline-flex items-center gap-2">
      {label && <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span>}
      <div className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold">
        {time && time.days > 0 && (
          <>
            <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-cyan-600 dark:text-cyan-300">
              {pad(time.days)}d
            </span>
            <span className="text-slate-400">:</span>
          </>
        )}
        <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-cyan-600 dark:text-cyan-300">
          {time ? pad(time.hours) : "--"}h
        </span>
        <span className="text-slate-400">:</span>
        <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-cyan-600 dark:text-cyan-300">
          {time ? pad(time.minutes) : "--"}m
        </span>
        <span className="text-slate-400">:</span>
        <span className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-2 py-1 text-blue-600 dark:text-blue-300">
          {time ? pad(time.seconds) : "--"}s
        </span>
      </div>
    </div>
  );
}
