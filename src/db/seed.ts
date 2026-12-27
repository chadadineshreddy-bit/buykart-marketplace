import fs from "fs";
import path from "path";
import crypto from "crypto";
import { client, db, ensureDbPragmas } from "./index";
import { runMigrations } from "./migrate";
import {
  categories,
  subcategories,
  brands,
  sellers,
  users,
  addresses,
  coupons,
  campaigns,
} from "./schema";
import {
  CATALOG_TAXONOMY,
  COLOR_PALETTE,
  SELLER_SEEDS,
} from "./catalog-taxonomy";
import { calculateDiscount, slugify } from "../lib/utils";
import {
  HERO_BANNER_PATHS,
  getCategoryTileImage,
  getCategoryBannerImage,
  getSubcategoryImageSet,
  colorNameToSlug,
} from "../lib/images";

// Deterministic PRNG (Mulberry32) so re-runs produce identical SKUs, prices, ratings, and stock
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function roundToAttractiveInr(raw: number): number {
  if (raw < 500) return Math.max(149, Math.round(raw / 10) * 10 - 1);
  if (raw < 2000) return Math.round(raw / 50) * 50 - 1;
  if (raw < 15000) return Math.round(raw / 100) * 100 - 1;
  if (raw < 60000) return Math.round(raw / 500) * 500 - 1;
  return Math.round(raw / 1000) * 1000 - 1;
}

const REVIEW_TITLES_POS = [
  "Exceeded expectations in daily use",
  "Build quality feels genuinely flagship",
  "Worth every rupee — zero regrets",
  "Fast delivery and pristine packaging",
  "Sleek design and reliable performance",
  "Best in this price segment by far",
  "Premium finish and great attention to detail",
];

const REVIEW_COMMENTS = [
  "Been using this for three weeks now and the fit, finish, and reliability are top-tier. Packaging from BUYKART was tamper-proof and arrived ahead of schedule.",
  "Checked multiple options before ordering this one. The material quality and real-world performance easily beat pricier alternatives.",
  "Color accuracy matches the studio photos closely, and customer support answered my sizing/spec question quickly. Strongly recommended.",
  "Solid everyday value. No loose seams or cheap plastics anywhere, and the warranty registration worked smoothly.",
  "Purchased during the seasonal drop with a coupon code. Arrived in 2 days in Bengaluru and works right out of the box.",
];

const REVIEW_AUTHORS = [
  "Aarav Sharma",
  "Priya Nair",
  "Rohan Kulkarni",
  "Ananya Verma",
  "Vikramaditya Rao",
  "Meera Iyer",
  "Kabir Malhotra",
  "Sneha Deshmukh",
  "Aditya Menon",
  "Ishita Bose",
  "Siddharth Kapoor",
  "Divya Krishnan",
];

async function batchInsert(
  sql: string,
  rows: (string | number | null)[][],
  chunkSize = 250
) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    await client.batch(
      chunk.map((args) => ({ sql, args })),
      "write"
    );
  }
}

