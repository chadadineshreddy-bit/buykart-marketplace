import React from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-2 sm:gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 border border-black/10 dark:border-white/15 shadow-sm shrink-0">
        <svg viewBox="0 0 36 36" className="h-5 w-5 sm:h-5 sm:w-5" aria-hidden="true">
          {/* Sleek architectural Kart chassis & handle */}
          <path
            d="M5.5 9.5H10L13.4 22.5H26.8L29.8 13H12.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Speed parcel / basket inner bar */}
          <path
            d="M15.2 17.5H25.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Precision wheels */}
          <circle cx="15" cy="27.5" r="2.2" fill="currentColor" />
          <circle cx="25" cy="27.5" r="2.2" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-sm sm:text-lg font-black tracking-[0.11em] sm:tracking-[0.14em] text-neutral-950 dark:text-white">
            BUY<span className="font-bold text-neutral-600 dark:text-neutral-300">KART</span>
          </span>
          <span className="hidden sm:block text-[9px] font-semibold uppercase tracking-[0.26em] text-neutral-500 dark:text-neutral-400 mt-0.5">
            Marketplace
          </span>
        </div>
      )}
    </div>
  );
}
