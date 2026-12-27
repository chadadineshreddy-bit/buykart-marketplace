"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Truck, X, Copy, Check } from "lucide-react";
import type { CampaignDTO } from "@/types/ecommerce";
import { formatINR } from "@/lib/utils";
import { useStore } from "@/components/providers/StoreProvider";

export function AnnouncementBar({ campaign }: { campaign: CampaignDTO | null }) {
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const { notify } = useStore();

  useEffect(() => {
    if (sessionStorage.getItem("vexora_announcement_dismissed") === "1") {
      setDismissed(true);
    }
  }, []);

  if (dismissed) return null;

  const threshold = campaign?.freeShippingThreshold ?? 999;
  const code = (campaign?.metadata?.code as string) || "BUYKART15";
  const text =
    campaign?.title ||
    `Free Express Delivery on Orders Above ${formatINR(threshold)} • Use Code ${code}`;

  const copyCode = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    notify("Promo Code Copied", `${code} copied to clipboard.`, "info");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative z-30 border-b border-neutral-200 dark:border-white/10 bg-neutral-950 text-white dark:bg-black">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
        <div className="hidden items-center gap-1.5 text-neutral-300 lg:flex">
          <Truck className="h-3.5 w-3.5" />
          <span className="font-medium">BUYKART Express • Verified Dispatch</span>
        </div>

        <div className="flex flex-1 items-center justify-center gap-2 text-center truncate">
          <span className="truncate font-medium text-neutral-100">{text}</span>
          <button
            type="button"
            onClick={copyCode}
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white hover:bg-white/20 transition-colors"
            title="Copy promo code"
          >
            {code}
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          </button>
          <Link
            href={campaign?.linkUrl || "/shop?flashDeal=1"}
            className="shrink-0 font-semibold text-white underline decoration-white/50 underline-offset-2 hover:text-neutral-300 transition-colors"
          >
            {campaign?.ctaLabel || "Shop Deals"}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            sessionStorage.setItem("vexora_announcement_dismissed", "1");
          }}
          className="rounded-full p-1 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
          aria-label="Dismiss announcement"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
