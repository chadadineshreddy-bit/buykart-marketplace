"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, MapPin, Package, Heart, Bell, LogOut, Plus, Trash2, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { RecentlyViewedStrip } from "@/components/home/RecentlyViewedStrip";

interface AddressItem {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  label: string;
  isDefault: boolean;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, refreshUser, logout, wishlistIds, notify } = useStore();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notifyOrders, setNotifyOrders] = useState(true);
  const [notifyPromos, setNotifyPromos] = useState(true);
  const [notifyRestock, setNotifyRestock] = useState(true);

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    label: "Home",
  });

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
      setNotifyOrders(user.notifyOrders);
      setNotifyPromos(user.notifyPromos);
      setNotifyRestock(user.notifyRestock);
      fetch("/api/addresses")
        .then((r) => r.json())
        .then((d) => setAddresses(d.addresses ?? []))
        .catch(() => {});
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, notifyOrders, notifyPromos, notifyRestock }),
    });
    if (res.ok) {
      await refreshUser();
      notify("Profile Updated", "Your account & notification settings were saved.", "success");
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...addrForm, isDefault: addresses.length === 0 }),
    });
    if (res.ok) {
      setShowAddAddr(false);
      setAddrForm({ fullName: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", label: "Home" });
      const d = await (await fetch("/api/addresses")).json();
      setAddresses(d.addresses ?? []);
      notify("Address Saved", "Added to your address book.", "success");
    } else {
      notify("Invalid Address", "Ensure all required fields and 6-digit pincode are valid.", "error");
    }
  };

  const deleteAddress = async (id: string) => {
    await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="glass-panel rounded-3xl p-10 space-y-4">
          <User className="mx-auto h-10 w-10 text-cyan-400" />
          <h1 className="font-display text-2xl font-extrabold text-stone-900 dark:text-white">Your BUYKART Account</h1>
          <p className="text-xs text-slate-400">
            Sign in to manage saved addresses, notification preferences, orders, and wishlist.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link href="/login" className="rounded-xl btn-glow-primary px-6 py-2.5 text-xs font-bold">
              Sign In
            </Link>
            <Link href="/register" className="rounded-xl border border-white/15 px-6 py-2.5 text-xs font-semibold">
              Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Welcome, {user.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">{user.email} • Role: {user.role.toUpperCase()}</p>
        </div>
        <div className="flex items-center gap-2.5">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-300"
            >
              <ShieldCheck className="h-4 w-4" /> Open Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      {/* Quick Nav Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link href="/orders" className="glass-card rounded-2xl p-4 flex items-center gap-3">
          <Package className="h-5 w-5 text-indigo-600 dark:text-blue-400" />
          <div>
            <p className="text-xs font-bold text-stone-900 dark:text-white">Order History</p>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">Track &amp; manage returns</p>
          </div>
        </Link>
        <Link href="/wishlist" className="glass-card rounded-2xl p-4 flex items-center gap-3">
          <Heart className="h-5 w-5 text-rose-500" />
          <div>
            <p className="text-xs font-bold text-stone-900 dark:text-white">Wishlist ({wishlistIds.length})</p>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">Saved favorites</p>
          </div>
        </Link>
        <Link href="/cart" className="glass-card rounded-2xl p-4 flex items-center gap-3">
          <MapPin className="h-5 w-5 text-teal-600 dark:text-cyan-400" />
          <div>
            <p className="text-xs font-bold text-stone-900 dark:text-white">Addresses ({addresses.length})</p>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">Manage delivery spots</p>
          </div>
        </Link>
        <Link href="/shop" className="glass-card rounded-2xl p-4 flex items-center gap-3">
          <Bell className="h-5 w-5 text-amber-500" />
          <div>
            <p className="text-xs font-bold text-stone-900 dark:text-white">Marketplace</p>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">Browse 10,500+ items</p>
          </div>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 [&_input]:bg-white dark:[&_input]:bg-obsidian/60 [&_input]:border-stone-300 dark:[&_input]:border-white/15 [&_input]:text-stone-900 dark:[&_input]:text-white [&_select]:bg-white dark:[&_select]:bg-obsidian/60 [&_select]:text-stone-900 dark:[&_select]:text-white">
        {/* Profile & Notifications */}
        <form onSubmit={saveProfile} className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">Profile &amp; Notifications</h2>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-obsidian/60 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-obsidian/60 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="space-y-2.5 pt-2 border-t border-neutral-200 dark:border-white/10 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-neutral-700 dark:text-slate-300">Order & Dispatch Alerts</span>
              <input type="checkbox" checked={notifyOrders} onChange={(e) => setNotifyOrders(e.target.checked)} className="accent-neutral-900 dark:accent-blue-500 h-4 w-4" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-neutral-700 dark:text-slate-300">Seasonal Drop & Coupon Alerts</span>
              <input type="checkbox" checked={notifyPromos} onChange={(e) => setNotifyPromos(e.target.checked)} className="accent-neutral-900 dark:accent-blue-500 h-4 w-4" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-neutral-700 dark:text-slate-300">Wishlist Back-in-Stock Alerts</span>
              <input type="checkbox" checked={notifyRestock} onChange={(e) => setNotifyRestock(e.target.checked)} className="accent-neutral-900 dark:accent-blue-500 h-4 w-4" />
            </label>
          </div>

          <button type="submit" className="w-full rounded-xl btn-glow-primary py-2.5 text-xs font-bold">
            Save Profile Settings
          </button>
        </form>

        {/* Saved Addresses */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddAddr((s) => !s)}
              className="inline-flex items-center gap-1 rounded-xl border border-neutral-300 dark:border-cyan-400/40 bg-neutral-100 dark:bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-neutral-900 dark:text-cyan-300"
            >
              <Plus className="h-3.5 w-3.5" /> Add Address
            </button>
          </div>

          {showAddAddr && (
            <form onSubmit={addAddress} className="rounded-2xl border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-white/5 p-4 grid gap-3 sm:grid-cols-2 text-xs">
              <input required placeholder="Full Name" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <input required placeholder="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <input required placeholder="Address Line 1" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} className="sm:col-span-2 rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <input required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <input required maxLength={6} placeholder="6-digit Pincode" value={addrForm.pincode} onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })} className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <select value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white">
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
              <button type="submit" className="sm:col-span-2 rounded-xl btn-glow-primary py-2 font-bold">
                Save Address
              </button>
            </form>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {addresses.map((a) => (
              <div key={a.id} className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-neutral-900 text-white dark:bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold dark:text-cyan-300">
                    {a.label}
                  </span>
                  <button type="button" onClick={() => deleteAddress(a.id)} className="text-neutral-500 dark:text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="font-bold text-neutral-950 dark:text-white pt-1">{a.fullName}</p>
                <p className="text-neutral-600 dark:text-slate-300">{a.line1}</p>
                <p className="text-neutral-600 dark:text-slate-300">{a.city}, {a.state} - {a.pincode}</p>
                <p className="text-neutral-500 dark:text-slate-400">{a.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <RecentlyViewedStrip />
    </div>
  );
}
