"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ChevronRight, Search } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/utils";

interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  items: { id: string; productName: string; quantity: number }[];
}

export default function OrdersPage() {
  const { user } = useStore();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [lookupId, setLookupId] = useState("");

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Orders & Tracking
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            View live order status timelines, invoices, cancellations, and return requests.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (lookupId.trim()) window.location.href = `/orders/${encodeURIComponent(lookupId.trim())}`;
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Track Order # (VXR-...)"
              className="rounded-xl border border-stone-300 dark:border-white/15 bg-white dark:bg-white/5 py-2 pl-8 pr-3 text-xs text-stone-900 dark:text-white"
            />
          </div>
          <button type="submit" className="rounded-xl btn-glow-primary px-4 py-2 text-xs font-bold">
            Track
          </button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-4">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
            {user ? "No orders placed yet" : "Sign in to view your full order history"}
          </h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {user
              ? "Once you place an order, you can track its dispatch timeline and manage returns right here."
              : "Guest orders can also be tracked directly using your Order Number (VXR-...) above."}
          </p>
          <div className="flex justify-center gap-3">
            {!user && (
              <Link href="/login" className="rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-bold">
                Sign In
              </Link>
            )}
            <Link href="/shop" className="rounded-xl border border-neutral-300 dark:border-white/15 px-5 py-2.5 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10">
              Shop Catalog
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/orders/${o.id}`}
              className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:-translate-y-0.5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-indigo-700 dark:text-cyan-400">{o.orderNumber}</span>
                  <span className="rounded-full border border-indigo-400/30 bg-indigo-50 dark:bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:text-blue-300">
                    {o.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-stone-700 dark:text-slate-300">
                  {o.items.map((it) => `${it.productName} ×${it.quantity}`).join(", ")}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Placed on {new Date(o.createdAt).toLocaleString("en-IN")} • {o.paymentMethod.replace("_", " ").toUpperCase()}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-base font-extrabold text-stone-900 dark:text-white">{formatINR(o.totalAmount)}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
