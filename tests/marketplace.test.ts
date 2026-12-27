import assert from "node:assert/strict";
import test from "node:test";
import { client } from "../src/db";
import { getAllCategoriesWithCounts, getProductBySlug, queryProducts } from "../src/lib/catalog";
import { calculateDiscount, formatINR, levenshtein } from "../src/lib/utils";

test("Database contains 10,000+ unique seeded products across 20 categories", async () => {
  const res = await client.execute(`
    SELECT
      (SELECT COUNT(*) FROM products) as total_products,
      (SELECT COUNT(DISTINCT sku) FROM products) as unique_skus,
      (SELECT COUNT(DISTINCT slug) FROM products) as unique_slugs,
      (SELECT COUNT(*) FROM categories) as total_categories,
      (SELECT COUNT(*) FROM subcategories) as total_subcategories
  `);
  const row = res.rows[0];
  assert.ok(Number(row.total_products) >= 10000, `Expected >= 10000 products, got ${row.total_products}`);
  assert.equal(Number(row.total_products), Number(row.unique_skus));
  assert.equal(Number(row.total_products), Number(row.unique_slugs));
  assert.ok(Number(row.total_categories) >= 20);
  assert.ok(Number(row.total_subcategories) >= 95);
});

test("Category product counts match actual products table counts", async () => {
  const categories = await getAllCategoriesWithCounts();
  const sum = categories.reduce((acc, c) => acc + (c.productCount ?? 0), 0);
  const res = await client.execute(`SELECT COUNT(*) as c FROM products WHERE status = 'active'`);
  assert.equal(sum, Number(res.rows[0].c));
});

test("Discount percentage calculation matches originalPrice and selling price", async () => {
  const res = await client.execute(`SELECT price, original_price, discount_percentage FROM products LIMIT 200`);
  for (const r of res.rows) {
    const expected = calculateDiscount(Number(r.original_price), Number(r.price));
    assert.equal(Number(r.discount_percentage), expected);
  }
});

test("Search & filtering returns relevant laptops and black wireless headphones", async () => {
  const laptopRes = await queryProducts({ q: "laptop", limit: 10 });
  assert.ok(laptopRes.total > 0, "Expected laptop results");
  assert.ok(
    laptopRes.items.some((p) => p.name.toLowerCase().includes("laptop") || p.categorySlug === "electronics" || p.categorySlug === "gaming")
  );

  const hpRes = await queryProducts({ categorySlug: "audio", subcategorySlug: "headphones", color: "Obsidian Black", limit: 10 });
  assert.ok(hpRes.total > 0, "Expected Obsidian Black headphones");
  assert.ok(hpRes.items.every((p) => p.primaryColor === "Obsidian Black"));
});

test("Sorting and pagination work accurately", async () => {
  const p1 = await queryProducts({ sort: "price_asc", limit: 12, page: 1 });
  for (let i = 1; i < p1.items.length; i++) {
    assert.ok(p1.items[i].price >= p1.items[i - 1].price);
  }
  const p2 = await queryProducts({ sort: "price_asc", limit: 12, page: 2 });
  assert.notEqual(p1.items[0].id, p2.items[0].id);
});

test("Product detail loader fetches variants and seller info", async () => {
  const list = await queryProducts({ limit: 1 });
  const slug = list.items[0].slug;
  const detail = await getProductBySlug(slug);
  assert.ok(detail);
  assert.ok(detail.variants && detail.variants.length >= 2);
  assert.ok(detail.sellerName);
});

test("INR formatting & Levenshtein utility", () => {
  assert.equal(formatINR(124999), "₹1,24,999");
  assert.ok(levenshtein("smartphne", "smartphone") <= 2);
});
