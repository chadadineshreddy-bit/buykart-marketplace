import React from "react";
import Link from "next/link";
import { Compass, ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div className="glass-panel rounded-3xl p-10 sm:p-14 space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-400">
          <Compass className="h-8 w-8" />
        </div>
        <p className="font-mono text-sm font-bold tracking-widest text-cyan-400">404 — PAGE NOT FOUND</p>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
          This collection has moved or doesn&apos;t exist
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Return to the BUYKART storefront or explore 10,500+ curated products across 20 flagship departments.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl btn-glow-primary px-6 py-3 text-xs font-bold">
            Back to Home <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/shop" className="rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/5 px-6 py-3 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10">
            Browse Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}
