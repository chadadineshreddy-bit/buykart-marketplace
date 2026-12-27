import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    image: text("image").notNull(),
    bannerImage: text("banner_image").notNull(),
    accentColor: text("accent_color").notNull().default("#3B82F6"),
    iconName: text("icon_name").notNull().default("Layers"),
    displayOrder: integer("display_order").notNull().default(0),
    featured: integer("featured").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    slugIdx: uniqueIndex("categories_slug_idx").on(table.slug),
    orderIdx: index("categories_order_idx").on(table.displayOrder),
  })
);

export const subcategories = sqliteTable(
  "subcategories",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    image: text("image").notNull(),
    specTemplate: text("spec_template").notNull().default("[]"),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (table) => ({
    catIdx: index("subcategories_category_idx").on(table.categoryId),
    slugIdx: uniqueIndex("subcategories_slug_idx").on(table.slug),
  })
);

export const brands = sqliteTable(
  "brands",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    logo: text("logo").notNull(),
    description: text("description").notNull(),
    tier: text("tier").notNull().default("premium"), // flagship | premium | value
    featured: integer("featured").notNull().default(0),
    country: text("country").notNull().default("Global"),
  },
  (table) => ({
    slugIdx: uniqueIndex("brands_slug_idx").on(table.slug),
    nameIdx: index("brands_name_idx").on(table.name),
  })
);

export const sellers = sqliteTable("sellers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  rating: real("rating").notNull().default(4.7),
  reviewCount: integer("review_count").notNull().default(120),
  verified: integer("verified").notNull().default(1),
  city: text("city").notNull(),
  state: text("state").notNull(),
  fulfillmentType: text("fulfillment_type").notNull().default("BUYKART Assured"),
  joinedYear: integer("joined_year").notNull().default(2023),
});

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    sku: text("sku").notNull().unique(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id),
    brand: text("brand").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    subcategoryId: text("subcategory_id")
      .notNull()
      .references(() => subcategories.id),
    shortDescription: text("short_description").notNull(),
    fullDescription: text("full_description").notNull(),
    price: integer("price").notNull(),
    originalPrice: integer("original_price").notNull(),
    discountPercentage: integer("discount_percentage").notNull(),
    currency: text("currency").notNull().default("INR"),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    rating: real("rating").notNull().default(4.5),
    reviewCount: integer("review_count").notNull().default(0),
    soldCount: integer("sold_count").notNull().default(0),
    thumbnail: text("thumbnail").notNull(),
    imageGallery: text("image_gallery").notNull().default("[]"),
    availableColors: text("available_colors").notNull().default("[]"),
    availableSizes: text("available_sizes").notNull().default("[]"),
    primaryColor: text("primary_color"),
    material: text("material"),
    storage: text("storage"),
    ram: text("ram"),
    specifications: text("specifications").notNull().default("{}"),
    tags: text("tags").notNull().default("[]"),
    searchKeywords: text("search_keywords").notNull(),
    sellerId: text("seller_id")
      .notNull()
      .references(() => sellers.id),
    deliveryDays: integer("delivery_days").notNull().default(2),
    warranty: text("warranty").notNull().default("1 Year Brand Warranty"),
    returnPolicy: text("return_policy").notNull().default("10-Day Easy Replacement"),
    featured: integer("featured").notNull().default(0),
    bestseller: integer("bestseller").notNull().default(0),
    newArrival: integer("new_arrival").notNull().default(0),
    flashDeal: integer("flash_deal").notNull().default(0),
    editorsPick: integer("editors_pick").notNull().default(0),
    status: text("status").notNull().default("active"), // active | draft | archived
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    catPriceIdx: index("products_cat_price_idx").on(table.categoryId, table.status, table.price),
    subcatIdx: index("products_subcat_idx").on(table.subcategoryId, table.status),
    brandIdx: index("products_brand_idx").on(table.brand, table.status),
    priceIdx: index("products_price_idx").on(table.price),
    ratingIdx: index("products_rating_idx").on(table.rating),
    discountIdx: index("products_discount_idx").on(table.discountPercentage),
    soldIdx: index("products_sold_idx").on(table.soldCount),
    featuredIdx: index("products_featured_idx").on(table.featured, table.status),
    bestsellerIdx: index("products_bestseller_idx").on(table.bestseller, table.status),
    newArrivalIdx: index("products_new_arrival_idx").on(table.newArrival, table.status),
    flashDealIdx: index("products_flash_deal_idx").on(table.flashDeal, table.status),
    stockIdx: index("products_stock_idx").on(table.stockQuantity),
    nameIdx: index("products_name_idx").on(table.name),
    colorIdx: index("products_color_idx").on(table.primaryColor),
    storageIdx: index("products_storage_idx").on(table.storage),
    ramIdx: index("products_ram_idx").on(table.ram),
    materialIdx: index("products_material_idx").on(table.material),
  })
);

