"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldAlert, Lock, Truck, CreditCard, Wallet, Banknote, ArrowRight, ArrowLeft } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn, formatINR } from "@/lib/utils";

interface SavedAddress {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  label: string;
}

const STEPS = [
  "Contact",
  "Shipping Address",
  "Delivery Method",
  "Payment",
  "Order Review",
  "Confirmation",
];

export default function CheckoutPage() {
  const { cart, user, refreshCart, notify } = useStore();
  const [step, setStep] = useState(0);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express" | "priority">("standard");
  const [paymentMethod, setPaymentMethod] = useState<"upi_sandbox" | "card_sandbox" | "cod">("upi_sandbox");
  const [upiId, setUpiId] = useState("demo@buykart.upi");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    paymentReference: string;
    paymentMethod: string;
    paymentStatus: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setEmail((e) => e || user.email);
      setPhone((p) => p || user.phone || "");
      setFullName((n) => n || user.name);
      fetch("/api/addresses")
        .then((r) => r.json())
        .then((d) => {
          const list: SavedAddress[] = d.addresses ?? [];
          setSavedAddresses(list);
          if (list.length > 0 && !line1) {
            const def = list[0];
            setFullName(def.fullName);
            setPhone(def.phone);
            setLine1(def.line1);
            setLine2(def.line2);
            setCity(def.city);
            setStateName(def.state);
            setPincode(def.pincode);
          }
        })
        .catch(() => {});
    }
  }, [user, line1]);

  const deliveryFee =
    deliveryMethod === "priority" ? 199 : deliveryMethod === "express" ? 99 : cart.shippingFee;
  const finalTotal = Math.max(0, cart.subtotal - cart.couponDiscount) + deliveryFee;

  const validateStep = () => {
    setErrorMsg(null);
    if (step === 0) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrorMsg("Please enter a valid email address.");
        return false;
      }
      if (phone.trim().length < 8) {
        setErrorMsg("Please enter a valid contact phone number.");
        return false;
      }
    }
    if (step === 1) {
      if (!fullName.trim() || !line1.trim() || !city.trim() || !stateName.trim() || !/^\d{6}$/.test(pincode.trim())) {
        setErrorMsg("Please complete all address fields including a valid 6-digit Indian pincode.");
        return false;
      }
    }
    return true;
  };

  const placeOrder = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim(),
          shippingAddress: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            line1: line1.trim(),
            line2: line2.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: pincode.trim(),
            country: "India",
          },
          deliveryMethod,
          paymentMethod,
          upiId: paymentMethod === "upi_sandbox" ? upiId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Order could not be placed.");
        return;
      }
      setConfirmedOrder(data.order);
      setStep(5);
      await refreshCart();
      notify("Order Confirmed", `Order ${data.order.orderNumber} created.`, "success");
    } catch {
      setErrorMsg("Network error while placing order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0 && !confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">Your cart is empty</h1>
          <p className="text-xs text-slate-400">Add products to your shopping bag before proceeding to checkout.</p>
          <Link href="/shop" className="inline-block rounded-xl btn-glow-primary px-6 py-3 text-xs font-bold">
            Shop Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 space-y-8">
      {/* Connected Step-to-Step Order Progress Line */}
      <div className="glass-panel rounded-2xl px-4 py-5 sm:px-8">
        <div className="relative">
          {/* Connecting Baseline Track (desktop/tablet) */}
          <div
            className="hidden sm:block absolute top-4 left-[8%] right-[8%] h-0.5 bg-neutral-200 dark:bg-white/15"
            aria-hidden="true"
          >
            <div
              className="h-full bg-neutral-950 dark:bg-white transition-all duration-150 ease-out"
              style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }}
            />
          </div>

          <ol className="relative z-10 grid grid-cols-3 sm:grid-cols-6 gap-y-4 gap-x-2">
            {STEPS.map((label, idx) => {
              const completed = idx < step;
              const active = idx === step;
              const canJump = completed && step < 5;
              return (
                <li key={label} className="flex flex-col items-center text-center">
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => canJump && setStep(idx)}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full border-2 font-mono text-xs font-bold transition-colors duration-150",
                      completed
                        ? "border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950 cursor-pointer hover:scale-105"
                        : active
                        ? "border-neutral-950 bg-white text-neutral-950 ring-4 ring-neutral-950/15 dark:border-white dark:bg-neutral-950 dark:text-white dark:ring-white/20"
                        : "border-neutral-300 bg-white text-neutral-400 dark:border-white/20 dark:bg-neutral-900 dark:text-neutral-500 cursor-default"
                    )}
                    aria-current={active ? "step" : undefined}
                  >
                    {completed ? "✓" : idx + 1}
                  </button>
                  <span
                    className={cn(
                      "mt-2 text-[11px] font-semibold leading-tight",
                      active
                        ? "text-neutral-950 dark:text-white font-bold"
                        : completed
                        ? "text-neutral-800 dark:text-neutral-200"
                        : "text-neutral-400 dark:text-neutral-500"
                    )}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {step === 5 && confirmedOrder ? (
        <div className="glass-panel rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="inline-block rounded-full border border-neutral-300 dark:border-white/20 bg-neutral-100 dark:bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-neutral-900 dark:text-white">
            Order Confirmed
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-white">
            Thank you! Order {confirmedOrder.orderNumber}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300">
            Server-verified total: <span className="font-mono font-bold text-neutral-950 dark:text-white">{formatINR(confirmedOrder.totalAmount)}</span>
            <br />
            Payment Reference: <span className="font-mono text-neutral-900 dark:text-slate-200">{confirmedOrder.paymentReference}</span> ({confirmedOrder.paymentStatus})
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-3">
            <Link
              href={`/orders/${confirmedOrder.id}`}
              className="rounded-xl btn-glow-primary px-6 py-3 text-xs font-bold"
            >
              Track Order Timeline
            </Link>
            <Link
              href="/shop"
              className="rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/5 px-6 py-3 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Active Step Form */}
          <div className="lg:col-span-8 glass-panel rounded-3xl p-6 sm:p-8 space-y-6 text-neutral-900 dark:text-white">
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            {/* Step 1: Contact */}
            {step === 0 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-extrabold text-neutral-950 dark:text-white">1. Contact Information</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">Email Address *</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">Mobile Number *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Shipping Address */}
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-extrabold text-neutral-950 dark:text-white">2. Shipping Address</h2>
                {savedAddresses.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {savedAddresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setFullName(a.fullName);
                          setPhone(a.phone);
                          setLine1(a.line1);
                          setLine2(a.line2);
                          setCity(a.city);
                          setStateName(a.state);
                          setPincode(a.pincode);
                        }}
                        className="rounded-xl border border-neutral-300 dark:border-white/20 bg-neutral-50 dark:bg-white/5 p-3 text-left text-xs hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                      >
                        <p className="font-bold text-neutral-950 dark:text-white">{a.label} — {a.fullName}</p>
                        <p className="text-neutral-600 dark:text-neutral-300 mt-0.5 truncate">{a.line1}, {a.city} {a.pincode}</p>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Address Line 1 *</label>
                    <input
                      type="text"
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="Apartment, Street, Building"
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Landmark / Line 2</label>
                    <input
                      type="text"
                      value={line2}
                      onChange={(e) => setLine2(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">City *</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">State *</label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">6-Digit Pincode *</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="560038"
                      className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-obsidian/60 px-3.5 py-2.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:border-neutral-950 dark:focus:border-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Delivery Method */}
            {step === 2 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-extrabold text-neutral-950 dark:text-white">3. Delivery Method</h2>
                <div className="space-y-3">
                  {[
                    {
                      id: "standard",
                      title: "Standard BUYKART Shipping",
                      sub: "Delivered in 2–4 business days",
                      fee: cart.shippingFee === 0 ? "FREE" : formatINR(cart.shippingFee),
                    },
                    {
                      id: "express",
                      title: "Express Air Dispatch",
                      sub: "Guaranteed 1–2 business days delivery",
                      fee: formatINR(99),
                    },
                    {
                      id: "priority",
                      title: "BUYKART Priority White-Glove",
                      sub: "Next-day priority courier + SMS live tracking",
                      fee: formatINR(199),
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDeliveryMethod(opt.id as typeof deliveryMethod)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all",
                        deliveryMethod === opt.id
                          ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-white/15 shadow-sm"
                          : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Truck className="h-5 w-5 text-neutral-900 dark:text-white shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-neutral-950 dark:text-white">{opt.title}</p>
                          <p className="text-xs text-neutral-600 dark:text-neutral-400">{opt.sub}</p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-neutral-950 dark:text-white">{opt.fee}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Payment Method (Clearly Labeled Sandbox) */}
            {step === 3 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-extrabold text-neutral-950 dark:text-white">4. Payment Method</h2>
                <div className="rounded-2xl border border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 p-3.5 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
                  <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Sandbox Payment Environment</p>
                    <p className="text-amber-800/85 dark:text-amber-200/80 mt-0.5">
                      No real card credentials are collected or stored, and no actual monetary charge occurs until live gateway credentials are configured.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi_sandbox")}
                    className={cn(
                      "w-full rounded-2xl border p-4 text-left transition-all",
                      paymentMethod === "upi_sandbox"
                        ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-white/15 shadow-sm"
                        : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Wallet className="h-5 w-5 text-neutral-900 dark:text-white shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-neutral-950 dark:text-white">UPI Sandbox Authorization</p>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400">Simulated instant UPI collect request</p>
                      </div>
                    </div>
                    {paymentMethod === "upi_sandbox" && (
                      <div className="mt-3">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="demo@buykart.upi"
                          className="w-full rounded-xl border border-neutral-300 dark:border-white/20 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-neutral-950 dark:text-white"
                        />
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card_sandbox")}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all",
                      paymentMethod === "card_sandbox"
                        ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-white/15 shadow-sm"
                        : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
                    )}
                  >
                    <CreditCard className="h-5 w-5 text-neutral-900 dark:text-white shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-neutral-950 dark:text-white">Credit / Debit Card Sandbox Token</p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">Uses tokenized sandbox authorization — zero raw PAN storage</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all",
                      paymentMethod === "cod"
                        ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-white/15 shadow-sm"
                        : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
                    )}
                  >
                    <Banknote className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-neutral-950 dark:text-white">Cash / Pay on Delivery</p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">Pay via cash or UPI at your doorstep</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Step 5: Order Review */}
            {step === 4 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-extrabold text-neutral-950 dark:text-white">5. Final Order Review</h2>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 space-y-1">
                    <p className="font-bold text-neutral-900 dark:text-white uppercase tracking-wider text-[11px]">Deliver To</p>
                    <p className="font-semibold text-neutral-950 dark:text-white">{fullName}</p>
                    <p className="text-neutral-600 dark:text-neutral-300">{line1}{line2 ? `, ${line2}` : ""}</p>
                    <p className="text-neutral-600 dark:text-neutral-300">{city}, {stateName} - {pincode}</p>
                    <p className="text-neutral-500 dark:text-neutral-400">{phone} • {email}</p>
                  </div>
                  <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 space-y-1">
                    <p className="font-bold text-neutral-900 dark:text-white uppercase tracking-wider text-[11px]">Delivery & Payment</p>
                    <p className="text-neutral-950 dark:text-white capitalize">Shipping: {deliveryMethod}</p>
                    <p className="text-neutral-600 dark:text-neutral-300">Method: {paymentMethod.replace("_", " ").toUpperCase()}</p>
                    {cart.couponCode && <p className="text-emerald-600 dark:text-emerald-400">Coupon: {cart.couponCode}</p>}
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {cart.items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 p-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-12 rounded-lg overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]">
                          <SmartImage src={it.product.thumbnail} alt={it.product.name} className="h-full w-full" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-neutral-950 dark:text-white truncate">{it.product.name}</p>
                          <p className="text-neutral-500 dark:text-neutral-400">Qty: {it.quantity}</p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-neutral-950 dark:text-white ml-2">{formatINR(it.product.price * it.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-neutral-200 dark:border-white/10">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-white/15 px-4 py-2.5 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              ) : (
                <Link href="/cart" className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white">
                  ← Return to Cart
                </Link>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep()) setStep((s) => s + 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl btn-glow-primary px-6 py-2.5 text-xs font-bold"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={placeOrder}
                  className="inline-flex items-center gap-2 rounded-xl btn-glow-primary px-7 py-3 text-sm font-bold disabled:opacity-50"
                >
                  <Lock className="h-4 w-4" />
                  {submitting ? "Processing Order..." : `Confirm & Place Order (${formatINR(finalTotal)})`}
                </button>
              )}
            </div>
          </div>

          {/* Right: Summary Sidebar */}
          <aside className="lg:col-span-4 glass-panel rounded-3xl p-6 space-y-4 sticky top-24">
            <h3 className="font-display text-base font-bold text-stone-900 dark:text-white">Order Summary ({cart.itemCount})</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-stone-500 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(cart.subtotal)}</span>
              </div>
              {cart.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Coupon ({cart.couponCode})</span>
                  <span className="font-mono">-{formatINR(cart.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-500 dark:text-slate-400">
                <span>Delivery ({deliveryMethod})</span>
                <span className="font-mono">{deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 dark:border-white/10 pt-3 text-base font-extrabold text-neutral-950 dark:text-white">
                <span>Total</span>
                <span className="font-mono text-neutral-950 dark:text-white">{formatINR(finalTotal)}</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
