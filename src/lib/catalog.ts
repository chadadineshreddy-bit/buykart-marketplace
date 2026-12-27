import { client, ensureDbPragmas } from "@/db";
import { safeJsonParse } from "@/lib/utils";
import type {
  CategoryDTO,
  ProductColorOption,
  ProductDTO,
  ProductVariantDTO,
  SubcategoryDTO,
} from "@/types/ecommerce";

function mapProductRow(row: Record<string, unknown>): ProductDTO {
  return {
    id: String(row.id),
    sku: String(row.sku),
    slug: String(row.slug),
    name: String(row.name),
    brandId: String(row.brand_id),
    brand: String(row.brand),
    categoryId: String(row.category_id),
    categoryName: row.category_name ? String(row.category_name) : undefined,
    categorySlug: row.category_slug ? String(row.category_slug) : undefined,
    subcategoryId: String(row.subcategory_id),
    subcategoryName: row.subcategory_name ? String(row.subcategory_name) : undefined,
    subcategorySlug: row.subcategory_slug ? String(row.subcategory_slug) : undefined,
    shortDescription: String(row.short_description),
    fullDescription: String(row.full_description),
    price: Number(row.price),
    originalPrice: Number(row.original_price),
    discountPercentage: Number(row.discount_percentage),
    currency: String(row.currency || "INR"),
    stockQuantity: Number(row.stock_quantity),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    soldCount: Number(row.sold_count),
    thumbnail: String(row.thumbnail),
    imageGallery: safeJsonParse<string[]>(String(row.image_gallery), []),
    availableColors: safeJsonParse<ProductColorOption[]>(String(row.available_colors), []),
    availableSizes: safeJsonParse<string[]>(String(row.available_sizes), []),
    primaryColor: row.primary_color ? String(row.primary_color) : null,
    material: row.material ? String(row.material) : null,
    storage: row.storage ? String(row.storage) : null,
    ram: row.ram ? String(row.ram) : null,
    specifications: safeJsonParse<Record<string, string>>(String(row.specifications), {}),
    tags: safeJsonParse<string[]>(String(row.tags), []),
    sellerId: String(row.seller_id),
    sellerName: row.seller_name ? String(row.seller_name) : undefined,
    sellerRating: row.seller_rating ? Number(row.seller_rating) : undefined,
    sellerFulfillment: row.seller_fulfillment ? String(row.seller_fulfillment) : undefined,
    deliveryDays: Number(row.delivery_days),
    warranty: String(row.warranty),
    returnPolicy: String(row.return_policy),
    featured: Boolean(row.featured),
    bestseller: Boolean(row.bestseller),
    newArrival: Boolean(row.new_arrival),
    flashDeal: Boolean(row.flash_deal),
    editorsPick: Boolean(row.editors_pick),
    status: String(row.status),
    createdAt: String(row.created_at),
  };
}

export async function getAllCategoriesWithCounts(): Promise<CategoryDTO[]> {
  await ensureDbPragmas();
  const catRes = await client.execute(`
    SELECT c.*,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') as product_count
    FROM categories c
    ORDER BY c.display_order ASC
  `);

  const subRes = await client.execute(`
    SELECT s.*,
      (SELECT COUNT(*) FROM products p WHERE p.subcategory_id = s.id AND p.status = 'active') as product_count
    FROM subcategories s
    ORDER BY s.display_order ASC
  `);

  const subsByCat = new Map<string, SubcategoryDTO[]>();
  for (const r of subRes.rows) {
    const catId = String(r.category_id);
    const list = subsByCat.get(catId) ?? [];
    list.push({
      id: String(r.id),
      categoryId: catId,
      slug: String(r.slug),
      name: String(r.name),
      description: String(r.description),
      image: String(r.image),
      specTemplate: safeJsonParse<string[]>(String(r.spec_template), []),
      displayOrder: Number(r.display_order),
      productCount: Number(r.product_count ?? 0),
    });
    subsByCat.set(catId, list);
  }

  return catRes.rows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: String(r.description),
    image: String(r.image),
    bannerImage: String(r.banner_image),
    accentColor: String(r.accent_color),
    iconName: String(r.icon_name),
    displayOrder: Number(r.display_order),
    featured: Boolean(r.featured),
    productCount: Number(r.product_count ?? 0),
    subcategories: subsByCat.get(String(r.id)) ?? [],
  }));
}

export interface ProductQueryParams {
  categorySlug?: string;
  subcategorySlug?: string;
  brand?: string | string[];
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minDiscount?: number;
  inStockOnly?: boolean;
  color?: string | string[];
  size?: string | string[];
  material?: string | string[];
  storage?: string | string[];
  ram?: string | string[];
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  flashDeal?: boolean;
  editorsPick?: boolean;
  sort?: "popularity" | "price_asc" | "price_desc" | "rating" | "newest" | "discount" | "bestselling";
  page?: number;
  limit?: number;
  includeFacets?: boolean;
}