export async function seedDatabase(targetProducts = 10500) {
  await runMigrations();
  await ensureDbPragmas();

  const existingRes = await client.execute("SELECT COUNT(*) as cnt FROM products");
  const existingCount = Number(existingRes.rows[0]?.cnt ?? 0);
  if (existingCount >= targetProducts) {
    console.log(`Database already contains ${existingCount} products (>= target ${targetProducts}). Skipping duplicate generation.`);
    return { existingCount, created: 0 };
  }

  console.log(`Seeding BUYKART marketplace database (target: ${targetProducts} products)...`);
  const startTime = Date.now();
  const rng = createRng(20261226);
  const nowIso = new Date("2026-12-20T10:00:00.000Z").toISOString();

  // 1. Seed Sellers
  for (const s of SELLER_SEEDS) {
    await db
      .insert(sellers)
      .values(s)
      .onConflictDoNothing({ target: sellers.id });
  }

  // 2. Seed Categories, Subcategories, Brands & Image Assets
  const categoryRecords: {
    id: string;
    slug: string;
    name: string;
    brands: { id: string; name: string; tier: string }[];
    subcategories: {
      id: string;
      slug: string;
      name: string;
      def: (typeof CATALOG_TAXONOMY)[number]["subcategories"][number];
    }[];
  }[] = [];

  let subcatOrder = 0;
  const brandSeen = new Map<string, string>();
  const imageAssetRows: (string | number | null)[][] = [];

  for (let cIdx = 0; cIdx < CATALOG_TAXONOMY.length; cIdx++) {
    const cat = CATALOG_TAXONOMY[cIdx];
    const catId = `cat_${String(cIdx + 1).padStart(2, "0")}`;
    const catTileImg = getCategoryTileImage(cat.slug);
    const catBannerImg = getCategoryBannerImage(cat.slug);

    await db
      .insert(categories)
      .values({
        id: catId,
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        image: catTileImg,
        bannerImage: catBannerImg,
        accentColor: cat.accentColor,
        iconName: cat.iconName,
        displayOrder: cIdx + 1,
        featured: cat.featured ? 1 : 0,
        createdAt: nowIso,
      })
      .onConflictDoNothing({ target: categories.id });

    imageAssetRows.push([
      `img_cat_${cat.slug}`,
      `category:${cat.slug}`,
      cat.slug,
      null,
      `${cat.name} Tile`,
      catTileImg,
      `${cat.name} curated showcase`,
      null,
      "1:1",
      "local_studio",
      nowIso,
    ]);

    const catBrands: { id: string; name: string; tier: string }[] = [];
    for (const b of cat.brands) {
      const bSlug = slugify(b.name);
      let bId = brandSeen.get(bSlug);
      if (!bId) {
        bId = `brd_${String(brandSeen.size + 1).padStart(3, "0")}`;
        brandSeen.set(bSlug, bId);
        await db
          .insert(brands)
          .values({
            id: bId,
            slug: bSlug,
            name: b.name,
            logo: `/images/brands/${bSlug}.svg`,
            description: `${b.name} — Engineered ${cat.name.toLowerCase()} excellence from ${b.country}.`,
            tier: b.tier,
            featured: b.tier === "flagship" ? 1 : 0,
            country: b.country,
          })
          .onConflictDoNothing({ target: brands.id });
      }
      catBrands.push({ id: bId, name: b.name, tier: b.tier });
    }

    const subcatList: {
      id: string;
      slug: string;
      name: string;
      def: (typeof CATALOG_TAXONOMY)[number]["subcategories"][number];
    }[] = [];

    for (const sub of cat.subcategories) {
      subcatOrder++;
      const subId = `sub_${String(subcatOrder).padStart(3, "0")}`;
      const subImgs = getSubcategoryImageSet(cat.slug, sub.slug, COLOR_PALETTE[0].name);

      await db
        .insert(subcategories)
        .values({
          id: subId,
          categoryId: catId,
          slug: sub.slug,
          name: sub.name,
          description: sub.description,
          image: subImgs.thumbnail,
          specTemplate: JSON.stringify(sub.specTemplate),
          displayOrder: subcatOrder,
        })
        .onConflictDoNothing({ target: subcategories.id });

      for (const color of COLOR_PALETTE.slice(0, 4)) {
        const cSlug = colorNameToSlug(color.name);
        const key = `product:${cat.slug}:${sub.slug}:${cSlug}`;
        imageAssetRows.push([
          `img_${subId}_${cSlug}`,
          key,
          cat.slug,
          sub.slug,
          `${sub.name} (${color.name})`,
          `/images/products/${cat.slug}/${sub.slug}/${cSlug}-front.webp`,
          `${sub.name} in ${color.name}`,
          color.name,
          "1:1",
          "local_studio",
          nowIso,
        ]);
      }

      subcatList.push({ id: subId, slug: sub.slug, name: sub.name, def: sub });
    }

    categoryRecords.push({
      id: catId,
      slug: cat.slug,
      name: cat.name,
      brands: catBrands,
      subcategories: subcatList,
    });
  }

  await batchInsert(
    `INSERT OR IGNORE INTO image_assets (id, key, category_slug, subcategory_slug, label, url, alt_text, color_tag, aspect_ratio, source_type, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    imageAssetRows
  );

  // 3. Seed Demo Customer & Admin Users (hashed via scrypt)
  const adminId = "usr_admin_01";
  const demoUserId = "usr_customer_01";
  await db
    .insert(users)
    .values([
      {
        id: adminId,
        name: "Aarav Mehta (Admin)",
        email: "admin@buykart.store",
        phone: "+91 98765 00001",
        passwordHash: hashPassword("BuykartAdmin#2026"),
        role: "admin",
        avatar: null,
        notifyOrders: 1,
        notifyPromos: 1,
        notifyRestock: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: demoUserId,
        name: "Riya Deshmukh",
        email: "riya@example.com",
        phone: "+91 98201 44512",
        passwordHash: hashPassword("BuykartShop#2026"),
        role: "customer",
        avatar: null,
        notifyOrders: 1,
        notifyPromos: 1,
        notifyRestock: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ])
    .onConflictDoNothing({ target: users.email });

  await db
    .insert(addresses)
    .values({
      id: "addr_demo_01",
      userId: demoUserId,
      fullName: "Riya Deshmukh",
      phone: "+91 98201 44512",
      line1: "402, Skyview Residences, Indiranagar 100ft Road",
      line2: "Near Metro Station",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560038",
      country: "India",
      label: "Home",
      isDefault: 1,
      createdAt: nowIso,
    })
    .onConflictDoNothing({ target: addresses.id });

  // 4. Seed Coupons
  const futureDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const couponSeeds = [
    {
      id: "cpn_01",
      code: "BUYKART15",
      description: "15% off up to ₹3,000 on orders above ₹2,499",
      discountType: "percentage",
      discountValue: 15,
      minOrderAmount: 2499,
      maxDiscountAmount: 3000,
      usageLimit: 10000,
      usedCount: 412,
      active: 1,
      expiresAt: futureDate,
      createdAt: nowIso,
    },
    {
      id: "cpn_02",
      code: "WELCOME500",
      description: "Flat ₹500 instant discount on orders above ₹1,999",
      discountType: "fixed",
      discountValue: 500,
      minOrderAmount: 1999,
      maxDiscountAmount: 500,
      usageLimit: 50000,
      usedCount: 1890,
      active: 1,
      expiresAt: futureDate,
      createdAt: nowIso,
    },
    {
      id: "cpn_03",
      code: "LUXE20",
      description: "20% off up to ₹8,000 on orders above ₹19,999",
      discountType: "percentage",
      discountValue: 20,
      minOrderAmount: 19999,
      maxDiscountAmount: 8000,
      usageLimit: 5000,
      usedCount: 98,
      active: 1,
      expiresAt: futureDate,
      createdAt: nowIso,
    },
    {
      id: "cpn_04",
      code: "FLASH300",
      description: "Flat ₹300 off on Flash Deals above ₹999",
      discountType: "fixed",
      discountValue: 300,
      minOrderAmount: 999,
      maxDiscountAmount: 300,
      usageLimit: 25000,
      usedCount: 731,
      active: 1,
      expiresAt: futureDate,
      createdAt: nowIso,
    },
  ];
  for (const c of couponSeeds) {
    await db.insert(coupons).values(c).onConflictDoNothing({ target: coupons.code });
  }

  // 5. Seed Configurable Campaigns (Hero Banners, Announcement Bar, Flash Sale with real end timestamp)
  const flashSaleEnd = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();
  const dealEnd = new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString();
  const seasonEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  const campaignSeeds = [
    {
      id: "cmp_announcement_01",
      type: "announcement",
      title: "Free Express Delivery on Orders Above ₹999 • Use Code BUYKART15 for 15% Off",
      subtitle: "Obsidian Winter Drop Live Now — Extra ₹500 Off with WELCOME500",
      badge: "LIMITED DROP",
      ctaLabel: "Shop Flash Deals",
      secondaryCtaLabel: null,
      linkUrl: "/shop?flashDeal=1",
      imageUrl: null,
      accentColor: "#3B82F6",
      discountText: "15% OFF",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 1,
      active: 1,
      metadata: JSON.stringify({ code: "BUYKART15" }),
    },
    {
      id: "cmp_flash_01",
      type: "flash_sale",
      title: "Obsidian Midnight Flash Drop",
      subtitle: "Curated flagship electronics, audio & luxury timepieces at limited-hour markdowns.",
      badge: "FLASH SALE",
      ctaLabel: "View All Deals",
      secondaryCtaLabel: null,
      linkUrl: "/shop?flashDeal=1",
      imageUrl: null,
      accentColor: "#06B6D4",
      discountText: "UP TO 55% OFF",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: flashSaleEnd,
      displayOrder: 1,
      active: 1,
      metadata: JSON.stringify({}),
    },
    {
      id: "cmp_deal_01",
      type: "deal_of_day",
      title: "Deal of the Day",
      subtitle: "Handpicked daily centerpiece with verified lowest seasonal price.",
      badge: "24HR SPOTLIGHT",
      ctaLabel: "Claim Deal",
      secondaryCtaLabel: null,
      linkUrl: "/shop?sort=discount",
      imageUrl: null,
      accentColor: "#F59E0B",
      discountText: "45% OFF TODAY",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: dealEnd,
      displayOrder: 1,
      active: 1,
      metadata: JSON.stringify({}),
    },
    {
      id: "cmp_hero_01",
      type: "hero_banner",
      title: "Titanium Flagship Smartphones",
      subtitle: "LTPO 120Hz AMOLED displays, 200MP periscope optics, and next-gen neural silicon.",
      badge: "FLAGSHIP ELECTRONICS",
      ctaLabel: "Shop Smartphones",
      secondaryCtaLabel: "Explore Electronics",
      linkUrl: "/category/electronics/smartphones",
      imageUrl: HERO_BANNER_PATHS.smartphones,
      accentColor: "#3B82F6",
      discountText: "Up to ₹15,000 Exchange Bonus",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 1,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/electronics" }),
    },
    {
      id: "cmp_hero_02",
      type: "hero_banner",
      title: "Precision Creator Ultrabooks",
      subtitle: "Anodized space-black workstations with 3.2K OLED panels and 18-hour battery endurance.",
      badge: "STUDIO WORKSTATIONS",
      ctaLabel: "Shop Laptops",
      secondaryCtaLabel: "View Accessories",
      linkUrl: "/category/electronics/laptops",
      imageUrl: HERO_BANNER_PATHS.laptops,
      accentColor: "#8B5CF6",
      discountText: "Save Up to 32% + No-Cost EMI",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 2,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/computers-office" }),
    },
    {
      id: "cmp_hero_03",
      type: "hero_banner",
      title: "Atelier Winter Couture & Tailoring",
      subtitle: "Supima cotton, Italian wool trenches, and handloom silk curated for modern silhouettes.",
      badge: "NEW SEASON EDIT",
      ctaLabel: "Shop Men's Fashion",
      secondaryCtaLabel: "Shop Women's Edit",
      linkUrl: "/category/mens-fashion",
      imageUrl: HERO_BANNER_PATHS.fashion,
      accentColor: "#F59E0B",
      discountText: "Flat 30–50% Off Launch Edit",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 3,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/womens-fashion" }),
    },
    {
      id: "cmp_hero_04",
      type: "hero_banner",
      title: "Horology & Titanium Smartwatches",
      subtitle: "Sapphire-crystal automatic chronographs beside dual-GPS AMOLED wearables.",
      badge: "LUXURY TIMEPIECES",
      ctaLabel: "Shop Watches",
      secondaryCtaLabel: "Explore Smartwatches",
      linkUrl: "/category/watches-accessories/watches",
      imageUrl: HERO_BANNER_PATHS.watches,
      accentColor: "#F59E0B",
      discountText: "Up to 35% Off Signature Dials",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 4,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/watches-accessories/smartwatches" }),
    },
    {
      id: "cmp_hero_05",
      type: "hero_banner",
      title: "Esports Pro Gaming Arsenal",
      subtitle: "240Hz OLED rigs, Hall-effect controllers, and rapid-trigger gasket mechanical keyboards.",
      badge: "NEXT-GEN GAMING",
      ctaLabel: "Shop Gaming",
      secondaryCtaLabel: "Explore Peripherals",
      linkUrl: "/category/gaming",
      imageUrl: HERO_BANNER_PATHS.gaming,
      accentColor: "#06B6D4",
      discountText: "Starting ₹1,499 • Pro Bundles",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 5,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/gaming/keyboards" }),
    },
    {
      id: "cmp_hero_06",
      type: "hero_banner",
      title: "Architectural Home & Barista Kitchen",
      subtitle: "19-bar espresso stations, dual-zone digital air fryers, and sculptural ambient lighting.",
      badge: "MODERN LIVING",
      ctaLabel: "Shop Kitchen",
      secondaryCtaLabel: "Explore Home & Living",
      linkUrl: "/category/kitchen-appliances",
      imageUrl: HERO_BANNER_PATHS.homeKitchen,
      accentColor: "#10B981",
      discountText: "Up to 40% Off Appliance Edit",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 6,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/home-living" }),
    },
    {
      id: "cmp_hero_07",
      type: "hero_banner",
      title: "Clinical Skincare & Reserve Fragrances",
      subtitle: "Ceramide serums, oud extraits de parfum, and ionic beauty tech crafted for ritual.",
      badge: "BEAUTY ATELIER",
      ctaLabel: "Shop Beauty",
      secondaryCtaLabel: "Explore Fragrances",
      linkUrl: "/category/beauty-personal-care",
      imageUrl: HERO_BANNER_PATHS.beauty,
      accentColor: "#A855F7",
      discountText: "Buy 2 Get Extra 15% Off",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 7,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/category/beauty-personal-care/fragrances" }),
    },
    {
      id: "cmp_hero_08",
      type: "hero_banner",
      title: "The Grand Obsidian Festival Sale",
      subtitle: "Across 10,500+ curated products in 20 categories — extra 15% off with code BUYKART15.",
      badge: "SEASONAL MEGA EVENT",
      ctaLabel: "Shop All Deals",
      secondaryCtaLabel: "Under ₹4,999 Edit",
      linkUrl: "/shop?sort=discount",
      imageUrl: HERO_BANNER_PATHS.seasonal,
      accentColor: "#3B82F6",
      discountText: "Up to 60% Off Storewide",
      freeShippingThreshold: 999,
      startsAt: nowIso,
      endsAt: seasonEnd,
      displayOrder: 8,
      active: 1,
      metadata: JSON.stringify({ secondaryLink: "/shop?maxPrice=4999" }),
    },
  ];

  for (const camp of campaignSeeds) {
    await db.insert(campaigns).values(camp).onConflictDoNothing({ target: campaigns.id });
  }

  // 6. Generate 10,500+ Realistic Products + Variants + FTS + Reviews
  const totalSubcategories = categoryRecords.reduce((sum, c) => sum + c.subcategories.length, 0);
  const perSubcategory = Math.ceil(targetProducts / totalSubcategories);

  const productRows: (string | number | null)[][] = [];
  const variantRows: (string | number | null)[][] = [];
  const ftsRows: (string | number | null)[][] = [];
  const reviewRows: (string | number | null)[][] = [];

  let globalProductCounter = 0;
  let globalVariantCounter = 0;
  let globalReviewCounter = 0;
  const usedSlugs = new Set<string>();

  for (let cIdx = 0; cIdx < categoryRecords.length; cIdx++) {
    const cat = categoryRecords[cIdx];
    for (const sub of cat.subcategories) {
      const def = sub.def;
      for (let i = 0; i < perSubcategory; i++) {
        globalProductCounter++;
        const pId = `prd_${String(globalProductCounter).padStart(5, "0")}`;
        const skuPrefix = cat.slug.slice(0, 3).toUpperCase();
        const sku = `VXR-${skuPrefix}-${String(globalProductCounter).padStart(5, "0")}`;

        const brandObj = cat.brands[(i + globalProductCounter) % cat.brands.length];
        const series = def.seriesNames[i % def.seriesNames.length];
        const noun = def.descriptorNouns[Math.floor(i / def.seriesNames.length) % def.descriptorNouns.length];
        const edition = def.editionTags[(i * 3 + globalProductCounter) % def.editionTags.length];
        const genCode = `G${(i % 4) + 1}`;
        const variantNum = Math.floor(i / (def.seriesNames.length * def.descriptorNouns.length)) + 1;

        const colorIdx = (i + globalProductCounter) % 4; // maps to our 4 primary rendered studio colorways
        const primaryColorObj = COLOR_PALETTE[colorIdx];
        const altColorObj = COLOR_PALETTE[(colorIdx + 1) % 4];
        const thirdColorObj = COLOR_PALETTE[(colorIdx + 2) % 4];

        const material = def.materials[i % def.materials.length];
        const storage = def.storages ? def.storages[i % def.storages.length] : null;
        const ram = def.rams ? def.rams[i % def.rams.length] : null;
        const defaultSize = def.sizes[i % def.sizes.length];

        // Construct authentic, never-generic product title
        const specHighlight =
          ram && storage
            ? `${ram}/${storage}`
            : storage
            ? storage
            : def.sizes.length > 1 && !def.sizes[0].includes("Standard")
            ? defaultSize
            : edition;

        const nameParts = [
          brandObj.name,
          series,
          noun,
          variantNum > 1 ? `Mk ${variantNum}` : genCode,
          `(${primaryColorObj.name}, ${specHighlight})`,
        ];
        const name = nameParts.join(" ");

        let baseSlug = slugify(`${brandObj.name}-${series}-${noun}-${sku.toLowerCase()}`);
        if (usedSlugs.has(baseSlug)) {
          baseSlug = `${baseSlug}-${globalProductCounter}`;
        }
        usedSlugs.add(baseSlug);

        // Realistic pricing & discount calculation
        const [minP, maxP] = def.priceRange;
        const tierMult =
          brandObj.tier === "flagship" ? 0.55 + rng() * 0.45 : brandObj.tier === "premium" ? 0.25 + rng() * 0.55 : rng() * 0.45;
        const rawSelling = minP + (maxP - minP) * tierMult;
        const price = roundToAttractiveInr(rawSelling);

        // Discount between 5% and 55%
        const desiredDiscount = 0.08 + rng() * 0.46;
        const originalPrice = roundToAttractiveInr(price / (1 - desiredDiscount));
        const finalOriginalPrice = Math.max(price, originalPrice);
        const discountPercentage = calculateDiscount(finalOriginalPrice, price);

        // Stock distribution: ~92% healthy stock, ~5% low stock (1-5), ~3% out of stock (0)
        const stockRoll = rng();
        const stockQuantity =
          stockRoll < 0.03 ? 0 : stockRoll < 0.08 ? Math.floor(1 + rng() * 5) : Math.floor(12 + rng() * 180);

        const rating = Number((3.7 + rng() * 1.3).toFixed(1));
        const reviewCount = Math.floor(8 + Math.pow(rng(), 2) * 2400);
        const soldCount = Math.floor(20 + Math.pow(rng(), 1.8) * 9500);

        const imageSet = getSubcategoryImageSet(cat.slug, sub.slug, primaryColorObj.name);
        const colorOptions = [
          {
            name: primaryColorObj.name,
            hex: primaryColorObj.hex,
            image: getSubcategoryImageSet(cat.slug, sub.slug, primaryColorObj.name).thumbnail,
          },
          {
            name: altColorObj.name,
            hex: altColorObj.hex,
            image: getSubcategoryImageSet(cat.slug, sub.slug, altColorObj.name).thumbnail,
          },
          {
            name: thirdColorObj.name,
            hex: thirdColorObj.hex,
            image: getSubcategoryImageSet(cat.slug, sub.slug, thirdColorObj.name).thumbnail,
          },
        ];

        const specs = def.specBuilder({
          brand: brandObj.name,
          color: primaryColorObj.name,
          material,
          storage: storage ?? undefined,
          ram: ram ?? undefined,
          size: defaultSize,
          idx: globalProductCounter,
        });

        const shortDescription = `${brandObj.name} ${series} ${noun} crafted with ${material.toLowerCase()} in ${primaryColorObj.name} featuring ${edition}.`;
        const fullDescription = `Experience elevated performance and craftsmanship with the ${brandObj.name} ${series} ${noun}. Precision-engineered using ${material}, finished in ${primaryColorObj.name}, and tuned with ${edition} for demanding everyday reliability. Backed by ${def.warranty} and ${def.returnPolicy} through BUYKART Verified fulfillment.`;

        const tags = [
          cat.name.toLowerCase(),
          sub.name.toLowerCase(),
          brandObj.name.toLowerCase(),
          primaryColorObj.name.toLowerCase(),
          edition.toLowerCase(),
          ...(price <= 999 ? ["under-999"] : []),
          ...(price <= 4999 ? ["under-4999"] : []),
        ];

        const searchKeywords = [
          name,
          brandObj.name,
          cat.name,
          sub.name,
          primaryColorObj.name,
          material,
          storage ?? "",
          ram ?? "",
          edition,
          sku,
        ]
          .join(" ")
          .toLowerCase();

        const seller = SELLER_SEEDS[(globalProductCounter + cIdx) % SELLER_SEEDS.length];
        const deliveryDays = seller.fulfillmentType === "BUYKART Assured" ? (rng() < 0.6 ? 1 : 2) : Math.floor(3 + rng() * 3);

        const isFeatured = i % 19 === 0 ? 1 : 0;
        const isBestseller = soldCount > 3200 || i % 17 === 0 ? 1 : 0;
        const isNewArrival = i % 13 === 0 ? 1 : 0;
        const isFlashDeal = discountPercentage >= 35 && stockQuantity > 0 && i % 11 === 0 ? 1 : 0;
        const isEditorsPick = rating >= 4.7 && i % 23 === 0 ? 1 : 0;

        // Deterministic staggered creation dates over past 120 days
        const daysAgo = Math.floor(rng() * 120);
        const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString();

        productRows.push([
          pId,
          sku,
          baseSlug,
          name,
          brandObj.id,
          brandObj.name,
          cat.id,
          sub.id,
          shortDescription,
          fullDescription,
          price,
          finalOriginalPrice,
          discountPercentage,
          "INR",
          stockQuantity,
          rating,
          reviewCount,
          soldCount,
          imageSet.thumbnail,
          JSON.stringify(imageSet.gallery),
          JSON.stringify(colorOptions),
          JSON.stringify(def.sizes),
          primaryColorObj.name,
          material,
          storage,
          ram,
          JSON.stringify(specs),
          JSON.stringify(tags),
          searchKeywords,
          seller.id,
          deliveryDays,
          def.warranty,
          def.returnPolicy,
          isFeatured,
          isBestseller,
          isNewArrival,
          isFlashDeal,
          isEditorsPick,
          "active",
          createdAt,
          createdAt,
        ]);

        ftsRows.push([
          pId,
          name,
          brandObj.name,
          shortDescription,
          searchKeywords,
          cat.name,
          sub.name,
        ]);

        // Create 2 variants per product (default + alternate color/size/storage) so variant switching works everywhere
        globalVariantCounter++;
        const v1Id = `var_${String(globalVariantCounter).padStart(6, "0")}`;
        variantRows.push([
          v1Id,
          pId,
          `${sku}-V1`,
          `${primaryColorObj.name} • ${specHighlight}`,
          primaryColorObj.name,
          primaryColorObj.hex,
          defaultSize,
          storage,
          ram,
          material,
          price,
          finalOriginalPrice,
          stockQuantity,
          imageSet.thumbnail,
          1,
        ]);

        globalVariantCounter++;
        const v2Id = `var_${String(globalVariantCounter).padStart(6, "0")}`;
        const v2Size = def.sizes.length > 1 ? def.sizes[(i + 1) % def.sizes.length] : defaultSize;
        const v2Storage = def.storages && def.storages.length > 1 ? def.storages[(i + 1) % def.storages.length] : storage;
        const v2Price = v2Storage !== storage ? roundToAttractiveInr(price * 1.12) : price;
        const v2Orig = Math.max(v2Price, roundToAttractiveInr(finalOriginalPrice * (v2Storage !== storage ? 1.12 : 1)));
        const v2Img = getSubcategoryImageSet(cat.slug, sub.slug, altColorObj.name).thumbnail;
        variantRows.push([
          v2Id,
          pId,
          `${sku}-V2`,
          `${altColorObj.name} • ${v2Storage || v2Size}`,
          altColorObj.name,
          altColorObj.hex,
          v2Size,
          v2Storage,
          ram,
          material,
          v2Price,
          v2Orig,
          stockQuantity > 0 ? Math.max(2, Math.floor(stockQuantity * 0.7)) : 0,
          v2Img,
          0,
        ]);

        // Seed 2 realistic reviews on featured/bestseller products (~2,500+ reviews)
        if (isFeatured || isBestseller || i % 7 === 0) {
          for (let r = 0; r < 2; r++) {
            globalReviewCounter++;
            const revId = `rev_${String(globalReviewCounter).padStart(5, "0")}`;
            reviewRows.push([
              revId,
              pId,
              null,
              REVIEW_AUTHORS[(globalReviewCounter + r) % REVIEW_AUTHORS.length],
              r === 0 ? 5 : rating >= 4.2 ? 4 : 5,
              REVIEW_TITLES_POS[(globalReviewCounter + r) % REVIEW_TITLES_POS.length],
              REVIEW_COMMENTS[(globalReviewCounter + r) % REVIEW_COMMENTS.length],
              1,
              Math.floor(rng() * 48),
              "published",
              createdAt,
            ]);
          }
        }
      }
    }
  }

  console.log(`Inserting ${productRows.length} products, ${variantRows.length} variants, ${reviewRows.length} reviews...`);

  await batchInsert(
    `INSERT OR IGNORE INTO products (
      id, sku, slug, name, brand_id, brand, category_id, subcategory_id,
      short_description, full_description, price, original_price, discount_percentage,
      currency, stock_quantity, rating, review_count, sold_count,
      thumbnail, image_gallery, available_colors, available_sizes,
      primary_color, material, storage, ram, specifications, tags, search_keywords,
      seller_id, delivery_days, warranty, return_policy,
      featured, bestseller, new_arrival, flash_deal, editors_pick, status, created_at, updated_at
    ) VALUES (${Array(41).fill("?").join(",")})`,
    productRows,
    200
  );

  await batchInsert(
    `INSERT OR IGNORE INTO variants (
      id, product_id, sku, name, color_name, color_hex, size, storage, ram, material,
      price, original_price, stock_quantity, image, is_default
    ) VALUES (${Array(15).fill("?").join(",")})`,
    variantRows,
    400
  );

  await batchInsert(
    `INSERT INTO products_fts (product_id, name, brand, short_description, search_keywords, category_name, subcategory_name)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ftsRows,
    400
  );

  await batchInsert(
    `INSERT OR IGNORE INTO reviews (id, product_id, user_id, author_name, rating, title, comment, verified_purchase, helpful_count, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    reviewRows,
    400
  );

  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:")) {
    await client.execute("PRAGMA wal_checkpoint(TRUNCATE);");
    await client.execute("PRAGMA journal_mode = DELETE;");
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`Seeded ${productRows.length} products across ${categoryRecords.length} categories and ${totalSubcategories} subcategories in ${elapsed}s.`);
  return { existingCount, created: productRows.length };
}

if (require.main === module) {
  const countArgIdx = process.argv.indexOf("--count");
  const count =
    countArgIdx !== -1 && process.argv[countArgIdx + 1]
      ? parseInt(process.argv[countArgIdx + 1], 10)
      : Number(process.env.CATALOG_TARGET_COUNT || 10500);

  // Also ensure public/images directories exist
  const dirs = [
    path.join(process.cwd(), "public", "images", "banners"),
    path.join(process.cwd(), "public", "images", "categories"),
    path.join(process.cwd(), "public", "images", "brands"),
  ];
  for (const d of dirs) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }

  seedDatabase(Number.isFinite(count) && count >= 1000 ? count : 10500)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}