export const variants = sqliteTable(
  "variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    colorName: text("color_name"),
    colorHex: text("color_hex"),
    size: text("size"),
    storage: text("storage"),
    ram: text("ram"),
    material: text("material"),
    price: integer("price").notNull(),
    originalPrice: integer("original_price").notNull(),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    image: text("image").notNull(),
    isDefault: integer("is_default").notNull().default(0),
  },
  (table) => ({
    productIdx: index("variants_product_idx").on(table.productId),
  })
);

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone"),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("customer"), // customer | admin
    avatar: text("avatar"),
    notifyOrders: integer("notify_orders").notNull().default(1),
    notifyPromos: integer("notify_promos").notNull().default(1),
    notifyRestock: integer("notify_restock").notNull().default(1),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    emailIdx: uniqueIndex("users_email_idx").on(table.email),
  })
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    tokenIdx: uniqueIndex("sessions_token_idx").on(table.tokenHash),
    userIdx: index("sessions_user_idx").on(table.userId),
  })
);

export const addresses = sqliteTable(
  "addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    country: text("country").notNull().default("India"),
    label: text("label").notNull().default("Home"),
    isDefault: integer("is_default").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    userIdx: index("addresses_user_idx").on(table.userId),
  })
);

export const carts = sqliteTable(
  "carts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    guestToken: text("guest_token"),
    couponCode: text("coupon_code"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    userIdx: index("carts_user_idx").on(table.userId),
    guestIdx: index("carts_guest_idx").on(table.guestToken),
  })
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: text("variant_id").references(() => variants.id, { onDelete: "set null" }),
    quantity: integer("quantity").notNull().default(1),
    savedForLater: integer("saved_for_later").notNull().default(0),
    addedAt: text("added_at").notNull(),
  },
  (table) => ({
    cartIdx: index("cart_items_cart_idx").on(table.cartId),
    productIdx: index("cart_items_product_idx").on(table.productId),
  })
);

export const wishlists = sqliteTable(
  "wishlists",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    guestToken: text("guest_token"),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    userIdx: index("wishlists_user_idx").on(table.userId),
    guestIdx: index("wishlists_guest_idx").on(table.guestToken),
  })
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    guestEmail: text("guest_email").notNull(),
    contactPhone: text("contact_phone").notNull(),
    shippingAddress: text("shipping_address").notNull(),
    deliveryMethod: text("delivery_method").notNull().default("standard"),
    paymentMethod: text("payment_method").notNull().default("upi_sandbox"),
    paymentStatus: text("payment_status").notNull().default("sandbox_authorized"),
    paymentReference: text("payment_reference"),
    status: text("status").notNull().default("placed"),
    subtotal: integer("subtotal").notNull(),
    discountAmount: integer("discount_amount").notNull().default(0),
    couponCode: text("coupon_code"),
    shippingFee: integer("shipping_fee").notNull().default(0),
    taxAmount: integer("tax_amount").notNull().default(0),
    totalAmount: integer("total_amount").notNull(),
    statusHistory: text("status_history").notNull().default("[]"),
    cancellationReason: text("cancellation_reason"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    orderNumIdx: uniqueIndex("orders_number_idx").on(table.orderNumber),
    userIdx: index("orders_user_idx").on(table.userId),
    statusIdx: index("orders_status_idx").on(table.status),
    createdIdx: index("orders_created_idx").on(table.createdAt),
  })
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    variantId: text("variant_id"),
    productName: text("product_name").notNull(),
    productImage: text("product_image").notNull(),
    sku: text("sku").notNull(),
    variantLabel: text("variant_label"),
    unitPrice: integer("unit_price").notNull(),
    originalUnitPrice: integer("original_unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (table) => ({
    orderIdx: index("order_items_order_idx").on(table.orderId),
  })
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    comment: text("comment").notNull(),
    verifiedPurchase: integer("verified_purchase").notNull().default(1),
    helpfulCount: integer("helpful_count").notNull().default(0),
    status: text("status").notNull().default("published"), // published | pending | hidden
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    productIdx: index("reviews_product_idx").on(table.productId, table.status),
  })
);