export interface FacetCounts {
  brands: { value: string; count: number }[];
  colors: { value: string; count: number }[];
  materials: { value: string; count: number }[];
  storages: { value: string; count: number }[];
  rams: { value: string; count: number }[];
  priceRange: { min: number; max: number };
}

export async function queryProducts(params: ProductQueryParams): Promise<{
  items: ProductDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets: FacetCounts;
}> {
  await ensureDbPragmas();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(60, Math.max(1, params.limit ?? 24));
  const offset = (page - 1) * limit;

  const whereClauses: string[] = [`p.status = 'active'`];
  const args: (string | number)[] = [];

  if (params.categorySlug) {
    whereClauses.push(`c.slug = ?`);
    args.push(params.categorySlug);
  }
  if (params.subcategorySlug) {
    whereClauses.push(`sc.slug = ?`);
    args.push(params.subcategorySlug);
  }
  if (params.brand) {
    const brands = Array.isArray(params.brand) ? params.brand : [params.brand];
    if (brands.length > 0) {
      whereClauses.push(`p.brand IN (${brands.map(() => "?").join(",")})`);
      args.push(...brands);
    }
  }
  if (params.minPrice !== undefined && Number.isFinite(params.minPrice)) {
    whereClauses.push(`p.price >= ?`);
    args.push(params.minPrice);
  }
  if (params.maxPrice !== undefined && Number.isFinite(params.maxPrice)) {
    whereClauses.push(`p.price <= ?`);
    args.push(params.maxPrice);
  }
  if (params.minRating !== undefined && Number.isFinite(params.minRating)) {
    whereClauses.push(`p.rating >= ?`);
    args.push(params.minRating);
  }
  if (params.minDiscount !== undefined && Number.isFinite(params.minDiscount)) {
    whereClauses.push(`p.discount_percentage >= ?`);
    args.push(params.minDiscount);
  }
  if (params.inStockOnly) {
    whereClauses.push(`p.stock_quantity > 0`);
  }
  if (params.color) {
    const colors = Array.isArray(params.color) ? params.color : [params.color];
    if (colors.length > 0) {
      whereClauses.push(`p.primary_color IN (${colors.map(() => "?").join(",")})`);
      args.push(...colors);
    }
  }
  if (params.material) {
    const mats = Array.isArray(params.material) ? params.material : [params.material];
    if (mats.length > 0) {
      whereClauses.push(`p.material IN (${mats.map(() => "?").join(",")})`);
      args.push(...mats);
    }
  }
  if (params.storage) {
    const stgs = Array.isArray(params.storage) ? params.storage : [params.storage];
    if (stgs.length > 0) {
      whereClauses.push(`p.storage IN (${stgs.map(() => "?").join(",")})`);
      args.push(...stgs);
    }
  }
  if (params.ram) {
    const rams = Array.isArray(params.ram) ? params.ram : [params.ram];
    if (rams.length > 0) {
      whereClauses.push(`p.ram IN (${rams.map(() => "?").join(",")})`);
      args.push(...rams);
    }
  }
  if (params.size) {
    const sizes = Array.isArray(params.size) ? params.size : [params.size];
    if (sizes.length > 0) {
      const sizeLikes = sizes.map(() => `p.available_sizes LIKE ?`).join(" OR ");
      whereClauses.push(`(${sizeLikes})`);
      for (const sz of sizes) {
        args.push(`%"${sz}"%`);
      }
    }
  }
  if (params.featured) whereClauses.push(`p.featured = 1`);
  if (params.bestseller) whereClauses.push(`p.bestseller = 1`);
  if (params.newArrival) whereClauses.push(`p.new_arrival = 1`);
  if (params.flashDeal) whereClauses.push(`p.flash_deal = 1`);
  if (params.editorsPick) whereClauses.push(`p.editors_pick = 1`);

  if (params.q && params.q.trim().length > 0) {
    const tokens = params.q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 1)
      .slice(0, 6);
    for (const token of tokens) {
      whereClauses.push(`p.search_keywords LIKE ?`);
      args.push(`%${token}%`);
    }
  }

  const whereSql = whereClauses.join(" AND ");

  let orderSql = "p.sold_count DESC, p.rating DESC";
  switch (params.sort) {
    case "price_asc":
      orderSql = "p.price ASC, p.rating DESC";
      break;
    case "price_desc":
      orderSql = "p.price DESC, p.rating DESC";
      break;
    case "rating":
      orderSql = "p.rating DESC, p.review_count DESC";
      break;
    case "newest":
      orderSql = "p.created_at DESC, p.id DESC";
      break;
    case "discount":
      orderSql = "p.discount_percentage DESC, p.sold_count DESC";
      break;
    case "bestselling":
      orderSql = "p.bestseller DESC, p.sold_count DESC";
      break;
    default:
      orderSql = "p.sold_count DESC, p.rating DESC";
  }

  const includeFacets = params.includeFacets !== false;

  const baseFrom = `
    FROM products p
    JOIN categories c ON p.category_id = c.id
    JOIN subcategories sc ON p.subcategory_id = sc.id
    LEFT JOIN sellers s ON p.seller_id = s.id
  `;

  const itemsPromise = client.execute({
    sql: `
      SELECT p.*, c.name as category_name, c.slug as category_slug,
             sc.name as subcategory_name, sc.slug as subcategory_slug,
             s.name as seller_name, s.rating as seller_rating, s.fulfillment_type as seller_fulfillment
      ${baseFrom}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ? OFFSET ?
    `,
    args: [...args, limit, offset],
  });

  if (!includeFacets) {
    const itemsRes = await itemsPromise;
    return {
      items: itemsRes.rows.map((r) => mapProductRow(r as unknown as Record<string, unknown>)),
      total: itemsRes.rows.length,
      page,
      limit,
      totalPages: 1,
      facets: {
        brands: [],
        colors: [],
        materials: [],
        storages: [],
        rams: [],
        priceRange: { min: 0, max: 100000 },
      },
    };
  }

  const countRes = await client.execute({
    sql: `SELECT COUNT(*) as total ${baseFrom} WHERE ${whereSql}`,
    args,
  });
  const total = Number(countRes.rows[0]?.total ?? 0);
  const itemsRes = await itemsPromise;

  // Compute facets scoped to current category/subcategory/search (without over-narrowing brand/color facets)
  const facetClauses: string[] = [`p.status = 'active'`];
  const facetArgs: (string | number)[] = [];
  if (params.categorySlug) {
    facetClauses.push(`c.slug = ?`);
    facetArgs.push(params.categorySlug);
  }
  if (params.subcategorySlug) {
    facetClauses.push(`sc.slug = ?`);
    facetArgs.push(params.subcategorySlug);
  }
  if (params.q && params.q.trim().length > 0) {
    for (const token of params.q.trim().toLowerCase().split(/\s+/).slice(0, 4)) {
      facetClauses.push(`p.search_keywords LIKE ?`);
      facetArgs.push(`%${token}%`);
    }
  }
  const facetWhere = facetClauses.join(" AND ");

  const [brandFacetRes, colorFacetRes, matFacetRes, storageFacetRes, ramFacetRes, priceFacetRes] =
    await Promise.all([
      client.execute({
        sql: `SELECT p.brand as value, COUNT(*) as count ${baseFrom} WHERE ${facetWhere} GROUP BY p.brand ORDER BY count DESC LIMIT 16`,
        args: facetArgs,
      }),
      client.execute({
        sql: `SELECT p.primary_color as value, COUNT(*) as count ${baseFrom} WHERE ${facetWhere} AND p.primary_color IS NOT NULL GROUP BY p.primary_color ORDER BY count DESC LIMIT 12`,
        args: facetArgs,
      }),
      client.execute({
        sql: `SELECT p.material as value, COUNT(*) as count ${baseFrom} WHERE ${facetWhere} AND p.material IS NOT NULL GROUP BY p.material ORDER BY count DESC LIMIT 12`,
        args: facetArgs,
      }),
      client.execute({
        sql: `SELECT p.storage as value, COUNT(*) as count ${baseFrom} WHERE ${facetWhere} AND p.storage IS NOT NULL GROUP BY p.storage ORDER BY count DESC LIMIT 8`,
        args: facetArgs,
      }),
      client.execute({
        sql: `SELECT p.ram as value, COUNT(*) as count ${baseFrom} WHERE ${facetWhere} AND p.ram IS NOT NULL GROUP BY p.ram ORDER BY count DESC LIMIT 8`,
        args: facetArgs,
      }),
      client.execute({
        sql: `SELECT COALESCE(MIN(p.price), 0) as min_p, COALESCE(MAX(p.price), 100000) as max_p ${baseFrom} WHERE ${facetWhere}`,
        args: facetArgs,
      }),
    ]);

  return {
    items: itemsRes.rows.map((r) => mapProductRow(r as unknown as Record<string, unknown>)),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    facets: {
      brands: brandFacetRes.rows.map((r) => ({ value: String(r.value), count: Number(r.count) })),
      colors: colorFacetRes.rows.map((r) => ({ value: String(r.value), count: Number(r.count) })),
      materials: matFacetRes.rows.map((r) => ({ value: String(r.value), count: Number(r.count) })),
      storages: storageFacetRes.rows.map((r) => ({ value: String(r.value), count: Number(r.count) })),
      rams: ramFacetRes.rows.map((r) => ({ value: String(r.value), count: Number(r.count) })),
      priceRange: {
        min: Number(priceFacetRes.rows[0]?.min_p ?? 0),
        max: Number(priceFacetRes.rows[0]?.max_p ?? 100000),
      },
    },
  };
}

