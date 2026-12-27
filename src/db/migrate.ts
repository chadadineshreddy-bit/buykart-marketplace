import { client, ensureDbPragmas } from "./index";

const DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    banner_image TEXT NOT NULL,
    accent_color TEXT NOT NULL DEFAULT '#3B82F6',
    icon_name TEXT NOT NULL DEFAULT 'Layers',
    display_order INTEGER NOT NULL DEFAULT 0,
    featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_idx ON categories(slug);`,
  `CREATE INDEX IF NOT EXISTS categories_order_idx ON categories(display_order);`,

  `CREATE TABLE IF NOT EXISTS subcategories (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    spec_template TEXT NOT NULL DEFAULT '[]',
    display_order INTEGER NOT NULL DEFAULT 0
  );`,
  `CREATE INDEX IF NOT EXISTS subcategories_category_idx ON subcategories(category_id);`,
  `CREATE UNIQUE INDEX IF NOT EXISTS subcategories_slug_idx ON subcategories(slug);`,

  `CREATE TABLE IF NOT EXISTS brands (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    logo TEXT NOT NULL,
    description TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'premium',
    featured INTEGER NOT NULL DEFAULT 0,
    country TEXT NOT NULL DEFAULT 'Global'
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS brands_slug_idx ON brands(slug);`,
  `CREATE INDEX IF NOT EXISTS brands_name_idx ON brands(name);`,

  `CREATE TABLE IF NOT EXISTS sellers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    rating REAL NOT NULL DEFAULT 4.7,
    review_count INTEGER NOT NULL DEFAULT 120,
    verified INTEGER NOT NULL DEFAULT 1,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    fulfillment_type TEXT NOT NULL DEFAULT 'BUYKART Assured',
    joined_year INTEGER NOT NULL DEFAULT 2023
  );`,

  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    brand_id TEXT NOT NULL REFERENCES brands(id),
    brand TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    subcategory_id TEXT NOT NULL REFERENCES subcategories(id),
    short_description TEXT NOT NULL,
    full_description TEXT NOT NULL,
    price INTEGER NOT NULL,
    original_price INTEGER NOT NULL,
    discount_percentage INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 4.5,
    review_count INTEGER NOT NULL DEFAULT 0,
    sold_count INTEGER NOT NULL DEFAULT 0,
    thumbnail TEXT NOT NULL,
    image_gallery TEXT NOT NULL DEFAULT '[]',
    available_colors TEXT NOT NULL DEFAULT '[]',
    available_sizes TEXT NOT NULL DEFAULT '[]',
    primary_color TEXT,
    material TEXT,
    storage TEXT,
    ram TEXT,
    specifications TEXT NOT NULL DEFAULT '{}',
    tags TEXT NOT NULL DEFAULT '[]',
    search_keywords TEXT NOT NULL,
    seller_id TEXT NOT NULL REFERENCES sellers(id),
    delivery_days INTEGER NOT NULL DEFAULT 2,
    warranty TEXT NOT NULL DEFAULT '1 Year Brand Warranty',
    return_policy TEXT NOT NULL DEFAULT '10-Day Easy Replacement',
    featured INTEGER NOT NULL DEFAULT 0,
    bestseller INTEGER NOT NULL DEFAULT 0,
    new_arrival INTEGER NOT NULL DEFAULT 0,
    flash_deal INTEGER NOT NULL DEFAULT 0,
    editors_pick INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS products_cat_price_idx ON products(category_id, status, price);`,
  `CREATE INDEX IF NOT EXISTS products_subcat_idx ON products(subcategory_id, status);`,
  `CREATE INDEX IF NOT EXISTS products_brand_idx ON products(brand, status);`,
  `CREATE INDEX IF NOT EXISTS products_price_idx ON products(price);`,
  `CREATE INDEX IF NOT EXISTS products_rating_idx ON products(rating);`,
  `CREATE INDEX IF NOT EXISTS products_discount_idx ON products(discount_percentage);`,
  `CREATE INDEX IF NOT EXISTS products_sold_idx ON products(sold_count);`,
  `CREATE INDEX IF NOT EXISTS products_featured_idx ON products(featured, status);`,
  `CREATE INDEX IF NOT EXISTS products_bestseller_idx ON products(bestseller, status);`,
  `CREATE INDEX IF NOT EXISTS products_new_arrival_idx ON products(new_arrival, status);`,
  `CREATE INDEX IF NOT EXISTS products_flash_deal_idx ON products(flash_deal, status);`,
  `CREATE INDEX IF NOT EXISTS products_stock_idx ON products(stock_quantity);`,
  `CREATE INDEX IF NOT EXISTS products_name_idx ON products(name);`,
  `CREATE INDEX IF NOT EXISTS products_color_idx ON products(primary_color);`,
  `CREATE INDEX IF NOT EXISTS products_storage_idx ON products(storage);`,
  `CREATE INDEX IF NOT EXISTS products_ram_idx ON products(ram);`,
  `CREATE INDEX IF NOT EXISTS products_material_idx ON products(material);`,

  `CREATE TABLE IF NOT EXISTS variants (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    color_name TEXT,
    color_hex TEXT,
    size TEXT,
    storage TEXT,
    ram TEXT,
    material TEXT,
    price INTEGER NOT NULL,
    original_price INTEGER NOT NULL,
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    image TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0
  );`,
  `CREATE INDEX IF NOT EXISTS variants_product_idx ON variants(product_id);`,

  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    avatar TEXT,
    notify_orders INTEGER NOT NULL DEFAULT 1,
    notify_promos INTEGER NOT NULL DEFAULT 1,
    notify_restock INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email);`,

  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_idx ON sessions(token_hash);`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);`,

  `CREATE TABLE IF NOT EXISTS addresses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    line1 TEXT NOT NULL,
    line2 TEXT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'India',
    label TEXT NOT NULL DEFAULT 'Home',
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS addresses_user_idx ON addresses(user_id);`,

  `CREATE TABLE IF NOT EXISTS carts (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    guest_token TEXT,
    coupon_code TEXT,
    updated_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS carts_user_idx ON carts(user_id);`,
  `CREATE INDEX IF NOT EXISTS carts_guest_idx ON carts(guest_token);`,

  `CREATE TABLE IF NOT EXISTS cart_items (
    id TEXT PRIMARY KEY,
    cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id TEXT REFERENCES variants(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    saved_for_later INTEGER NOT NULL DEFAULT 0,
    added_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS cart_items_cart_idx ON cart_items(cart_id);`,
  `CREATE INDEX IF NOT EXISTS cart_items_product_idx ON cart_items(product_id);`,

  `CREATE TABLE IF NOT EXISTS wishlists (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    guest_token TEXT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS wishlists_user_idx ON wishlists(user_id);`,
  `CREATE INDEX IF NOT EXISTS wishlists_guest_idx ON wishlists(guest_token);`,

  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL UNIQUE,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    guest_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    delivery_method TEXT NOT NULL DEFAULT 'standard',
    payment_method TEXT NOT NULL DEFAULT 'upi_sandbox',
    payment_status TEXT NOT NULL DEFAULT 'sandbox_authorized',
    payment_reference TEXT,
    status TEXT NOT NULL DEFAULT 'placed',
    subtotal INTEGER NOT NULL,
    discount_amount INTEGER NOT NULL DEFAULT 0,
    coupon_code TEXT,
    shipping_fee INTEGER NOT NULL DEFAULT 0,
    tax_amount INTEGER NOT NULL DEFAULT 0,
    total_amount INTEGER NOT NULL,
    status_history TEXT NOT NULL DEFAULT '[]',
    cancellation_reason TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_number_idx ON orders(order_number);`,
  `CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id);`,
  `CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);`,
  `CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at);`,

  `CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    variant_id TEXT,
    product_name TEXT NOT NULL,
    product_image TEXT NOT NULL,
    sku TEXT NOT NULL,
    variant_label TEXT,
    unit_price INTEGER NOT NULL,
    original_unit_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    line_total INTEGER NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);`,

  `CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    author_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    title TEXT NOT NULL,
    comment TEXT NOT NULL,
    verified_purchase INTEGER NOT NULL DEFAULT 1,
    helpful_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published',
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS reviews_product_idx ON reviews(product_id, status);`,

  `CREATE TABLE IF NOT EXISTS coupons (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    discount_type TEXT NOT NULL DEFAULT 'percentage',
    discount_value INTEGER NOT NULL,
    min_order_amount INTEGER NOT NULL DEFAULT 0,
    max_discount_amount INTEGER,
    usage_limit INTEGER NOT NULL DEFAULT 10000,
    used_count INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS coupons_code_idx ON coupons(code);`,

  `CREATE TABLE IF NOT EXISTS inventory_logs (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    variant_id TEXT,
    change_amount INTEGER NOT NULL,
    previous_stock INTEGER NOT NULL,
    new_stock INTEGER NOT NULL,
    reason TEXT NOT NULL,
    actor_id TEXT,
    created_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS inventory_logs_product_idx ON inventory_logs(product_id);`,

  `CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    badge TEXT,
    cta_label TEXT NOT NULL DEFAULT 'Shop Now',
    secondary_cta_label TEXT,
    link_url TEXT NOT NULL DEFAULT '/shop',
    image_url TEXT,
    accent_color TEXT NOT NULL DEFAULT '#3B82F6',
    discount_text TEXT,
    free_shipping_threshold INTEGER DEFAULT 999,
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    metadata TEXT NOT NULL DEFAULT '{}'
  );`,
  `CREATE INDEX IF NOT EXISTS campaigns_type_idx ON campaigns(type, active, display_order);`,

  `CREATE TABLE IF NOT EXISTS recently_viewed (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    guest_token TEXT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    viewed_at TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS recently_viewed_user_idx ON recently_viewed(user_id);`,
  `CREATE INDEX IF NOT EXISTS recently_viewed_guest_idx ON recently_viewed(guest_token);`,

  `CREATE TABLE IF NOT EXISTS image_assets (
    id TEXT PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    category_slug TEXT NOT NULL,
    subcategory_slug TEXT,
    label TEXT NOT NULL,
    url TEXT NOT NULL,
    alt_text TEXT NOT NULL,
    color_tag TEXT,
    aspect_ratio TEXT NOT NULL DEFAULT '1:1',
    source_type TEXT NOT NULL DEFAULT 'local_studio',
    updated_at TEXT NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS image_assets_key_idx ON image_assets(key);`,
  `CREATE INDEX IF NOT EXISTS image_assets_cat_idx ON image_assets(category_slug);`,

  // FTS5 virtual table for instant intelligent search across 10,000+ products
  `CREATE VIRTUAL TABLE IF NOT EXISTS products_fts USING fts5(
    product_id UNINDEXED,
    name,
    brand,
    short_description,
    search_keywords,
    category_name,
    subcategory_name,
    tokenize = 'porter unicode61'
  );`
];

export async function runMigrations() {
  await ensureDbPragmas();
  for (const stmt of DDL_STATEMENTS) {
    await client.execute(stmt);
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log("Database schema & indexes created successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Migration error:", err);
      process.exit(1);
    });
}
