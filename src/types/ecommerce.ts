export interface ProductColorOption {
  name: string;
  hex: string;
  image?: string;
}

export interface ProductVariantDTO {
  id: string;
  productId: string;
  sku: string;
  name: string;
  colorName: string | null;
  colorHex: string | null;
  size: string | null;
  storage: string | null;
  ram: string | null;
  material: string | null;
  price: number;
  originalPrice: number;
  stockQuantity: number;
  image: string;
  isDefault: boolean;
}

export interface ProductDTO {
  id: string;
  sku: string;
  slug: string;
  name: string;
  brandId: string;
  brand: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  subcategoryId: string;
  subcategoryName?: string;
  subcategorySlug?: string;
  shortDescription: string;
  fullDescription: string;
  price: number;
  originalPrice: number;
  discountPercentage: number;
  currency: string;
  stockQuantity: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  thumbnail: string;
  imageGallery: string[];
  availableColors: ProductColorOption[];
  availableSizes: string[];
  primaryColor: string | null;
  material: string | null;
  storage: string | null;
  ram: string | null;
  specifications: Record<string, string>;
  tags: string[];
  sellerId: string;
  sellerName?: string;
  sellerRating?: number;
  sellerFulfillment?: string;
  deliveryDays: number;
  warranty: string;
  returnPolicy: string;
  featured: boolean;
  bestseller: boolean;
  newArrival: boolean;
  flashDeal: boolean;
  editorsPick: boolean;
  status: string;
  createdAt: string;
  variants?: ProductVariantDTO[];
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  bannerImage: string;
  accentColor: string;
  iconName: string;
  displayOrder: number;
  featured: boolean;
  productCount?: number;
  subcategories?: SubcategoryDTO[];
}

export interface SubcategoryDTO {
  id: string;
  categoryId: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  specTemplate: string[];
  displayOrder: number;
  productCount?: number;
}

export interface CampaignDTO {
  id: string;
  type: "hero_banner" | "announcement" | "flash_sale" | "deal_of_day" | "promo_banner";
  title: string;
  subtitle: string;
  badge: string | null;
  ctaLabel: string;
  secondaryCtaLabel: string | null;
  linkUrl: string;
  imageUrl: string | null;
  accentColor: string;
  discountText: string | null;
  freeShippingThreshold: number | null;
  startsAt: string;
  endsAt: string;
  displayOrder: number;
  active: boolean;
  metadata: Record<string, unknown>;
}

export interface CartItemDTO {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  savedForLater: boolean;
  product: {
    id: string;
    slug: string;
    name: string;
    brand: string;
    price: number;
    originalPrice: number;
    discountPercentage: number;
    thumbnail: string;
    stockQuantity: number;
    deliveryDays: number;
    sku: string;
  };
  variant: ProductVariantDTO | null;
}

export interface CartSummaryDTO {
  items: CartItemDTO[];
  savedItems: CartItemDTO[];
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  productSavings: number;
  couponCode: string | null;
  couponDiscount: number;
  shippingFee: number;
  freeShippingThreshold: number;
  taxAmount: number;
  totalAmount: number;
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
  avatar: string | null;
  notifyOrders: boolean;
  notifyPromos: boolean;
  notifyRestock: boolean;
}
