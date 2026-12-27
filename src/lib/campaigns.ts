import { client, ensureDbPragmas } from "@/db";
import { safeJsonParse } from "@/lib/utils";
import type { CampaignDTO } from "@/types/ecommerce";

export async function getActiveCampaigns(): Promise<CampaignDTO[]> {
  await ensureDbPragmas();
  const res = await client.execute(`
    SELECT * FROM campaigns
    WHERE active = 1
    ORDER BY display_order ASC
  `);

  return res.rows.map((r) => ({
    id: String(r.id),
    type: String(r.type) as CampaignDTO["type"],
    title: String(r.title),
    subtitle: String(r.subtitle),
    badge: r.badge ? String(r.badge) : null,
    ctaLabel: String(r.cta_label),
    secondaryCtaLabel: r.secondary_cta_label ? String(r.secondary_cta_label) : null,
    linkUrl: String(r.link_url),
    imageUrl: r.image_url ? String(r.image_url) : null,
    accentColor: String(r.accent_color),
    discountText: r.discount_text ? String(r.discount_text) : null,
    freeShippingThreshold: r.free_shipping_threshold !== null ? Number(r.free_shipping_threshold) : 999,
    startsAt: String(r.starts_at),
    endsAt: String(r.ends_at),
    displayOrder: Number(r.display_order),
    active: Boolean(r.active),
    metadata: safeJsonParse<Record<string, unknown>>(String(r.metadata), {}),
  }));
}
