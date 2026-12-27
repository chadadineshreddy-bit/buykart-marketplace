"use client";

import React, { useEffect, useState } from "react";
import {
  Package,
  ShoppingCart,
  IndianRupee,
  Users,
  AlertTriangle,
  Plus,
  Download,
  Upload,
  Trash2,
  Tag,
  Megaphone,
  MessageSquare,
  Layers,
  Check,
  Image as ImageIcon,
  Pencil,
  X,
} from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, formatINR, formatIndianNumber } from "@/lib/utils";
import type { CategoryDTO } from "@/types/ecommerce";

interface OverviewData {
  metrics: {
    totalProducts: number;
    activeProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalOrders: number;
    totalRevenue: number;
    avgOrderValue: number;
    customerCount: number;
  };
  categoryPerformance: { name: string; slug: string; productCount: number; unitsSold: number; estGmv: number }[];
  bestSelling: { id: string; sku: string; name: string; brand: string; price: number; stockQuantity: number; soldCount: number; thumbnail: string }[];
  recentOrders: { id: string; orderNumber: string; email: string; totalAmount: number; status: string; paymentMethod: string; createdAt: string }[];
  lowStockItems: Record<string, unknown>[];
  outOfStockItems: Record<string, unknown>[];
}

export function AdminDashboardClient({ categories }: { categories: CategoryDTO[] }) {
  const { notify } = useStore();
  const [tab, setTab] = useState<"overview" | "products" | "orders" | "campaigns" | "coupons" | "reviews" | "taxonomy">("overview");

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [productsList, setProductsList] = useState<Record<string, unknown>[]>([]);
  const [prodPage, setProdPage] = useState(1);
  const [prodSearch, setProdSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");

  const [ordersList, setOrdersList] = useState<Record<string, unknown>[]>([]);
  const [campaignsList, setCampaignsList] = useState<Record<string, unknown>[]>([]);
  const [couponsList, setCouponsList] = useState<Record<string, unknown>[]>([]);
  const [reviewsList, setReviewsList] = useState<Record<string, unknown>[]>([]);
  const [taxonomyData, setTaxonomyData] = useState<{
    brands: Record<string, unknown>[];
    customers: Record<string, unknown>[];
    imageAssets: Record<string, unknown>[];
  }>({ brands: [], customers: [], imageAssets: [] });

  // Create Product Form
  const [newProd, setNewProd] = useState({
    name: "",
    brand: "Aether",
    categoryId: categories[0]?.id || "cat_01",
    subcategoryId: categories[0]?.subcategories?.[0]?.id || "sub_001",
    price: 4999,
    originalPrice: 6999,
    stockQuantity: 40,
  });

  // Bulk Price & CSV Import
  const [bulkCatId, setBulkCatId] = useState(categories[0]?.id || "cat_01");
  const [bulkPct, setBulkPct] = useState(-10);
  const [csvText, setCsvText] = useState(
    `sku,name,brand,category_slug,subcategory_slug,price,original_price,stock_quantity\nVXR-DEMO-01,Aether Studio Pro Wireless Hub,Aether,electronics,smartphones,29999,34999,25`
  );

  // Coupon create & edit
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: "20",
    minOrderAmount: "1000",
    maxDiscountAmount: "",
    description: "",
  });
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [editCouponDraft, setEditCouponDraft] = useState({
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: "10",
    minOrderAmount: "1000",
    maxDiscountAmount: "",
    description: "",
  });
  const [newBrand, setNewBrand] = useState({ name: "", country: "India", tier: "premium" });

  const loadOverview = () =>
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => setOverview(d));

  const loadProducts = (p = prodPage, q = prodSearch, stock = stockFilter) =>
    fetch(`/api/admin/products?page=${p}&q=${encodeURIComponent(q)}&stock=${stock}`)
      .then((r) => r.json())
      .then((d) => setProductsList(d.items ?? []));

  useEffect(() => {
    loadOverview();
    fetch(`/api/admin/products?page=1&q=&stock=all`)
      .then((r) => r.json())
      .then((d) => setProductsList(d.items ?? []));
  }, []);

  useEffect(() => {
    if (tab === "orders") fetch("/api/admin/orders").then((r) => r.json()).then((d) => setOrdersList(d.orders ?? []));
    if (tab === "campaigns") fetch("/api/admin/campaigns").then((r) => r.json()).then((d) => setCampaignsList(d.campaigns ?? []));
    if (tab === "coupons") fetch("/api/admin/coupons").then((r) => r.json()).then((d) => setCouponsList(d.coupons ?? []));
    if (tab === "reviews") fetch("/api/admin/reviews").then((r) => r.json()).then((d) => setReviewsList(d.reviews ?? []));
    if (tab === "taxonomy") fetch("/api/admin/taxonomy").then((r) => r.json()).then((d) => setTaxonomyData(d));
  }, [tab]);

  const activeSubcategories =
    categories.find((c) => c.id === newProd.categoryId)?.subcategories ?? [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-amber-500/40 bg-amber-100 dark:bg-amber-500/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-800 dark:text-amber-300">
            Role-Protected Operations Center
          </span>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-neutral-950 dark:text-white">
            BUYKART Admin Dashboard
          </h1>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/products/export"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-cyan-400/40 bg-white dark:bg-cyan-500/15 px-4 py-2 text-xs font-bold text-neutral-900 dark:text-cyan-300 hover:bg-neutral-100 dark:hover:bg-cyan-500/25 shadow-sm"
          >
            <Download className="h-3.5 w-3.5" /> Export Catalog CSV
          </a>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap sm:flex-nowrap gap-2 overflow-x-auto py-1.5 px-0.5 no-scrollbar">
        {[
          { id: "overview", label: "Analytics & KPIs", icon: IndianRupee },
          { id: "products", label: "Products & Inventory", icon: Package },
          { id: "orders", label: "Orders", icon: ShoppingCart },
          { id: "campaigns", label: "Banners & Campaigns", icon: Megaphone },
          { id: "coupons", label: "Coupons", icon: Tag },
          { id: "reviews", label: "Review Moderation", icon: MessageSquare },
          { id: "taxonomy", label: "Brands, Users & Images", icon: Layers },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/35 dark:focus-visible:ring-white/40",
              tab === t.id
                ? "border-neutral-950 bg-neutral-950 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                : "border-neutral-300 dark:border-white/15 bg-white dark:bg-white/5 text-neutral-700 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-white/10"
            )}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Total Products", val: formatIndianNumber(overview.metrics.totalProducts), icon: Package, color: "text-blue-600 dark:text-blue-400" },
              { label: "Total Orders", val: formatIndianNumber(overview.metrics.totalOrders), icon: ShoppingCart, color: "text-indigo-600 dark:text-cyan-400" },
              { label: "Total Revenue", val: formatINR(overview.metrics.totalRevenue), icon: IndianRupee, color: "text-emerald-600 dark:text-emerald-400" },
              { label: "Customers", val: formatIndianNumber(overview.metrics.customerCount), icon: Users, color: "text-violet-600 dark:text-violet-400" },
              { label: "Low Stock (≤5)", val: formatIndianNumber(overview.metrics.lowStockCount), icon: AlertTriangle, color: "text-amber-600 dark:text-amber-400" },
              { label: "Out of Stock", val: formatIndianNumber(overview.metrics.outOfStockCount), icon: AlertTriangle, color: "text-rose-600 dark:text-rose-400" },
            ].map((kpi) => (
              <div key={kpi.label} className="glass-panel rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-neutral-600 dark:text-slate-400">{kpi.label}</span>
                  <kpi.icon className={cn("h-4 w-4", kpi.color)} />
                </div>
                <p className="font-mono text-xl font-extrabold text-neutral-950 dark:text-white">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Category Performance */}
            <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Category Performance & Est. GMV</h2>
              <div className="space-y-3">
                {overview.categoryPerformance.map((c) => {
                  const maxUnits = overview.categoryPerformance[0]?.unitsSold || 1;
                  const widthPct = Math.max(8, Math.round((c.unitsSold / maxUnits) * 100));
                  return (
                    <div key={c.slug} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-neutral-900 dark:text-white">{c.name} ({c.productCount} SKUs)</span>
                        <span className="font-mono font-semibold text-indigo-700 dark:text-cyan-300">{formatIndianNumber(c.unitsSold)} units sold</span>
                      </div>
                      <div className="h-2 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full bg-neutral-900 dark:bg-gradient-to-r dark:from-blue-500 dark:to-cyan-400" style={{ width: `${widthPct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Best Selling Products */}
            <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Best-Selling Products</h2>
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {overview.bestSelling.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-2.5 text-xs">
                    <div className="h-11 w-11 rounded-lg overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#0D0E12]">
                      <SmartImage src={p.thumbnail} alt={p.name} className="h-full w-full" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-neutral-950 dark:text-white truncate">{p.name}</p>
                      <p className="text-[11px] text-neutral-600 dark:text-slate-400">{p.sku} • {formatIndianNumber(p.soldCount)} sold</p>
                    </div>
                    <span className="font-mono font-bold text-neutral-950 dark:text-cyan-300">{formatINR(p.price)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Recent Orders</h2>
            {overview.recentOrders.length === 0 ? (
              <p className="text-xs text-neutral-600 dark:text-slate-400">No orders placed yet. Test placing an order via Checkout.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Order #</th>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Total</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-white/10">
                    {overview.recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-2.5 pr-4 font-mono font-bold text-indigo-700 dark:text-cyan-300">{o.orderNumber}</td>
                        <td className="py-2.5 pr-4 text-neutral-700 dark:text-slate-300">{o.email}</td>
                        <td className="py-2.5 pr-4 uppercase text-neutral-900 dark:text-blue-300 font-semibold">{o.status}</td>
                        <td className="py-2.5 pr-4 font-mono font-bold text-neutral-950 dark:text-white">{formatINR(o.totalAmount)}</td>
                        <td className="py-2.5 text-neutral-500 dark:text-slate-400">{new Date(o.createdAt).toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS & INVENTORY */}
      {tab === "products" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Create Product */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/admin/products", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(newProd),
                });
                if (res.ok) {
                  notify("Product Created", `${newProd.name} added to catalog.`, "success");
                  setNewProd({ ...newProd, name: "" });
                  loadProducts(1, prodSearch, stockFilter);
                  loadOverview();
                } else {
                  notify("Error", "Could not create product", "error");
                }
              }}
              className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-3 text-xs [&_input]:bg-white dark:[&_input]:bg-[#0B0C10] [&_input]:border-neutral-300 dark:[&_input]:border-white/15 [&_input]:text-neutral-950 dark:[&_input]:text-white [&_select]:bg-white dark:[&_select]:bg-[#0B0C10] [&_select]:border-neutral-300 dark:[&_select]:border-white/15 [&_select]:text-neutral-950 dark:[&_select]:text-white"
            >
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-neutral-900 dark:text-cyan-400" /> Add New Product
              </h2>
              <input
                required
                placeholder="Product Name (e.g. Aether Quantum Monitor 32)"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Brand"
                  value={newProd.brand}
                  onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  required
                  placeholder="Stock"
                  value={newProd.stockQuantity}
                  onChange={(e) => setNewProd({ ...newProd, stockQuantity: Number(e.target.value) })}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                />
                <select
                  value={newProd.categoryId}
                  onChange={(e) => {
                    const cat = categories.find((c) => c.id === e.target.value);
                    setNewProd({
                      ...newProd,
                      categoryId: e.target.value,
                      subcategoryId: cat?.subcategories?.[0]?.id || "",
                    });
                  }}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={newProd.subcategoryId}
                  onChange={(e) => setNewProd({ ...newProd, subcategoryId: e.target.value })}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                >
                  {activeSubcategories.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  placeholder="Price (INR)"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                />
                <input
                  type="number"
                  required
                  placeholder="Original Price (INR)"
                  value={newProd.originalPrice}
                  onChange={(e) => setNewProd({ ...newProd, originalPrice: Number(e.target.value) })}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                />
              </div>
              <button type="submit" className="w-full rounded-xl btn-glow-primary py-2.5 font-bold">
                Create Product
              </button>
            </form>

            {/* Bulk Price Update & CSV Import */}
            <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4 text-xs [&_input]:bg-white dark:[&_input]:bg-[#0B0C10] [&_input]:border-neutral-300 dark:[&_input]:border-white/15 [&_input]:text-neutral-950 dark:[&_input]:text-white [&_select]:bg-white dark:[&_select]:bg-[#0B0C10] [&_select]:border-neutral-300 dark:[&_select]:border-white/15 [&_select]:text-neutral-950 dark:[&_select]:text-white [&_textarea]:bg-white dark:[&_textarea]:bg-[#0B0C10] [&_textarea]:border-neutral-300 dark:[&_textarea]:border-white/15 [&_textarea]:text-neutral-950 dark:[&_textarea]:text-white">
              <div className="space-y-2">
                <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Bulk Category Price Adjustment</h2>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={bulkCatId}
                    onChange={(e) => setBulkCatId(e.target.value)}
                    className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={bulkPct}
                    onChange={(e) => setBulkPct(Number(e.target.value))}
                    className="w-24 rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white"
                  />
                  <span className="self-center text-neutral-600 dark:text-slate-400">% delta</span>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/admin/products", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "bulk_price_update", categoryId: bulkCatId, percentageDelta: bulkPct }),
                      });
                      if (res.ok) {
                        notify("Bulk Price Updated", "Category prices recalculated.", "success");
                        loadProducts(prodPage, prodSearch, stockFilter);
                      }
                    }}
                    className="rounded-xl border border-neutral-300 dark:border-cyan-400/40 bg-neutral-100 dark:bg-cyan-500/15 px-4 py-2 font-bold text-neutral-900 dark:text-cyan-300 hover:bg-neutral-200 dark:hover:bg-cyan-500/25"
                  >
                    Apply Bulk Price
                  </button>
                </div>
              </div>

              <div className="border-t border-neutral-200 dark:border-white/10 pt-4 space-y-2">
                <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white flex items-center gap-1.5">
                  <Upload className="h-4 w-4 text-violet-600 dark:text-violet-400" /> Bulk CSV Import
                </h3>
                <textarea
                  rows={3}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] p-2.5 font-mono text-[11px] text-neutral-900 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch("/api/admin/products/import", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ csv: csvText }),
                    });
                    const d = await res.json();
                    if (res.ok) {
                      notify("CSV Imported", `${d.imported} products imported.`, "success");
                      loadProducts(1, prodSearch, stockFilter);
                      loadOverview();
                    }
                  }}
                  className="rounded-xl btn-glow-primary px-4 py-2 font-bold"
                >
                  Import CSV Rows
                </button>
              </div>
            </div>
          </div>

          {/* Product Table */}
          <div className="glass-panel rounded-3xl p-6 space-y-4 [&_input]:bg-white dark:[&_input]:bg-[#0B0C10] [&_input]:border-neutral-300 dark:[&_input]:border-white/15 [&_input]:text-neutral-950 dark:[&_input]:text-white [&_select]:bg-white dark:[&_select]:bg-[#0B0C10] [&_select]:border-neutral-300 dark:[&_select]:border-white/15 [&_select]:text-neutral-950 dark:[&_select]:text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search SKU, name, brand..."
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-xs text-white"
                />
                <select
                  value={stockFilter}
                  onChange={(e) => {
                    setStockFilter(e.target.value);
                    loadProducts(1, prodSearch, e.target.value);
                  }}
                  className="rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-xs text-white"
                >
                  <option value="all">All Stock</option>
                  <option value="low">Low Stock (1–5)</option>
                  <option value="out">Out of Stock (0)</option>
                </select>
                <button
                  type="button"
                  onClick={() => loadProducts(1, prodSearch, stockFilter)}
                  className="rounded-xl btn-glow-primary px-4 py-2 text-xs font-bold"
                >
                  Filter
                </button>
              </div>

              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  disabled={prodPage <= 1}
                  onClick={() => {
                    const next = prodPage - 1;
                    setProdPage(next);
                    loadProducts(next, prodSearch, stockFilter);
                  }}
                  className="rounded-lg border border-neutral-300 dark:border-white/15 px-3 py-1.5 text-neutral-900 dark:text-white disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="self-center font-mono text-neutral-900 dark:text-white">Page {prodPage}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = prodPage + 1;
                    setProdPage(next);
                    loadProducts(next, prodSearch, stockFilter);
                  }}
                  className="rounded-lg border border-neutral-300 dark:border-white/15 px-3 py-1.5 text-neutral-900 dark:text-white"
                >
                  Next
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Price (₹)</th>
                    <th className="py-2 pr-3">Stock</th>
                    <th className="py-2 pr-3">Visibility</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-white/10">
                  {productsList.map((p) => (
                    <tr key={String(p.id)}>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div className="relative h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#0D0E12]">
                            <SmartImage src={String(p.thumbnail || "/images/fallback-product.svg")} alt={String(p.name)} priority className="h-full w-full" />
                          </div>
                          <div className="max-w-xs">
                            <p className="font-semibold text-neutral-950 dark:text-white truncate">{String(p.name)}</p>
                            <p className="text-[11px] text-neutral-600 dark:text-slate-400">{String(p.category_name)} • {String(p.brand)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-neutral-700 dark:text-slate-300">{String(p.sku)}</td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          defaultValue={Number(p.price)}
                          onBlur={async (e) => {
                            const val = Number(e.target.value);
                            if (val > 0 && val !== Number(p.price)) {
                              await fetch("/api/admin/products", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: p.id, price: val }),
                              });
                              notify("Price Updated", `${p.sku} -> ${formatINR(val)}`, "success");
                            }
                          }}
                          className="w-24 rounded-lg border border-white/15 bg-obsidian/60 px-2 py-1 font-mono text-white"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          defaultValue={Number(p.stock_quantity)}
                          onBlur={async (e) => {
                            const val = Math.max(0, Number(e.target.value));
                            if (val !== Number(p.stock_quantity)) {
                              await fetch("/api/admin/products", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: p.id, stockQuantity: val }),
                              });
                              notify("Stock Updated", `${p.sku} stock -> ${val}`, "success");
                            }
                          }}
                          className="w-20 rounded-lg border border-white/15 bg-obsidian/60 px-2 py-1 font-mono text-white"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          defaultValue={String(p.status)}
                          onChange={async (e) => {
                            await fetch("/api/admin/products", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: p.id, status: e.target.value }),
                            });
                            notify("Visibility Updated", `${p.sku} -> ${e.target.value}`, "info");
                          }}
                          className="rounded-lg border border-white/15 bg-obsidian/60 px-2 py-1 text-white"
                        >
                          <option value="active">Active</option>
                          <option value="draft">Draft</option>
                          <option value="archived">Archived</option>
                        </select>
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/products?id=${encodeURIComponent(String(p.id))}`, { method: "DELETE" });
                            setProductsList((prev) => prev.filter((item) => item.id !== p.id));
                            notify("Deleted", `${p.sku} removed from catalog.`, "info");
                          }}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                          title="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {tab === "orders" && (
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">Order Fulfillment Management</h2>
          {ordersList.length === 0 ? (
            <p className="text-xs text-neutral-600 dark:text-slate-400">No orders found yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-200 dark:border-white/10 text-neutral-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2">Status Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-white/10">
                  {ordersList.map((o) => (
                    <tr key={String(o.id)}>
                      <td className="py-3 pr-4 font-mono font-bold text-indigo-700 dark:text-cyan-300">{String(o.order_number)}</td>
                      <td className="py-3 pr-4 text-neutral-700 dark:text-slate-300">{String(o.guest_email)}</td>
                      <td className="py-3 pr-4 font-mono font-bold text-neutral-950 dark:text-white">{formatINR(Number(o.total_amount))}</td>
                      <td className="py-3 pr-4 text-neutral-500 dark:text-slate-400">{String(o.payment_method)} ({String(o.payment_status)})</td>
                      <td className="py-3">
                        <select
                          defaultValue={String(o.status)}
                          onChange={async (e) => {
                            await fetch("/api/admin/orders", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ orderId: o.id, status: e.target.value }),
                            });
                            notify("Order Updated", `${o.order_number} -> ${e.target.value}`, "success");
                          }}
                          className="rounded-lg border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] px-2.5 py-1.5 text-neutral-950 dark:text-white"
                        >
                          {["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "return_requested"].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CAMPAIGNS & BANNERS */}
      {tab === "campaigns" && (
        <div className="glass-panel rounded-3xl p-6 space-y-4 [&_input]:bg-white dark:[&_input]:bg-[#0B0C10] [&_input]:border-neutral-300 dark:[&_input]:border-white/15 [&_input]:text-neutral-950 dark:[&_input]:text-white">
          <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">Promotional Banners & Campaigns</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {campaignsList.map((c) => (
              <div key={String(c.id)} className="rounded-2xl border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-white/5 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-neutral-900 text-white dark:bg-blue-500/20 px-2 py-0.5 font-mono text-[10px] uppercase dark:text-cyan-300">
                    {String(c.type)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = Number(c.active) === 1 ? false : true;
                      await fetch("/api/admin/campaigns", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: c.id, active: next }),
                      });
                      setCampaignsList((prev) =>
                        prev.map((item) => (item.id === c.id ? { ...item, active: next ? 1 : 0 } : item))
                      );
                      notify("Campaign Toggled", `${c.title} updated.`, "info");
                    }}
                    className={cn(
                      "rounded-lg px-2.5 py-1 font-bold",
                      Number(c.active) === 1 ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300" : "bg-neutral-200 text-neutral-700 dark:bg-slate-700 dark:text-slate-300"
                    )}
                  >
                    {Number(c.active) === 1 ? "Active" : "Paused"}
                  </button>
                </div>
                <input
                  defaultValue={String(c.title)}
                  onBlur={async (e) => {
                    if (e.target.value !== String(c.title)) {
                      await fetch("/api/admin/campaigns", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: c.id, title: e.target.value }),
                      });
                      notify("Campaign Saved", "Headline updated live.", "success");
                    }
                  }}
                  className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] px-3 py-2 font-bold text-neutral-950 dark:text-white"
                />
                <input
                  defaultValue={String(c.link_url)}
                  onBlur={async (e) => {
                    if (e.target.value !== String(c.link_url)) {
                      await fetch("/api/admin/campaigns", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: c.id, linkUrl: e.target.value }),
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] px-3 py-1.5 font-mono text-[11px] text-indigo-700 dark:text-cyan-300"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: COUPONS */}
      {tab === "coupons" && (
        <div className="grid gap-6 lg:grid-cols-12 [&_input]:bg-white dark:[&_input]:bg-[#0B0C10] [&_input]:border-neutral-300 dark:[&_input]:border-white/15 [&_input]:text-neutral-950 dark:[&_input]:text-white [&_select]:bg-white dark:[&_select]:bg-[#0B0C10] [&_select]:border-neutral-300 dark:[&_select]:border-white/15 [&_select]:text-neutral-950 dark:[&_select]:text-white">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingCoupon(true);
              try {
                const res = await fetch("/api/admin/coupons", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    code: newCoupon.code,
                    discountType: newCoupon.discountType,
                    discountValue: Number(newCoupon.discountValue),
                    minOrderAmount: newCoupon.minOrderAmount === "" ? 0 : Number(newCoupon.minOrderAmount),
                    maxDiscountAmount:
                      newCoupon.discountType === "percentage" && newCoupon.maxDiscountAmount !== ""
                        ? Number(newCoupon.maxDiscountAmount)
                        : null,
                    description: newCoupon.description.trim() || undefined,
                  }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                  notify("Coupon Not Created", data.error || "Please check coupon details.", "error");
                  return;
                }
                notify("Coupon Created", `${data.code} (${data.description}) is now active.`, "success");
                setNewCoupon({
                  code: "",
                  discountType: "percentage",
                  discountValue: "20",
                  minOrderAmount: "1000",
                  maxDiscountAmount: "",
                  description: "",
                });
                const listRes = await fetch("/api/admin/coupons");
                const listData = await listRes.json();
                setCouponsList(listData.coupons ?? []);
              } finally {
                setSavingCoupon(false);
              }
            }}
            className="lg:col-span-4 glass-panel rounded-3xl p-6 space-y-3.5 text-xs h-fit"
          >
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Create Coupon</h2>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 dark:text-slate-400 mb-1">
                Coupon Code *
              </label>
              <input
                required
                placeholder="e.g. SAVE25"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                className="w-full rounded-xl border px-3 py-2 font-mono font-bold uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-slate-400 mb-1">
                  Discount Type *
                </label>
                <select
                  value={newCoupon.discountType}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, discountType: e.target.value as "percentage" | "fixed" })
                  }
                  className="w-full rounded-xl border px-3 py-2"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed INR (₹)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-slate-400 mb-1">
                  {newCoupon.discountType === "percentage" ? "Discount (%) *" : "Discount (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={newCoupon.discountType === "percentage" ? 100 : undefined}
                  required
                  placeholder={newCoupon.discountType === "percentage" ? "25" : "500"}
                  value={newCoupon.discountValue}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-slate-400 mb-1">
                  Min Order (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={newCoupon.minOrderAmount}
                  onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-slate-400 mb-1">
                  Max Cap (₹, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={newCoupon.discountType === "fixed"}
                  placeholder={newCoupon.discountType === "fixed" ? "N/A" : "e.g. 3000"}
                  value={newCoupon.discountType === "fixed" ? "" : newCoupon.maxDiscountAmount}
                  onChange={(e) => setNewCoupon({ ...newCoupon, maxDiscountAmount: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 font-mono disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 dark:text-slate-400 mb-1">
                Description (optional — auto-generated if empty)
              </label>
              <input
                type="text"
                placeholder="e.g. 25% off on all orders above ₹1,000"
                value={newCoupon.description}
                onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                className="w-full rounded-xl border px-3 py-2"
              />
            </div>

            {Number(newCoupon.discountValue) > 0 && (
              <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-[11px] text-neutral-700 dark:text-slate-300">
                <span className="font-bold text-neutral-950 dark:text-white">Rule Preview:</span>{" "}
                {newCoupon.discountType === "percentage"
                  ? `${newCoupon.discountValue}% off${
                      Number(newCoupon.maxDiscountAmount) > 0
                        ? ` up to ${formatINR(Number(newCoupon.maxDiscountAmount))}`
                        : ""
                    }`
                  : `Flat ${formatINR(Number(newCoupon.discountValue))} off`}{" "}
                {Number(newCoupon.minOrderAmount || 0) > 0
                  ? `on orders above ${formatINR(Number(newCoupon.minOrderAmount))}`
                  : "on all orders"}
              </div>
            )}

            <button
              type="submit"
              disabled={savingCoupon}
              className="w-full rounded-xl btn-glow-primary py-2.5 font-bold disabled:opacity-50"
            >
              {savingCoupon ? "Creating..." : "Create Coupon"}
            </button>
          </form>

          <div className="lg:col-span-8 glass-panel rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Active Marketplace Coupons ({couponsList.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {couponsList.map((c) => {
                const isEditing = editingCouponId === String(c.id);
                const dType = String(c.discount_type) === "fixed" ? "fixed" : "percentage";
                const dVal = Number(c.discount_value);
                const minOrd = Number(c.min_order_amount);
                const maxCap = c.max_discount_amount !== null ? Number(c.max_discount_amount) : null;
                const badgeText = dType === "fixed" ? `FLAT ${formatINR(dVal)} OFF` : `${dVal}% OFF`;

                return (
                  <div
                    key={String(c.id)}
                    className="rounded-2xl border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-white/5 p-4 text-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-mono text-sm font-extrabold text-indigo-700 dark:text-cyan-300">
                            {String(c.code)}
                          </p>
                          <span className="rounded-md border border-indigo-300/60 dark:border-cyan-400/30 bg-indigo-50 dark:bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-cyan-300">
                            {badgeText}
                          </span>
                        </div>
                        <p className="text-neutral-700 dark:text-slate-300 mt-1">{String(c.description)}</p>
                        <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-1">
                          Min order: {minOrd > 0 ? formatINR(minOrd) : "None"}
                          {maxCap ? ` • Max cap: ${formatINR(maxCap)}` : ""}
                          {" • "}Used: {Number(c.used_count)} / {Number(c.usage_limit)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = Number(c.active) !== 1;
                          await fetch("/api/admin/coupons", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: c.id, active: next }),
                          });
                          setCouponsList((prev) =>
                            prev.map((x) => (x.id === c.id ? { ...x, active: next ? 1 : 0 } : x))
                          );
                        }}
                        className={cn(
                          "rounded-lg px-2.5 py-1 font-bold shrink-0",
                          Number(c.active) === 1
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-neutral-200 text-neutral-700 dark:bg-slate-700 dark:text-slate-300"
                        )}
                      >
                        {Number(c.active) === 1 ? "Active" : "Disabled"}
                      </button>
                    </div>

                    {isEditing ? (
                      <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-black/30 p-3 space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <select
                            value={editCouponDraft.discountType}
                            onChange={(e) =>
                              setEditCouponDraft({
                                ...editCouponDraft,
                                discountType: e.target.value as "percentage" | "fixed",
                              })
                            }
                            className="rounded-lg border px-2 py-1 text-[11px]"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">₹ Fixed</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={editCouponDraft.discountValue}
                            onChange={(e) =>
                              setEditCouponDraft({ ...editCouponDraft, discountValue: e.target.value })
                            }
                            placeholder="Value"
                            className="rounded-lg border px-2 py-1 text-[11px] font-mono"
                          />
                          <input
                            type="number"
                            min={0}
                            value={editCouponDraft.minOrderAmount}
                            onChange={(e) =>
                              setEditCouponDraft({ ...editCouponDraft, minOrderAmount: e.target.value })
                            }
                            placeholder="Min ₹"
                            className="rounded-lg border px-2 py-1 text-[11px] font-mono"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCouponId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-white/15 px-2.5 py-1 text-[11px]"
                          >
                            <X className="h-3 w-3" /> Cancel
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/admin/coupons", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: c.id,
                                  discountType: editCouponDraft.discountType,
                                  discountValue: Number(editCouponDraft.discountValue),
                                  minOrderAmount:
                                    editCouponDraft.minOrderAmount === ""
                                      ? 0
                                      : Number(editCouponDraft.minOrderAmount),
                                  maxDiscountAmount:
                                    editCouponDraft.discountType === "percentage" &&
                                    editCouponDraft.maxDiscountAmount !== ""
                                      ? Number(editCouponDraft.maxDiscountAmount)
                                      : null,
                                }),
                              });
                              const d = await res.json().catch(() => ({}));
                              if (!res.ok) {
                                notify("Update Failed", d.error || "Invalid values", "error");
                                return;
                              }
                              notify("Coupon Updated", `${String(c.code)} rules saved.`, "success");
                              setEditingCouponId(null);
                              const listRes = await fetch("/api/admin/coupons");
                              const listData = await listRes.json();
                              setCouponsList(listData.coupons ?? []);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg btn-glow-primary px-3 py-1 text-[11px] font-bold"
                          >
                            <Check className="h-3 w-3" /> Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-neutral-200 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCouponId(String(c.id));
                            setEditCouponDraft({
                              discountType: dType,
                              discountValue: String(dVal),
                              minOrderAmount: String(minOrd),
                              maxDiscountAmount: maxCap ? String(maxCap) : "",
                              description: String(c.description),
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-white/15 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-white/10"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `/api/admin/coupons?id=${encodeURIComponent(String(c.id))}`,
                              { method: "DELETE" }
                            );
                            if (res.ok) {
                              setCouponsList((prev) => prev.filter((x) => x.id !== c.id));
                              notify("Coupon Deleted", `${String(c.code)} removed.`, "info");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: REVIEWS MODERATION */}
      {tab === "reviews" && (
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">Product Review Moderation</h2>
          <div className="space-y-2.5">
            {reviewsList.map((r) => (
              <div key={String(r.id)} className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-bold text-neutral-950 dark:text-white">
                    [{Number(r.rating)}★] {String(r.title)} — <span className="text-indigo-700 dark:text-cyan-300">{String(r.product_name)}</span>
                  </p>
                  <p className="text-neutral-700 dark:text-slate-300">{String(r.comment)}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-slate-400">By {String(r.author_name)} ({String(r.sku)})</p>
                </div>
                <select
                  defaultValue={String(r.status)}
                  onChange={async (e) => {
                    await fetch("/api/admin/reviews", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: r.id, status: e.target.value }),
                    });
                    notify("Review Moderated", `Status -> ${e.target.value}`, "info");
                  }}
                  className="rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] px-3 py-1.5 text-neutral-950 dark:text-white shrink-0"
                >
                  <option value="published">Published</option>
                  <option value="pending">Pending</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: BRANDS, CUSTOMERS & IMAGE MANAGER */}
      {tab === "taxonomy" && (
        <div className="grid gap-6 lg:grid-cols-12 [&_input]:bg-white dark:[&_input]:bg-[#0B0C10] [&_input]:border-neutral-300 dark:[&_input]:border-white/15 [&_input]:text-neutral-950 dark:[&_input]:text-white">
          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">Brand Management ({taxonomyData.brands.length})</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/admin/taxonomy", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ kind: "brand", ...newBrand }),
                });
                if (res.ok) {
                  notify("Brand Added", newBrand.name, "success");
                  setNewBrand({ name: "", country: "India", tier: "premium" });
                  fetch("/api/admin/taxonomy").then((r) => r.json()).then(setTaxonomyData);
                }
              }}
              className="flex gap-2"
            >
              <input required placeholder="Brand name" value={newBrand.name} onChange={(e) => setNewBrand({ ...newBrand, name: e.target.value })} className="flex-1 rounded-xl border border-white/15 bg-obsidian/60 px-3 py-2 text-white" />
              <button type="submit" className="rounded-xl btn-glow-primary px-4 py-2 font-bold">Add</button>
            </form>

            <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white pt-3 border-t border-neutral-200 dark:border-white/10">
              Registered Customers ({taxonomyData.customers.length})
            </h3>
            <div className="max-h-60 overflow-y-auto space-y-1.5">
              {taxonomyData.customers.map((u) => (
                <div key={String(u.id)} className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2">
                  <div>
                    <p className="font-semibold text-neutral-950 dark:text-white">{String(u.name)}</p>
                    <p className="text-[11px] text-neutral-500 dark:text-slate-400">{String(u.email)}</p>
                  </div>
                  <span className="rounded-md bg-neutral-900 text-white dark:bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold uppercase dark:text-cyan-300">
                    {String(u.role)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-indigo-600 dark:text-cyan-400" /> Reusable Product Image Management System
            </h2>
            <p className="text-neutral-600 dark:text-slate-400">
              Update any local studio asset path or swap in a custom hosted image URL — changes persist immediately in `image_assets`.
            </p>
            <div className="max-h-96 overflow-y-auto space-y-2.5 pr-1">
              {taxonomyData.imageAssets.map((a) => (
                <div key={String(a.id)} className="flex items-center gap-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 p-2.5">
                  <div className="h-12 w-12 rounded-lg overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#0D0E12]">
                    <SmartImage src={String(a.url)} alt={String(a.alt_text)} className="h-full w-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-neutral-950 dark:text-white truncate">{String(a.label)}</p>
                    <input
                      defaultValue={String(a.url)}
                      onBlur={async (e) => {
                        if (e.target.value !== String(a.url)) {
                          await fetch("/api/admin/taxonomy", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ kind: "image_asset", id: a.id, url: e.target.value }),
                          });
                          notify("Image Asset Updated", String(a.label), "success");
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-neutral-300 dark:border-white/15 bg-white dark:bg-[#0B0C10] px-2.5 py-1 font-mono text-[11px] text-indigo-700 dark:text-cyan-300"
                    />
                  </div>
                  <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
