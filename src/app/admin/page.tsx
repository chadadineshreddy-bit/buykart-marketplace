import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategoriesWithCounts } from "@/lib/catalog";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">
            Admin Access Required
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            This operations dashboard is protected by server-side role-based access control. Sign in with an administrator account to manage inventory, orders, coupons, and campaigns.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/login?redirect=/admin" className="rounded-xl btn-glow-primary px-6 py-2.5 text-xs font-bold">
              Admin Sign In
            </Link>
            <Link href="/" className="rounded-xl border border-neutral-300 dark:border-white/15 px-6 py-2.5 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const categories = await getAllCategoriesWithCounts();
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 dark:bg-[#07090F] dark:text-white">
      <AdminDashboardClient categories={categories} />
    </div>
  );
}
