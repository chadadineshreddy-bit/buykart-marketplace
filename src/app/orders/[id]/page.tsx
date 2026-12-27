"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle, RotateCcw, ArrowLeft } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/utils";

interface OrderDetail {
  id: string;
  orderNumber: string;
  guestEmail: string;
  contactPhone: string;
  shippingAddress: {
    fullName?: string;
    line1?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference: string | null;
  status: string;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  statusHistory: { status: string; label: string; note: string; timestamp: string }[];
  createdAt: string;
  items: {
    id: string;
    productId: string;
    productName: string;
    productImage: string;
    sku: string;
    variantLabel: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { notify } = useStore();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const loadOrder = React.useCallback(() => {
    setLoading(true);
    fetch(`/api/orders/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setOrder(d?.order ?? null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const triggerAction = async (action: "cancel" | "return") => {
    if (!order) return;
    setActing(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: action === "cancel" ? "Cancelled via customer portal" : "Return requested by customer",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("Action unavailable", data.error || "Unable to update order", "error");
        return;
      }
      notify(
        action === "cancel" ? "Order Cancelled" : "Return Requested",
        action === "cancel" ? "Stock has been restored." : "Pickup schedule initiated.",
        "info"
      );
      loadOrder();
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-96 rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">Order Not Found</h1>
        <Link href="/orders" className="inline-block rounded-xl btn-glow-primary px-5 py-2.5 text-xs font-bold">
          Back to Orders
        </Link>
      </div>
    );
  }

  const canCancel = ["placed", "confirmed", "packed"].includes(order.status);
  const canReturn = order.status === "delivered";

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/orders" className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline mb-2">
            <ArrowLeft className="h-3.5 w-3.5" /> All Orders
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-white">
            Order {order.orderNumber}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Placed {new Date(order.createdAt).toLocaleString("en-IN")} • Payment: {order.paymentReference}
          </p>
        </div>

        <div className="flex gap-2">
          {canCancel && (
            <button
              type="button"
              disabled={acting}
              onClick={() => triggerAction("cancel")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20"
            >
              <XCircle className="h-4 w-4" /> Cancel Order
            </button>
          )}
          {canReturn && (
            <button
              type="button"
              disabled={acting}
              onClick={() => triggerAction("return")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20"
            >
              <RotateCcw className="h-4 w-4" /> Request Return
            </button>
          )}
        </div>
      </div>

      {/* Tracking Timeline */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-stone-900 dark:text-white">Order Tracking Timeline</h2>
        <div className="space-y-4">
          {order.statusHistory.map((step, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 dark:bg-cyan-500/20 border border-indigo-400/40 dark:border-cyan-400/40 text-indigo-700 dark:text-cyan-300">
                {step.status === "cancelled" ? <XCircle className="h-3.5 w-3.5 text-rose-500" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              </div>
              <div className="flex-1 border-b border-stone-200 dark:border-white/10 pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stone-900 dark:text-white">{step.label}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" /> {new Date(step.timestamp).toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-slate-400 mt-0.5">{step.note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Items & Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 glass-panel rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-stone-900 dark:text-white mb-2">Items Ordered</h2>
          {order.items.map((it) => (
            <div key={it.id} className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-white/10 bg-[#FAF7F2] dark:bg-white/5 p-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-14 w-14 rounded-xl overflow-hidden shrink-0 border border-stone-200 dark:border-white/10">
                  <SmartImage src={it.productImage} alt={it.productName} className="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-900 dark:text-white truncate">{it.productName}</p>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">
                    SKU: {it.sku} • Qty: {it.quantity} × {formatINR(it.unitPrice)}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-indigo-700 dark:text-cyan-300">{formatINR(it.lineTotal)}</span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-3xl p-5 text-xs space-y-1.5">
            <h3 className="font-display text-sm font-bold text-stone-900 dark:text-white mb-2">Shipping Address</h3>
            <p className="font-semibold text-stone-900 dark:text-white">{order.shippingAddress.fullName}</p>
            <p className="text-stone-600 dark:text-slate-300">{order.shippingAddress.line1}</p>
            <p className="text-stone-600 dark:text-slate-300">
              {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
            </p>
            <p className="text-stone-500 dark:text-slate-400">{order.contactPhone}</p>
          </div>

          <div className="glass-panel rounded-3xl p-5 text-xs space-y-2">
            <h3 className="font-display text-sm font-bold text-stone-900 dark:text-white mb-2">Payment Summary</h3>
            <div className="flex justify-between text-stone-500 dark:text-slate-400"><span>Subtotal</span><span className="font-mono">{formatINR(order.subtotal)}</span></div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Discount</span><span className="font-mono">-{formatINR(order.discountAmount)}</span></div>
            )}
            <div className="flex justify-between text-stone-500 dark:text-slate-400"><span>Shipping</span><span className="font-mono">{order.shippingFee === 0 ? "FREE" : formatINR(order.shippingFee)}</span></div>
            <div className="flex justify-between border-t border-stone-200 dark:border-white/10 pt-2 text-base font-extrabold text-stone-900 dark:text-white">
              <span>Total</span>
              <span className="font-mono text-indigo-700 dark:text-cyan-400">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