export async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
  await ensureDbPragmas();
  const res = await client.execute({
    sql: `
      SELECT p.*, c.name as category_name, c.slug as category_slug,
             sc.name as subcategory_name, sc.slug as subcategory_slug,
             s.name as seller_name, s.rating as seller_rating, s.fulfillment_type as seller_fulfillment
      FROM products p
      JOIN categories c ON p.category_id = c.id
      JOIN subcategories sc ON p.subcategory_id = sc.id
      LEFT JOIN sellers s ON p.seller_id = s.id
      WHERE p.slug = ? OR p.id = ?
      LIMIT 1
    `,
    args: [slug, slug],
  });

  if (res.rows.length === 0) return null;
  const product = mapProductRow(res.rows[0] as unknown as Record<string, unknown>);

  const varRes = await client.execute({
    sql: `SELECT * FROM variants WHERE product_id = ? ORDER BY is_default DESC, price ASC`,
    args: [product.id],
  });

  product.variants = varRes.rows.map(
    (v): ProductVariantDTO => ({
      id: String(v.id),
      productId: String(v.product_id),
      sku: String(v.sku),
      name: String(v.name),
      colorName: v.color_name ? String(v.color_name) : null,
      colorHex: v.color_hex ? String(v.color_hex) : null,
      size: v.size ? String(v.size) : null,
      storage: v.storage ? String(v.storage) : null,
      ram: v.ram ? String(v.ram) : null,
      material: v.material ? String(v.material) : null,
      price: Number(v.price),
      originalPrice: Number(v.original_price),
      stockQuantity: Number(v.stock_quantity),
      image: String(v.image),
      isDefault: Boolean(v.is_default),
    })
  );

  return product;
}

