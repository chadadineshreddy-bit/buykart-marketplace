import { NextResponse } from "next/server";
import { client, ensureDbPragmas } from "@/db";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) return guard.error;

  await ensureDbPragmas();

  const [
    prodStats,
    orderStats,
    custStats,
    catPerf,
    bestSelling,
    recentOrders,
    lowStockItems,
    outOfStockItems,
  ] = await Promise.all([
    client.execute(`
      SELECT COUNT(*) as total_products,
             SUM(CASE WHEN stock_quantity > 0 AND stock_quantity <= 5 THEN 1 ELSE 0 END) as low_stock,
             SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) as out_of_stock,
             SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_products
      FROM products
    `),
    client.execute(`
      SELECT COUNT(*) as total_orders,
             COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) as total_revenue,
             COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total_amount ELSE NULL END), 0) as avg_order_value
      FROM orders
    `),
    client.execute(`SELECT COUNT(*) as total_customers FROM users WHERE role = 'customer'`),
    client.execute(`
      SELECT c.name, c.slug, COUNT(p.id) as product_count, SUM(p.sold_count) as units_sold,
             SUM(p.price * p.sold_count) as est_gmv
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY units_sold DESC
      LIMIT 10
    `),
    client.execute(`
      SELECT id, sku, name, brand, price, stock_quantity, sold_count, thumbnail
      FROM products
      ORDER BY sold_count DESC
      LIMIT 8
    `),
    client.execute(`
      SELECT id, order_number, guest_email, total_amount, status, payment_method, created_at
      FROM orders
      ORDER BY created_at DESC
      LIMIT 10
    `),
    client.execute(`
      SELECT id, sku, name, brand, price, stock_quantity, thumbnail
      FROM products
      WHERE stock_quantity > 0 AND stock_quantity <= 5
      ORDER BY stock_quantity ASC
      LIMIT 12
    `),
    client.execute(`
      SELECT id, sku, name, brand, price, stock_quantity, thumbnail
      FROM products
      WHERE stock_quantity = 0
      ORDER BY sold_count DESC
      LIMIT 12
    `),
  ]);

  return NextResponse.json({
    metrics: {
      totalProducts: Number(prodStats.rows[0]?.total_products ?? 0),
      activeProducts: Number(prodStats.rows[0]?.active_products ?? 0),
      lowStockCount: Number(prodStats.rows[0]?.low_stock ?? 0),
      outOfStockCount: Number(prodStats.rows[0]?.out_of_stock ?? 0),
      totalOrders: Number(orderStats.rows[0]?.total_orders ?? 0),
      totalRevenue: Number(orderStats.rows[0]?.total_revenue ?? 0),
      avgOrderValue: Math.round(Number(orderStats.rows[0]?.avg_order_value ?? 0)),
      customerCount: Number(custStats.rows[0]?.total_customers ?? 0),
    },
    categoryPerformance: catPerf.rows.map((r) => ({
      name: String(r.name),
      slug: String(r.slug),
      productCount: Number(r.product_count ?? 0),
      unitsSold: Number(r.units_sold ?? 0),
      estGmv: Number(r.est_gmv ?? 0),
    })),
    bestSelling: bestSelling.rows.map((r) => ({
      id: String(r.id),
      sku: String(r.sku),
      name: String(r.name),
      brand: String(r.brand),
      price: Number(r.price),
      stockQuantity: Number(r.stock_quantity),
      soldCount: Number(r.sold_count),
      thumbnail: String(r.thumbnail),
    })),
    recentOrders: recentOrders.rows.map((r) => ({
      id: String(r.id),
      orderNumber: String(r.order_number),
      email: String(r.guest_email),
      totalAmount: Number(r.total_amount),
      status: String(r.status),
      paymentMethod: String(r.payment_method),
      createdAt: String(r.created_at),
    })),
    lowStockItems: lowStockItems.rows,
    outOfStockItems: outOfStockItems.rows,
  });
}
