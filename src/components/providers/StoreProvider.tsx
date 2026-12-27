"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { CartSummaryDTO, ProductDTO, UserDTO } from "@/types/ecommerce";

export type ThemeMode = "dark" | "light";

export interface DeliveryLocation {
  pincode: string;
  city: string;
}

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: "success" | "error" | "info";
}

interface StoreContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  user: UserDTO | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartSummaryDTO;
  cartLoading: boolean;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, variantId?: string | null, quantity?: number, openDrawer?: boolean) => Promise<boolean>;
  updateCartItem: (payload: { itemId?: string; quantity?: number; savedForLater?: boolean; couponCode?: string | null }) => Promise<{ ok: boolean; error?: string }>;
  removeCartItem: (itemId: string) => Promise<void>;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  quickViewProduct: ProductDTO | null;
  openQuickView: (product: ProductDTO) => void;
  closeQuickView: () => void;
  deliveryLocation: DeliveryLocation;
  setDeliveryLocation: (loc: DeliveryLocation) => void;
  notify: (title: string, description?: string, tone?: "success" | "error" | "info") => void;
}

const emptyCart: CartSummaryDTO = {
  items: [],
  savedItems: [],
  itemCount: 0,
  subtotal: 0,
  originalSubtotal: 0,
  productSavings: 0,
  couponCode: null,
  couponDiscount: 0,
  shippingFee: 0,
  freeShippingThreshold: 999,
  taxAmount: 0,
  totalAmount: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [user, setUser] = useState<UserDTO | null>(null);
  const [cart, setCart] = useState<CartSummaryDTO>(emptyCart);
  const [cartLoading, setCartLoading] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDTO | null>(null);
  const [deliveryLocation, setDeliveryLocationState] = useState<DeliveryLocation>({
    pincode: "560038",
    city: "Bengaluru",
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (title: string, description?: string, tone: "success" | "error" | "info" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Sync theme & delivery location from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("vexora_theme_v2") as ThemeMode | null;
    const initial: ThemeMode = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    try {
      const savedLoc = JSON.parse(localStorage.getItem("vexora_delivery_loc") || "null");
      if (savedLoc?.pincode && savedLoc?.city) {
        setDeliveryLocationState(savedLoc);
      }
    } catch {
      // ignore
    }
  }, []);

  const setDeliveryLocation = useCallback(
    (loc: DeliveryLocation) => {
      setDeliveryLocationState(loc);
      localStorage.setItem("vexora_delivery_loc", JSON.stringify(loc));
      notify("Delivery Location Updated", `Showing fastest shipping to ${loc.city} (${loc.pincode})`, "info");
    },
    [notify]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      localStorage.setItem("vexora_theme_v2", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        setCart(await res.json());
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds(data.productIds ?? []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshCart();
    refreshWishlist();
  }, [refreshUser, refreshCart, refreshWishlist]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    await Promise.all([refreshCart(), refreshWishlist()]);
    notify("Signed out", "Your session has ended safely.", "info");
  }, [notify, refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (productId: string, variantId?: string | null, quantity = 1, openDrawer = true) => {
      setCartLoading(true);
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, variantId: variantId ?? null, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify("Could not add item", data.error || "Please try again.", "error");
          return false;
        }
        setCart(data);
        if (openDrawer) setCartOpen(true);
        notify("Added to Cart", "Your bag has been updated.", "success");
        return true;
      } catch {
        notify("Network error", "Unable to reach cart service.", "error");
        return false;
      } finally {
        setCartLoading(false);
      }
    },
    [notify]
  );

  const updateCartItem = useCallback(
    async (payload: { itemId?: string; quantity?: number; savedForLater?: boolean; couponCode?: string | null }) => {
      setCartLoading(true);
      try {
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          notify("Update failed", data.error || "Please check your selection.", "error");
          return { ok: false, error: data.error };
        }
        setCart(data);
        if (payload.couponCode) {
          notify("Coupon applied", `Code ${payload.couponCode.toUpperCase()} activated.`, "success");
        }
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error" };
      } finally {
        setCartLoading(false);
      }
    },
    [notify]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      setCartLoading(true);
      try {
        const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setCart(await res.json());
          notify("Item removed", "Updated your shopping bag.", "info");
        }
      } finally {
        setCartLoading(false);
      }
    },
    [notify]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (res.ok) {
          const data = await res.json();
          setWishlistIds(data.productIds ?? []);
          notify(
            data.added ? "Saved to Wishlist" : "Removed from Wishlist",
            data.added ? "Item added to your saved collection." : undefined,
            data.added ? "success" : "info"
          );
        }
      } catch {
        notify("Error", "Could not update wishlist", "error");
      }
    },
    [notify]
  );

  return (
    <StoreContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        refreshUser,
        logout,
        cart,
        cartLoading,
        isCartOpen,
        setCartOpen,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        wishlistIds,
        toggleWishlist,
        quickViewProduct,
        openQuickView: (p) => setQuickViewProduct(p),
        closeQuickView: () => setQuickViewProduct(null),
        deliveryLocation,
        setDeliveryLocation,
        notify,
      }}
    >
      {children}

      {/* Toast Notification Stack (bottom-left so right-side Cart Drawer stays unobstructed) */}
      <div
        className="fixed bottom-5 left-5 z-[90] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none pr-8 sm:pr-0"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto glass-panel rounded-2xl px-4 py-3 flex items-start gap-3 shadow-2xl border border-white/15 animate-in fade-in slide-in-from-bottom-3 duration-200"
          >
            {t.tone === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />}
            {t.tone === "error" && <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />}
            {t.tone === "info" && <Info className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
              {t.description && (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
