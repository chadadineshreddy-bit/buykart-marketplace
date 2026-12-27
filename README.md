# BUYKART — Curated Luxury & Next-Gen Marketplace

A full-stack, multi-category e-commerce marketplace built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Drizzle ORM**, and **SQLite / libSQL** with **10,593 deterministic demonstration products** across **20 categories** and **99 subcategories**.

## Quick Start

```bash
npm install
npm run db:migrate
npm run assets:generate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Scale Catalog to 50,000+ Products
```bash
npm run db:seed:50k
```

## Demo Accounts (Seeded in DB with `scrypt` hashes)
- **Customer**: `riya@example.com` / `BuykartShop#2026`
- **Admin**: `admin@buykart.store` / `BuykartAdmin#2026`

## Key Features
- **Glossy Obsidian Glassmorphism & Persistent Dark/Light Theme**
- **Floating Sticky Mega-Menu Navbar + Debounced FTS5 Intelligent Search** (with typo tolerance, thumbnails, categories, brands, and recent/trending searches)
- **8-Slide Cinematic Hero Carousel & 20 Dedicated Category / 99 Subcategory Pages**
- **Server-Side Filtering, Sorting & Pagination** across 10,593+ products
- **Product Detail Pages** with variant switching, hover zoom, fullscreen lightbox, pincode delivery checker, Frequently Bought Together bundles, and customer reviews
- **Persistent Cart, Wishlist, 6-Step Checkout (Sandbox UPI/Card + COD), and Order Tracking Timeline**
- **Protected Admin Dashboard (`/admin`)** with KPIs, category analytics, product CRUD, bulk category pricing, CSV import/export, campaign/banner editor, coupon manager, review moderation, and reusable image manager.

## Environment Variables
Copy `.env.example` to `.env.local` to customize `DATABASE_URL` (defaults to local `file:./data/vexora.db` and supports remote Turso/libSQL or Vercel-compatible deployments).
