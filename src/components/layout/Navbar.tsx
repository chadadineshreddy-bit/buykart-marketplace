"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Sun,
  Moon,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  ShieldCheck,
  TrendingUp,
  Clock,
  ArrowRight,
  LogOut,
  Package,
  MapPin,
} from "lucide-react";
import type { CategoryDTO } from "@/types/ecommerce";
import { useStore } from "@/components/providers/StoreProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn, formatINR } from "@/lib/utils";

interface SearchSuggestionResponse {
  query: string;
  products: {
    id: string;
    slug: string;
    name: string;
    brand: string;
    price: number;
    originalPrice: number;
    discountPercentage: number;
    thumbnail: string;
    categoryName: string;
  }[];
  categories: { type: string; name: string; href: string }[];
  brands: { name: string; href: string }[];
  trending: string[];
  didYouMean: string | null;
}

const PINCODE_CITIES: Record<string, string> = {
  "1": "New Delhi",
  "2": "Lucknow",
  "3": "Jaipur",
  "4": "Mumbai",
  "5": "Bengaluru",
  "6": "Chennai",
  "7": "Kolkata",
  "8": "Patna",
};

export function Navbar({ categories }: { categories: CategoryDTO[] }) {
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    user,
    logout,
    cart,
    setCartOpen,
    wishlistIds,
    deliveryLocation,
    setDeliveryLocation,
  } = useStore();

  const [megaOpen, setMegaOpen] = useState(false);
  const [activeCatId, setActiveCatId] = useState<string>(categories[0]?.id || "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [pinInput, setPinInput] = useState(deliveryLocation.pincode);
  const [cityInput, setCityInput] = useState(deliveryLocation.city);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionResponse | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [searching, setSearching] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);
  const locationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPinInput(deliveryLocation.pincode);
    setCityInput(deliveryLocation.city);
  }, [deliveryLocation]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("vexora_recent_searches") || "[]");
      if (Array.isArray(saved)) setRecentSearches(saved.slice(0, 6));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
      if (locationRef.current && !locationRef.current.contains(e.target as Node)) {
        setLocationOpen(false);
      }
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setSearchFocused(false);
        setAccountOpen(false);
        setLocationOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", keyHandler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", keyHandler);
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data: SearchSuggestionResponse = await res.json();
          setSuggestions(data);
          setHighlightIndex(-1);
        }
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(next);
    localStorage.setItem("vexora_recent_searches", JSON.stringify(next));
  };

  const submitSearch = (term: string) => {
    const clean = term.trim();
    setSearchFocused(false);
    setMobileOpen(false);
    if (!clean) {
      router.push("/shop");
      return;
    }
    saveRecentSearch(clean);
    router.push(`/search?q=${encodeURIComponent(clean)}`);
  };

  const activeCategory = categories.find((c) => c.id === activeCatId) || categories[0];

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const items = suggestions?.products ?? [];
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((prev) => Math.min(items.length - 1, prev + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((prev) => Math.max(-1, prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightIndex >= 0 && items[highlightIndex]) {
        setSearchFocused(false);
        router.push(`/product/${items[highlightIndex].slug}`);
      } else {
        submitSearch(query);
      }
    } else if (e.key === "Escape") {
      setSearchFocused(false);
    }
  };

  const handleApplyPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (!/^\d{6}$/.test(cleanPin)) return;
    const guessedCity = cityInput.trim() || PINCODE_CITIES[cleanPin[0]] || "India";
    setDeliveryLocation({ pincode: cleanPin, city: guessedCity });
    setLocationOpen(false);
  };

  const departmentShortcuts = [
    { label: "Today's Deals", href: "/shop?flashDeal=1", bold: true },
    { label: "Best Sellers", href: "/shop?bestseller=1&sort=bestselling" },
    { label: "New Releases", href: "/shop?newArrival=1&sort=newest" },
    { label: "Electronics", href: "/category/electronics" },
    { label: "Mobiles", href: "/category/electronics/smartphones" },
    { label: "Audio", href: "/category/audio" },
    { label: "Gaming", href: "/category/gaming" },
    { label: "Men's Fashion", href: "/category/mens-fashion" },
    { label: "Women's Fashion", href: "/category/womens-fashion" },
    { label: "Watches", href: "/category/watches-accessories" },
    { label: "Home & Kitchen", href: "/category/kitchen-appliances" },
    { label: "Beauty", href: "/category/beauty-personal-care" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="mx-auto max-w-[1440px] px-2.5 sm:px-6 pt-2">
        {/* Unified Floating Liquid Glass Pill Dock (Zero outer white double borders) */}
        <div
          className={cn(
            "glass-nav rounded-[28px] lg:rounded-[32px] transition-all duration-300 relative",
            scrolled && "glass-nav-scrolled"
          )}
        >
          {/* Main Top Navigation Bar */}
          <div className="px-3 py-2 sm:px-5 sm:py-2.5 relative z-20">
          <div className="flex items-center justify-between gap-1.5 sm:gap-3">
            {/* Left: Mobile Drawer + Brand + Deliver To */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex lg:hidden h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full liquid-pill text-neutral-900 dark:text-white shrink-0"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <Link
                href="/"
                onClick={() => {
                  setMegaOpen(false);
                  setSearchFocused(false);
                  setAccountOpen(false);
                  setLocationOpen(false);
                  setMobileOpen(false);
                }}
                className="relative z-30 shrink-0 cursor-pointer"
                aria-label="BUYKART Home"
              >
                <BrandLogo />
              </Link>

              {/* Deliver to Location Selector */}
              <div ref={locationRef} className="relative hidden xl:block">
                <button
                  type="button"
                  onClick={() => setLocationOpen((o) => !o)}
                  className="flex items-center gap-1.5 rounded-xl border border-transparent hover:border-neutral-200 dark:hover:border-white/15 hover:bg-neutral-100 dark:hover:bg-white/5 px-2.5 py-1.5 text-left transition-colors"
                >
                  <MapPin className="h-4 w-4 text-neutral-700 dark:text-neutral-300 shrink-0 mt-0.5" />
                  <div className="leading-tight">
                    <span className="block text-[10px] text-neutral-500 dark:text-neutral-400">Deliver to</span>
                    <span className="block text-xs font-bold text-neutral-950 dark:text-white truncate max-w-[120px]">
                      {deliveryLocation.city} {deliveryLocation.pincode}
                    </span>
                  </div>
                </button>

                {locationOpen && (
                  <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl p-4 shadow-2xl z-[70] bg-white dark:bg-[#0B0C10] border border-neutral-200 dark:border-white/15 space-y-3">
                    <p className="font-display text-xs font-bold text-neutral-950 dark:text-white">
                      Choose your delivery location
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Delivery speed &amp; stock availability update for your Indian pincode.
                    </p>
                    <form onSubmit={handleApplyPincode} className="space-y-2 text-xs">
                      <input
                        type="text"
                        maxLength={6}
                        value={pinInput}
                        onChange={(e) => {
                          const v = e.target.value;
                          setPinInput(v);
                          if (v.length >= 1 && PINCODE_CITIES[v[0]]) {
                            setCityInput(PINCODE_CITIES[v[0]]);
                          }
                        }}
                        placeholder="6-digit Pincode (e.g. 560038)"
                        className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-50 dark:bg-black px-3 py-2 text-neutral-950 dark:text-white"
                      />
                      <input
                        type="text"
                        value={cityInput}
                        onChange={(e) => setCityInput(e.target.value)}
                        placeholder="City"
                        className="w-full rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-50 dark:bg-black px-3 py-2 text-neutral-950 dark:text-white"
                      />
                      <button type="submit" className="w-full rounded-xl btn-glow-primary py-2 font-bold">
                        Update Location
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* Center: Clean Unified Search Bar (No squished All Categories dropdown) */}
            <div ref={searchContainerRef} className="relative z-[65] hidden md:block flex-1 max-w-2xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSearch(query);
                }}
                className="flex items-center rounded-full liquid-pill focus-within:ring-2 focus-within:ring-black/10 dark:focus-within:ring-white/20 overflow-hidden transition-all pl-4 pr-1.5 py-1"
              >
                <Search className="pointer-events-none h-4 w-4 text-neutral-400 shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search BUYKART — smartphones, laptops, watches, headphones..."
                  className="w-full bg-transparent py-1.5 text-sm text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none"
                  aria-label="Search products"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="rounded-full p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-white mr-1"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="rounded-full btn-glow-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 shrink-0"
                  aria-label="Submit search"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Search</span>
                </button>
              </form>

              {/* Live Search Suggestions */}
              {searchFocused && suggestions && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl p-4 shadow-2xl z-[75] max-h-[75vh] overflow-y-auto bg-white dark:bg-[#0B0C10] border border-neutral-200 dark:border-white/15 animate-in fade-in slide-in-from-top-2 duration-150">
                  {query.trim() === "" ? (
                    <div className="space-y-4">
                      {recentSearches.length > 0 && (
                        <div>
                          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            <Clock className="h-3.5 w-3.5" /> Recent Searches
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {recentSearches.map((term) => (
                              <button
                                key={term}
                                type="button"
                                onClick={() => {
                                  setQuery(term);
                                  submitSearch(term);
                                }}
                                className="rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-2.5 py-1 text-xs text-neutral-800 dark:text-neutral-200 hover:border-neutral-400"
                              >
                                {term}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <div>
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                          <TrendingUp className="h-3.5 w-3.5" /> Trending Across BUYKART
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {suggestions.trending.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => {
                                setQuery(term);
                                submitSearch(term);
                              }}
                              className="rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-white/15"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {suggestions.didYouMean && (
                        <div className="rounded-xl border border-neutral-300 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-xs text-neutral-800 dark:text-neutral-200">
                          Did you mean{" "}
                          <button
                            type="button"
                            onClick={() => {
                              setQuery(suggestions.didYouMean!);
                              submitSearch(suggestions.didYouMean!);
                            }}
                            className="font-bold underline"
                          >
                            {suggestions.didYouMean}
                          </button>
                          ?
                        </div>
                      )}

                      {suggestions.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {suggestions.categories.map((c) => (
                            <Link
                              key={c.href}
                              href={c.href}
                              onClick={() => setSearchFocused(false)}
                              className="rounded-lg border border-neutral-200 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200"
                            >
                              {c.name}
                            </Link>
                          ))}
                          {suggestions.brands.map((b) => (
                            <Link
                              key={b.href}
                              href={b.href}
                              onClick={() => setSearchFocused(false)}
                              className="rounded-lg border border-neutral-200 dark:border-white/15 bg-neutral-100 dark:bg-white/5 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200"
                            >
                              Brand: {b.name}
                            </Link>
                          ))}
                        </div>
                      )}

                      {searching ? (
                        <div className="space-y-2">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
                          ))}
                        </div>
                      ) : suggestions.products.length > 0 ? (
                        <div className="space-y-1.5">
                          {suggestions.products.map((p, idx) => (
                            <Link
                              key={p.id}
                              href={`/product/${p.slug}`}
                              onClick={() => {
                                saveRecentSearch(query);
                                setSearchFocused(false);
                              }}
                              className={cn(
                                "flex items-center gap-3 rounded-xl p-2 transition-colors",
                                highlightIndex === idx
                                  ? "bg-neutral-100 dark:bg-white/10 border border-neutral-300 dark:border-white/20"
                                  : "hover:bg-neutral-100 dark:hover:bg-white/5"
                              )}
                            >
                              <div className="h-12 w-12 rounded-lg overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10">
                                <SmartImage src={p.thumbnail} alt={p.name} className="h-full w-full" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                  {p.brand} • {p.categoryName}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="font-mono text-xs font-bold text-neutral-950 dark:text-white">
                                  {formatINR(p.price)}
                                </p>
                                {p.discountPercentage > 0 && (
                                  <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                    {p.discountPercentage}% off
                                  </p>
                                )}
                              </div>
                            </Link>
                          ))}
                          <button
                            type="button"
                            onClick={() => submitSearch(query)}
                            className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 py-2 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/10 transition-colors"
                          >
                            See all search results for &ldquo;{query}&rdquo; →
                          </button>
                        </div>
                      ) : (
                        <p className="py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
                          No direct matches for &ldquo;{query}&rdquo;. Press Enter for full search.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Theme, Account & Lists, Returns & Orders, Wishlist, Cart */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full liquid-pill text-neutral-800 dark:text-white transition-all"
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? <Sun className="h-4 w-4 text-white" /> : <Moon className="h-4 w-4 text-neutral-900" />}
              </button>

              {/* Account & Lists */}
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((o) => !o)}
                  className="inline-flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1.5 rounded-full liquid-pill sm:px-3 text-left text-neutral-900 dark:text-white transition-all"
                  aria-label="Account menu"
                >
                  <User className="h-4 w-4 shrink-0" />
                  <div className="hidden xl:block leading-tight">
                    <span className="block text-[10px] text-neutral-500 dark:text-neutral-400">
                      Hello, {user ? user.name.split(" ")[0] : "Sign in"}
                    </span>
                    <span className="flex items-center gap-0.5 text-xs font-bold text-neutral-950 dark:text-white">
                      Account &amp; Lists <ChevronDown className="h-3 w-3 opacity-70" />
                    </span>
                  </div>
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl p-2 shadow-2xl z-[75] bg-white dark:bg-[#0B0C10] border border-neutral-200 dark:border-white/15 animate-in fade-in slide-in-from-top-2 duration-150">
                    {user ? (
                      <>
                        <div className="px-3 py-2 border-b border-neutral-200 dark:border-white/10">
                          <p className="text-xs font-bold text-neutral-950 dark:text-white truncate">{user.name}</p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">{user.email}</p>
                        </div>
                        <div className="py-1 space-y-0.5 text-xs text-neutral-800 dark:text-neutral-200">
                          <Link
                            href="/account"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10"
                          >
                            <User className="h-3.5 w-3.5" /> My Account &amp; Profile
                          </Link>
                          <Link
                            href="/orders"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10"
                          >
                            <Package className="h-3.5 w-3.5" /> Returns &amp; Orders
                          </Link>
                          <Link
                            href="/wishlist"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10"
                          >
                            <Heart className="h-3.5 w-3.5" /> Saved Wishlist ({wishlistIds.length})
                          </Link>
                          {user.role === "admin" && (
                            <Link
                              href="/admin"
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-2 rounded-xl px-3 py-2 text-neutral-950 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10 font-bold"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> Admin Dashboard
                            </Link>
                          )}
                        </div>
                        <div className="pt-1 border-t border-neutral-200 dark:border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              logout();
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                          >
                            <LogOut className="h-3.5 w-3.5" /> Sign Out
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="p-2 space-y-2">
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 px-1">
                          Sign in to sync orders, saved addresses, and wishlist.
                        </p>
                        <Link
                          href="/login"
                          onClick={() => setAccountOpen(false)}
                          className="block w-full rounded-xl btn-glow-primary py-2 text-center text-xs font-semibold"
                        >
                          Sign In
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setAccountOpen(false)}
                          className="block w-full rounded-xl border border-neutral-300 dark:border-white/15 py-2 text-center text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
                        >
                          Create Account
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Returns & Orders */}
              <Link
                href="/orders"
                className="hidden xl:flex flex-col leading-tight rounded-xl border border-transparent hover:border-neutral-200 dark:hover:border-white/15 hover:bg-neutral-100 dark:hover:bg-white/5 px-2.5 py-1.5 transition-colors"
              >
                <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Returns</span>
                <span className="text-xs font-bold text-neutral-950 dark:text-white">&amp; Orders</span>
              </Link>

              <Link
                href="/wishlist"
                className="relative inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full liquid-pill text-neutral-800 dark:text-white transition-all"
                aria-label="Wishlist"
              >
                <Heart className="h-4 w-4" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 px-1 text-[10px] font-bold">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex h-8 sm:h-9 items-center gap-1 sm:gap-1.5 rounded-full bg-neutral-950/90 text-white dark:bg-white/95 dark:text-neutral-950 backdrop-blur-md px-3 sm:px-3.5 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.35)] hover:opacity-95 transition-all"
                aria-label="Open shopping cart"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="hidden sm:inline text-xs font-semibold">Cart</span>
                <span className="flex h-4 min-w-[16px] sm:h-5 sm:min-w-[20px] items-center justify-center rounded-full bg-white text-neutral-950 dark:bg-neutral-950 dark:text-white px-1 sm:px-1.5 text-[10px] sm:text-[11px] font-bold">
                  {cart.itemCount}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch(query);
            }}
            className="mt-2 flex md:hidden items-center relative"
          >
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search BUYKART — 10,500+ products..."
              className="w-full rounded-full liquid-pill py-2 pl-9 pr-16 text-xs text-neutral-950 dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1 rounded-full btn-glow-primary px-3 py-1 text-[11px] font-semibold"
            >
              Go
            </button>
          </form>
        </div>

        {/* Secondary Department Ribbon */}
        <div
          ref={megaRef}
          className="relative z-10 hidden lg:flex items-center justify-between gap-2 px-5 py-1.5 text-xs border-t border-black/[0.06] dark:border-white/[0.08]"
        >
          {/* All Departments Button */}
          <div className="shrink-0 flex items-center">
            <button
              type="button"
              onClick={() => setMegaOpen((o) => !o)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-bold transition-all cursor-pointer",
                megaOpen
                  ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"
                  : "liquid-pill text-neutral-950 dark:text-white"
              )}
              aria-expanded={megaOpen}
              aria-haspopup="true"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>All Departments</span>
              <ChevronDown className={cn("h-3 w-3 transition-transform", megaOpen && "rotate-180")} />
            </button>
            <span className="h-4 w-px bg-neutral-900/15 dark:bg-white/20 ml-2.5" />
          </div>

          {/* Scrollable Department Shortcuts */}
          <div className="flex flex-1 items-center gap-0.5 overflow-x-auto no-scrollbar">
            {departmentShortcuts.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "shrink-0 rounded-full px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap",
                  item.bold
                    ? "font-bold text-neutral-950 dark:text-white hover:bg-white/60 dark:hover:bg-white/15"
                    : "text-neutral-800 dark:text-neutral-200 hover:bg-white/60 dark:hover:bg-white/15 hover:text-neutral-950 dark:hover:text-white"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <Link
            href="/shop"
            className="hidden xl:inline-flex items-center gap-1 shrink-0 rounded-full liquid-pill px-3 py-1 text-[11px] font-bold text-neutral-950 dark:text-white"
          >
            Shop All
          </Link>

          {/* Mega Menu Dropdown Panel */}
          {megaOpen && (
            <div
              onMouseLeave={() => setMegaOpen(false)}
              className="absolute left-0 top-full mt-1.5 w-[min(920px,95vw)] z-[80] animate-in fade-in slide-in-from-top-2 duration-150"
            >
              <div className="rounded-2xl p-4 shadow-2xl grid grid-cols-12 gap-4 bg-white dark:bg-[#0B0C10] border border-neutral-200 dark:border-white/15">
                <div className="col-span-5 max-h-[420px] overflow-y-auto pr-2 border-r border-neutral-200 dark:border-white/10 space-y-0.5">
                  <div className="flex items-center justify-between px-3 pb-2 mb-1 border-b border-neutral-200 dark:border-white/10">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      All 20 Departments
                    </span>
                    <button
                      type="button"
                      onClick={() => setMegaOpen(false)}
                      className="rounded-md p-1 text-neutral-400 hover:text-neutral-950 dark:hover:text-white"
                      aria-label="Close departments menu"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/category/${cat.slug}`}
                      onMouseEnter={() => setActiveCatId(cat.id)}
                      onClick={() => setMegaOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                        activeCategory?.id === cat.id
                          ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-bold"
                          : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5"
                      )}
                    >
                      <span className="truncate">{cat.name}</span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
                    </Link>
                  ))}
                </div>

                {activeCategory && (
                  <div className="col-span-7 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-white/10">
                        <div>
                          <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                            {activeCategory.name}
                          </h3>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
                            {activeCategory.description}
                          </p>
                        </div>
                        <Link
                          href={`/category/${activeCategory.slug}`}
                          onClick={() => setMegaOpen(false)}
                          className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 dark:bg-white/10 px-2.5 py-1 text-xs font-semibold text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/20 shrink-0"
                        >
                          View All ({activeCategory.productCount})
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {(activeCategory.subcategories ?? []).map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/category/${activeCategory.slug}/${sub.slug}`}
                            onClick={() => setMegaOpen(false)}
                            className="group flex items-center gap-2.5 rounded-xl p-2 hover:bg-neutral-100 dark:hover:bg-white/5 border border-transparent hover:border-neutral-200 dark:hover:border-white/10 transition-all"
                          >
                            <div className="h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-neutral-200 dark:border-white/10">
                              <SmartImage src={sub.image} alt={sub.name} className="h-full w-full" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                                {sub.name}
                              </p>
                              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                {sub.productCount} products
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10 p-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                          Seasonal Offer in {activeCategory.name}
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          Extra 15% off with BUYKART15 • Express Delivery
                        </p>
                      </div>
                      <Link
                        href={`/category/${activeCategory.slug}?sort=discount`}
                        onClick={() => setMegaOpen(false)}
                        className="rounded-lg btn-glow-primary px-3 py-1.5 text-xs font-semibold"
                      >
                        Explore Deals
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[80] flex lg:hidden">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white dark:bg-[#0B0C10] border-r border-neutral-200 dark:border-white/15 p-4 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-white/10">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl p-2 text-neutral-800 dark:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-3 space-y-1 border-b border-neutral-200 dark:border-white/10 text-sm font-medium text-neutral-900 dark:text-white">
              <Link href="/" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10">
                Home
              </Link>
              <Link href="/shop" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10">
                Shop All Products
              </Link>
              <Link href="/shop?flashDeal=1" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 font-bold hover:bg-neutral-100 dark:hover:bg-white/10">
                Today&apos;s Flash Deals
              </Link>
              <Link href="/orders" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10">
                Returns &amp; Orders
              </Link>
              <Link href="/wishlist" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 hover:bg-neutral-100 dark:hover:bg-white/10">
                Wishlist ({wishlistIds.length})
              </Link>
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 font-bold hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  Admin Dashboard
                </Link>
              )}
            </div>

            <p className="mt-4 mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              All Departments ({categories.length})
            </p>
            <div className="space-y-1 flex-1 overflow-y-auto text-neutral-800 dark:text-neutral-200">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <span>{cat.name}</span>
                  <span className="text-[11px] text-neutral-400">{cat.productCount}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
