"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Truck, RotateCcw, Headphones, Send } from "lucide-react";
import type { CategoryDTO } from "@/types/ecommerce";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useStore } from "@/components/providers/StoreProvider";

export function Footer({ categories }: { categories: CategoryDTO[] }) {
  const [email, setEmail] = useState("");
  const { notify } = useStore();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    notify("Subscribed to BUYKART Privé", "You will receive early access to drops and seasonal codes.", "success");
    setEmail("");
  };

  return (
    <footer className="mt-20 border-t border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#08090C]">
      {/* Amazon-style Back to Top Bar */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="w-full border-b border-neutral-200 dark:border-white/10 bg-neutral-950 text-white dark:bg-[#111216] py-3 text-center text-xs font-bold tracking-wider uppercase hover:opacity-90 transition-opacity"
      >
        ↑ Back to top
      </button>

      {/* Trust Strip */}
      <div className="border-b border-slate-200/20 dark:border-white/10">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-4 px-4 py-6 sm:px-6 lg:grid-cols-4">
          {[
            { icon: Truck, title: "Express PAN-India Delivery", sub: "Free express shipping above ₹999" },
            { icon: ShieldCheck, title: "BUYKART Assured Quality", sub: "Verified sellers & official warranties" },
            { icon: RotateCcw, title: "10–15 Day Easy Returns", sub: "Hassle-free doorstep pickup" },
            { icon: Headphones, title: "Concierge Support", sub: "24/7 specialist assistance" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-500 dark:text-cyan-300">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-4">
          <BrandLogo />
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
            BUYKART is a modern multi-category flagship marketplace featuring 10,500+ curated demonstration products
            spanning electronics, luxury horology, couture fashion, gaming rigs, and architectural living.
          </p>
          <form onSubmit={handleSubscribe} className="flex max-w-sm gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email for Privé drops"
              className="flex-1 rounded-xl border border-slate-300/30 dark:border-white/10 bg-white/80 dark:bg-obsidian/60 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl btn-glow-primary px-4 py-2 text-xs font-semibold"
            >
              Join <Send className="h-3 w-3" />
            </button>
          </form>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            Top Categories
          </h3>
          <ul className="grid grid-cols-1 gap-2 text-xs text-slate-600 dark:text-slate-400">
            {categories.slice(0, 8).map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} className="hover:text-cyan-400 transition-colors">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            More Collections
          </h3>
          <ul className="grid grid-cols-1 gap-2 text-xs text-slate-600 dark:text-slate-400">
            {categories.slice(8, 16).map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} className="hover:text-cyan-400 transition-colors">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
            Account & Support
          </h3>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <li><Link href="/shop" className="hover:text-cyan-400">Explore All Products</Link></li>
            <li><Link href="/account" className="hover:text-cyan-400">My Account</Link></li>
            <li><Link href="/orders" className="hover:text-cyan-400">Track Orders</Link></li>
            <li><Link href="/wishlist" className="hover:text-cyan-400">Saved Wishlist</Link></li>
            <li><Link href="/cart" className="hover:text-cyan-400">Shopping Bag</Link></li>
            <li><Link href="/admin" className="hover:text-amber-400">Admin Portal</Link></li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-slate-200/20 dark:border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] text-slate-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} BUYKART Marketplace. Seeded catalog demonstration — sandbox payments only.</p>
          <div className="flex items-center gap-3">
            <span className="rounded-md border border-white/10 px-2 py-0.5">UPI Sandbox</span>
            <span className="rounded-md border border-white/10 px-2 py-0.5">Card Sandbox</span>
            <span className="rounded-md border border-white/10 px-2 py-0.5">COD Supported</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
