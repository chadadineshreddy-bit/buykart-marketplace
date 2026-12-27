"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const redirect = sp.get("redirect") || "/account";
  const { refreshUser, refreshCart, notify } = useStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      await Promise.all([refreshUser(), refreshCart()]);
      notify("Welcome back", `Signed in as ${data.user.name}`, "success");
      router.push(data.user.role === "admin" && redirect === "/account" ? "/admin" : redirect);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="glass-panel rounded-3xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Sign In to BUYKART
          </h1>
          <p className="text-xs text-slate-400">
            Access your saved bag, wishlist, orders, and personalized preferences.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={submitLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/60 py-2.5 pl-10 pr-3 text-sm text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/60 py-2.5 pl-10 pr-3 text-sm text-stone-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-glow-primary py-3 text-sm font-bold disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In"} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Seeded Demo Accounts for QA */}
        <div className="rounded-2xl border border-stone-200 dark:border-white/10 bg-[#FAF7F2] dark:bg-white/5 p-3.5 space-y-2 text-[11px]">
          <p className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Seeded Demo Credentials (DB-Verified)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("riya@example.com");
                setPassword("BuykartShop#2026");
              }}
              className="rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-2.5 py-1.5 text-left hover:border-indigo-400"
            >
              <span className="block font-bold text-stone-900 dark:text-white">Customer</span>
              <span className="text-stone-500 dark:text-slate-400">riya@example.com</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@buykart.store");
                setPassword("BuykartAdmin#2026");
              }}
              className="rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1.5 text-left hover:border-amber-500"
            >
              <span className="block font-bold text-amber-800 dark:text-amber-300">Admin</span>
              <span className="text-stone-500 dark:text-slate-400">admin@buykart.store</span>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          New to BUYKART?{" "}
          <Link href="/register" className="font-semibold text-cyan-400 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-14"><div className="h-96 rounded-3xl skeleton-shimmer" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
