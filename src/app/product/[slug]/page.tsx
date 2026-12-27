import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { client } from "@/db";
import { getProductBySlug, queryProducts } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [reviewsRes, relatedRes, similarRes] = await Promise.all([
    client.execute({
      sql: `SELECT * FROM reviews WHERE product_id = ? AND status = 'published' ORDER BY created_at DESC LIMIT 20`,
      args: [product.id],
    }),
    queryProducts({ categorySlug: product.categorySlug, limit: 10, page: 1, sort: "popularity", includeFacets: false }),
    queryProducts({ subcategorySlug: product.subcategorySlug, limit: 10, page: 1, sort: "rating", includeFacets: false }),
  ]);

  const related = relatedRes.items.filter((p) => p.id !== product.id).slice(0, 8);
  const similar = similarRes.items.filter((p) => p.id !== product.id).slice(0, 8);
  const fbt = relatedRes.items.filter((p) => p.id !== product.id).slice(0, 2);

  const reviews = reviewsRes.rows.map((r) => ({
    id: String(r.id),
    authorName: String(r.author_name),
    rating: Number(r.rating),
    title: String(r.title),
    comment: String(r.comment),
    verifiedPurchase: Boolean(r.verified_purchase),
    helpfulCount: Number(r.helpful_count),
    createdAt: String(r.created_at),
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    description: product.shortDescription,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: product.stockQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: Math.max(1, product.reviewCount),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        initialReviews={reviews}
        related={related}
        similar={similar}
        frequentlyBoughtTogether={fbt}
      />
    </>
  );
}