export async function getHomepageCollections() {
  await ensureDbPragmas();

  // Select non-overlapping slices across collections to keep homepage rich and diverse
  const [
    trending,
    bestsellers,
    newArrivals,
    flashDeals,
    topRated,
    editorsPicks,
    under999,
    under4999,
    premiumCollection,
    seasonalSale,
    featuredBrandsRes,
  ] = await Promise.all([
    queryProducts({ sort: "popularity", limit: 12, page: 1, includeFacets: false }),
    queryProducts({ bestseller: true, sort: "bestselling", limit: 12, page: 2, includeFacets: false }),
    queryProducts({ newArrival: true, sort: "newest", limit: 12, page: 1, includeFacets: false }),
    queryProducts({ flashDeal: true, sort: "discount", limit: 10, page: 1, includeFacets: false }),
    queryProducts({ minRating: 4.7, sort: "rating", limit: 12, page: 3, includeFacets: false }),
    queryProducts({ editorsPick: true, sort: "rating", limit: 8, page: 1, includeFacets: false }),
    queryProducts({ maxPrice: 999, sort: "popularity", limit: 10, page: 1, includeFacets: false }),
    queryProducts({ minPrice: 1000, maxPrice: 4999, sort: "popularity", limit: 10, page: 2, includeFacets: false }),
    queryProducts({ minPrice: 25000, sort: "rating", limit: 10, page: 1, includeFacets: false }),
    queryProducts({ minDiscount: 35, sort: "discount", limit: 12, page: 2, includeFacets: false }),
    client.execute(`SELECT * FROM brands WHERE featured = 1 ORDER BY name ASC LIMIT 12`),
  ]);

  return {
    trending: trending.items,
    bestsellers: bestsellers.items,
    newArrivals: newArrivals.items,
    flashDeals: flashDeals.items,
    topRated: topRated.items,
    editorsPicks: editorsPicks.items,
    under999: under999.items,
    under4999: under4999.items,
    premiumCollection: premiumCollection.items,
    seasonalSale: seasonalSale.items,
    featuredBrands: featuredBrandsRes.rows.map((b) => ({
      id: String(b.id),
      slug: String(b.slug),
      name: String(b.name),
      description: String(b.description),
      tier: String(b.tier),
      country: String(b.country),
    })),
  };
}