export const coupons = sqliteTable(
  "coupons",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull().unique(),
    description: text("description").notNull(),
    discountType: text("discount_type").notNull().default("percentage"), // percentage | fixed
    discountValue: integer("discount_value").notNull(),
    minOrderAmount: integer("min_order_amount").notNull().default(0),
    maxDiscountAmount: integer("max_discount_amount"),
    usageLimit: integer("usage_limit").notNull().default(10000),
    usedCount: integer("used_count").notNull().default(0),
    active: integer("active").notNull().default(1),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    codeIdx: uniqueIndex("coupons_code_idx").on(table.code),
  })
);

export const inventoryLogs = sqliteTable(
  "inventory_logs",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull(),
    variantId: text("variant_id"),
    changeAmount: integer("change_amount").notNull(),
    previousStock: integer("previous_stock").notNull(),
    newStock: integer("new_stock").notNull(),
    reason: text("reason").notNull(),
    actorId: text("actor_id"),
    createdAt: text("created_at").notNull(),
  },
  (table) => ({
    productIdx: index("inventory_logs_product_idx").on(table.productId),
  })
);

export const campaigns = sqliteTable(
  "campaigns",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(), // hero_banner | announcement | flash_sale | deal_of_day | promo_banner
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    badge: text("badge"),
    ctaLabel: text("cta_label").notNull().default("Shop Now"),
    secondaryCtaLabel: text("secondary_cta_label"),
    linkUrl: text("link_url").notNull().default("/shop"),
    imageUrl: text("image_url"),
    accentColor: text("accent_color").notNull().default("#3B82F6"),
    discountText: text("discount_text"),
    freeShippingThreshold: integer("free_shipping_threshold").default(999),
    startsAt: text("starts_at").notNull(),
    endsAt: text("ends_at").notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    active: integer("active").notNull().default(1),
    metadata: text("metadata").notNull().default("{}"),
  },
  (table) => ({
    typeIdx: index("campaigns_type_idx").on(table.type, table.active, table.displayOrder),
  })
);

export const recentlyViewed = sqliteTable(
  "recently_viewed",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    guestToken: text("guest_token"),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    viewedAt: text("viewed_at").notNull(),
  },
  (table) => ({
    userIdx: index("recently_viewed_user_idx").on(table.userId),
    guestIdx: index("recently_viewed_guest_idx").on(table.guestToken),
  })
);

export const imageAssets = sqliteTable(
  "image_assets",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull().unique(),
    categorySlug: text("category_slug").notNull(),
    subcategorySlug: text("subcategory_slug"),
    label: text("label").notNull(),
    url: text("url").notNull(),
    altText: text("alt_text").notNull(),
    colorTag: text("color_tag"),
    aspectRatio: text("aspect_ratio").notNull().default("1:1"),
    sourceType: text("source_type").notNull().default("local_studio"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => ({
    keyIdx: uniqueIndex("image_assets_key_idx").on(table.key),
    catIdx: index("image_assets_cat_idx").on(table.categorySlug),
  })
);
