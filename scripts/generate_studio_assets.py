import os
import math
import json
import glob
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_IMAGES = ROOT / "public" / "images"
ARTIFACT_DIR = Path(r"C:\Users\chada dinesh reddy\.gemini\antigravity\brain\9c6c576a-0fde-4ab3-bfeb-8da342410c19")

COLOR_PALETTE = [
    ("obsidian-black", "Obsidian Black", (26, 30, 42), (66, 75, 98), (59, 130, 246)),
    ("titanium-grey", "Titanium Grey", (100, 116, 139), (186, 198, 214), (6, 182, 212)),
    ("midnight-blue", "Midnight Blue", (30, 58, 138), (96, 165, 250), (56, 189, 248)),
    ("glacier-silver", "Glacier Silver", (195, 205, 218), (241, 245, 249), (139, 92, 246)),
]

# Copy AI-generated images if present in artifact dir
def sync_ai_assets():
    banners_dir = PUBLIC_IMAGES / "banners"
    cats_dir = PUBLIC_IMAGES / "categories"
    banners_dir.mkdir(parents=True, exist_ok=True)
    cats_dir.mkdir(parents=True, exist_ok=True)

    mappings = [
        ("hero_smartphones_*.jpg", banners_dir / "hero-smartphones.jpg"),
        ("hero_banner_laptop_*.jpg", banners_dir / "hero-laptops.jpg"),
        ("*fashion*.jpg", banners_dir / "hero-fashion.jpg"),
        ("hero_luxury_watch_*.jpg", banners_dir / "hero-watches.jpg"),
        ("hero_gaming_*.jpg", banners_dir / "hero-gaming.jpg"),
        ("luxury_kitchen_*.jpg", banners_dir / "hero-home-kitchen.jpg"),
        ("luxury_beauty_*.jpg", banners_dir / "hero-beauty.jpg"),
        ("*seasonal*.jpg", banners_dir / "hero-seasonal.jpg"),
    ]
    copied = 0
    for pattern, dest in mappings:
        matches = sorted(ARTIFACT_DIR.glob(pattern))
        if matches:
            shutil.copy2(matches[-1], dest)
            copied += 1
            print(f"Copied AI banner -> {dest.name}")

    # Copy category square studio photos if generated
    cat_mappings = [
        ("*smartphone*earbuds*.jpg", cats_dir / "electronics.webp"),
        ("*headphones*.jpg", cats_dir / "audio.webp"),
        ("*sneaker*.jpg", cats_dir / "footwear.webp"),
        ("*espresso*.jpg", cats_dir / "kitchen-appliances.webp"),
    ]
    for pattern, dest in cat_mappings:
        matches = sorted(ARTIFACT_DIR.glob(pattern))
        if matches:
            img = Image.open(matches[-1]).convert("RGB")
            img.thumbnail((800, 800), Image.Resampling.LANCZOS)
            img.save(dest, "WEBP", quality=88)
            print(f"Converted AI category image -> {dest.name}")
    return copied


def create_fallback_svgs():
    PUBLIC_IMAGES.mkdir(parents=True, exist_ok=True)
    (PUBLIC_IMAGES / "brands").mkdir(parents=True, exist_ok=True)

    prod_svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <radialGradient id="g" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#090B10"/>
    </radialGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3B82F6"/>
      <stop offset="100%" stop-color="#8B5CF6"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#g)"/>
  <circle cx="300" cy="270" r="130" fill="none" stroke="url(#accent)" stroke-width="2" opacity="0.5"/>
  <path d="M235 230 H265 L285 305 H355 L370 250 H272" fill="none" stroke="#F8FAFC" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="295" cy="332" r="10" fill="#F8FAFC"/>
  <circle cx="345" cy="332" r="10" fill="#F8FAFC"/>
  <text x="300" y="455" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="22" letter-spacing="4">BUYKART STUDIO</text>
</svg>"""
    (PUBLIC_IMAGES / "fallback-product.svg").write_text(prod_svg, encoding="utf-8")

    banner_svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#06070B"/>
      <stop offset="50%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#1E1B4B"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <circle cx="1180" cy="440" r="300" fill="#3B82F6" opacity="0.16"/>
  <circle cx="1320" cy="360" r="220" fill="#8B5CF6" opacity="0.14"/>
</svg>"""
    (PUBLIC_IMAGES / "fallback-banner.svg").write_text(banner_svg, encoding="utf-8")


def make_studio_backdrop(size=800, accent=(59, 130, 246), angle_mode=False):
    # Transparent RGBA canvas so products adapt seamlessly to White Theme or Black Dark Theme
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))

    # Subtle neutral soft studio contact shadow beneath the product
    floor = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    fd = ImageDraw.Draw(floor)
    fd.ellipse((size * 0.24, size * 0.72, size * 0.76, size * 0.82), fill=(0, 0, 0, 58))
    floor = floor.filter(ImageFilter.GaussianBlur(16))
    img = Image.alpha_composite(img, floor)
    return img


def draw_product_shape(draw: ImageDraw.ImageDraw, shape: str, base, hi, accent, angle=False):
    s = 800
    ox = 18 if angle else 0
    if shape in ("smartphones", "cases", "screen-protectors", "power-banks"):
        # Sleek rounded smartphone / power unit
        x0, y0, x1, y1 = 275 + ox, 140, 525 + ox, 635
        draw.rounded_rectangle((x0 - 6, y0 - 6, x1 + 6, y1 + 6), radius=46, fill=hi, outline=(255, 255, 255, 90), width=2)
        draw.rounded_rectangle((x0, y0, x1, y1), radius=42, fill=base)
        # Screen glow
        draw.rounded_rectangle((x0 + 16, y0 + 20, x1 - 16, y1 - 20), radius=30, fill=(14, 20, 36))
        draw.polygon([(x0 + 20, y0 + 140), (x1 - 20, y0 + 60), (x1 - 20, y0 + 340), (x0 + 20, y0 + 420)], fill=(accent[0], accent[1], accent[2], 95))
        # Camera bump on side/top
        draw.rounded_rectangle((x0 + 28, y0 + 32, x0 + 128, y0 + 132), radius=24, fill=(22, 26, 36), outline=hi, width=2)
        for cx, cy in [(x0 + 56, y0 + 60), (x0 + 100, y0 + 60), (x0 + 56, y0 + 104)]:
            draw.ellipse((cx - 14, cy - 14, cx + 14, cy + 14), fill=(10, 12, 18), outline=accent, width=2)

    elif shape in ("tablets",):
        x0, y0, x1, y1 = 190 + ox, 175, 610 + ox, 575
        draw.rounded_rectangle((x0 - 6, y0 - 6, x1 + 6, y1 + 6), radius=30, fill=hi)
        draw.rounded_rectangle((x0, y0, x1, y1), radius=26, fill=base)
        draw.rounded_rectangle((x0 + 18, y0 + 18, x1 - 18, y1 - 18), radius=18, fill=(15, 22, 40))
        draw.ellipse((280 + ox, 240, 520 + ox, 480), fill=(accent[0], accent[1], accent[2], 80))
        # Stylus beside tablet
        draw.rounded_rectangle((632 + ox, 210, 648 + ox, 530), radius=8, fill=hi)

    elif shape in ("laptops", "gaming-laptops"):
        # Screen lid
        draw.rounded_rectangle((175 + ox, 185, 625 + ox, 475), radius=20, fill=hi, outline=(255, 255, 255, 70), width=2)
        draw.rounded_rectangle((190 + ox, 200, 610 + ox, 460), radius=12, fill=(14, 22, 42))
        draw.polygon([(195 + ox, 455), (380 + ox, 215), (605 + ox, 270), (605 + ox, 455)], fill=(accent[0], accent[1], accent[2], 105))
        # Base keyboard deck
        draw.polygon([(170 + ox, 480), (630 + ox, 480), (685 + ox, 595), (115 + ox, 595)], fill=base, outline=hi)
        draw.rounded_rectangle((330 + ox, 545, 470 + ox, 582), radius=8, fill=(255, 255, 255, 25))

    elif shape in ("monitors", "televisions", "desktops"):
        x0, y0, x1, y1 = 135 + ox, 165, 665 + ox, 475
        draw.rounded_rectangle((x0 - 5, y0 - 5, x1 + 5, y1 + 5), radius=14, fill=hi)
        draw.rounded_rectangle((x0, y0, x1, y1), radius=10, fill=(12, 18, 34))
        draw.ellipse((240 + ox, 210, 560 + ox, 430), fill=(accent[0], accent[1], accent[2], 95))
        # Stand neck & base
        draw.rectangle((378 + ox, 475, 422 + ox, 565), fill=base)
        draw.rounded_rectangle((290 + ox, 560, 510 + ox, 585), radius=10, fill=hi)

    elif shape in ("cameras", "mounts"):
        # Mirrorless camera body
        draw.rounded_rectangle((195 + ox, 250, 605 + ox, 540), radius=28, fill=base, outline=hi, width=3)
        draw.rounded_rectangle((310 + ox, 210, 465 + ox, 260), radius=14, fill=base, outline=hi, width=2)
        # Lens barrel
        draw.ellipse((275 + ox, 275, 525 + ox, 525), fill=(18, 22, 32), outline=hi, width=6)
        draw.ellipse((310 + ox, 310, 490 + ox, 490), fill=(10, 14, 24), outline=accent, width=4)
        draw.ellipse((345 + ox, 345, 455 + ox, 455), fill=(accent[0], accent[1], accent[2], 90))
        draw.ellipse((370 + ox, 365, 405 + ox, 400), fill=(255, 255, 255, 160))

    elif shape in ("headphones",):
        # Headband arc
        draw.arc((220 + ox, 150, 580 + ox, 510), 180, 360, fill=hi, width=24)
        draw.arc((232 + ox, 162, 568 + ox, 498), 185, 355, fill=base, width=14)
        # Left & right earcups
        draw.rounded_rectangle((190 + ox, 330, 290 + ox, 520), radius=44, fill=base, outline=hi, width=4)
        draw.rounded_rectangle((510 + ox, 330, 610 + ox, 520), radius=44, fill=base, outline=hi, width=4)
        draw.rounded_rectangle((220 + ox, 355, 275 + ox, 495), radius=28, fill=(14, 18, 28), outline=accent, width=2)
        draw.rounded_rectangle((525 + ox, 355, 580 + ox, 495), radius=28, fill=(14, 18, 28), outline=accent, width=2)

    elif shape in ("earbuds",):
        # Open charging case + buds
        draw.rounded_rectangle((250 + ox, 280, 550 + ox, 540), radius=70, fill=base, outline=hi, width=4)
        draw.rounded_rectangle((270 + ox, 210, 530 + ox, 340), radius=55, fill=hi, outline=(255, 255, 255, 80), width=2)
        draw.ellipse((315 + ox, 295, 385 + ox, 385), fill=(18, 22, 32), outline=accent, width=3)
        draw.ellipse((415 + ox, 295, 485 + ox, 385), fill=(18, 22, 32), outline=accent, width=3)
        draw.ellipse((392 + ox, 430, 408 + ox, 446), fill=accent)

    elif shape in ("speakers", "soundbars", "microphones"):
        if shape == "soundbars":
            draw.rounded_rectangle((115 + ox, 330, 685 + ox, 435), radius=24, fill=base, outline=hi, width=3)
            draw.rounded_rectangle((135 + ox, 350, 665 + ox, 415), radius=14, fill=(24, 28, 40))
            draw.line((200 + ox, 382, 600 + ox, 382), fill=accent, width=4)
        elif shape == "microphones":
            draw.rounded_rectangle((335 + ox, 175, 465 + ox, 420), radius=65, fill=hi, outline=accent, width=3)
            draw.rounded_rectangle((335 + ox, 290, 465 + ox, 420), radius=25, fill=base)
            draw.rectangle((390 + ox, 420, 410 + ox, 540), fill=hi)
            draw.ellipse((315 + ox, 535, 485 + ox, 575), fill=base, outline=hi, width=3)
        else:
            draw.rounded_rectangle((275 + ox, 175, 525 + ox, 565), radius=48, fill=base, outline=hi, width=4)
            draw.ellipse((325 + ox, 235, 475 + ox, 385), fill=(14, 18, 28), outline=accent, width=4)
            draw.ellipse((355 + ox, 415, 445 + ox, 505), fill=(14, 18, 28), outline=hi, width=3)

    elif shape in ("consoles", "controllers", "keyboards", "mice", "gaming-accessories"):
        if shape == "controllers":
            draw.rounded_rectangle((210 + ox, 255, 590 + ox, 470), radius=95, fill=base, outline=hi, width=4)
            draw.rounded_rectangle((190 + ox, 320, 300 + ox, 535), radius=50, fill=base, outline=hi, width=3)
            draw.rounded_rectangle((500 + ox, 320, 610 + ox, 535), radius=50, fill=base, outline=hi, width=3)
            draw.ellipse((285 + ox, 345, 345 + ox, 405), fill=(15, 18, 28), outline=accent, width=3)
            draw.ellipse((455 + ox, 345, 515 + ox, 405), fill=(15, 18, 28), outline=accent, width=3)
            draw.line((345 + ox, 278, 455 + ox, 278), fill=accent, width=5)
        elif shape == "keyboards":
            draw.rounded_rectangle((130 + ox, 280, 670 + ox, 480), radius=20, fill=base, outline=hi, width=4)
            for row in range(4):
                for col in range(11):
                    kx = 152 + ox + col * 45
                    ky = 302 + row * 40
                    draw.rounded_rectangle((kx, ky, kx + 36, ky + 30), radius=6, fill=hi if (row + col) % 3 else accent)
        elif shape == "mice":
            draw.rounded_rectangle((295 + ox, 195, 505 + ox, 565), radius=105, fill=base, outline=hi, width=4)
            draw.line((400 + ox, 195, 400 + ox, 355), fill=(255, 255, 255, 65), width=2)
            draw.rounded_rectangle((386 + ox, 245, 414 + ox, 310), radius=12, fill=accent)
        else:
            draw.rounded_rectangle((285 + ox, 150, 515 + ox, 575), radius=26, fill=base, outline=hi, width=3)
            draw.line((335 + ox, 155, 335 + ox, 570), fill=accent, width=4)

    elif shape in ("watches", "smartwatches"):
        # Strap
        draw.rounded_rectangle((335 + ox, 130, 465 + ox, 630), radius=24, fill=base, outline=hi, width=2)
        # Bezel
        if shape == "smartwatches":
            draw.rounded_rectangle((275 + ox, 245, 525 + ox, 515), radius=64, fill=hi, outline=(255, 255, 255, 110), width=3)
            draw.rounded_rectangle((293 + ox, 263, 507 + ox, 497), radius=52, fill=(10, 14, 24))
            draw.arc((325 + ox, 295, 475 + ox, 445), 0, 275, fill=accent, width=10)
        else:
            draw.ellipse((265 + ox, 245, 535 + ox, 515), fill=hi, outline=(255, 255, 255, 110), width=3)
            draw.ellipse((285 + ox, 265, 515 + ox, 495), fill=(12, 16, 26), outline=accent, width=2)
            draw.line((400 + ox, 380, 400 + ox, 305), fill=(255, 255, 255), width=5)
            draw.line((400 + ox, 380, 460 + ox, 405), fill=accent, width=4)

    elif shape in ("sneakers", "sports-shoes", "formal-shoes", "sandals", "boots"):
        # Sleek side-profile sculpted shoe silhouette
        pts = [(160 + ox, 485), (180 + ox, 355), (275 + ox, 285), (370 + ox, 335), (505 + ox, 375), (635 + ox, 425), (645 + ox, 490), (165 + ox, 505)]
        draw.polygon(pts, fill=base, outline=hi)
        # Sculpted midsole
        draw.rounded_rectangle((155 + ox, 475, 650 + ox, 525), radius=22, fill=hi, outline=(255, 255, 255, 110), width=2)
        draw.polygon([(260 + ox, 390), (465 + ox, 425), (420 + ox, 455), (240 + ox, 435)], fill=accent)

    elif shape in ("shirts", "t-shirts", "mens-jackets", "hoodies", "dresses", "tops", "sarees", "kurtis", "womens-jackets", "kids-clothing"):
        # Structured apparel silhouette
        draw.polygon([
            (285 + ox, 185), (515 + ox, 185),
            (635 + ox, 290), (575 + ox, 365), (520 + ox, 315),
            (520 + ox, 585), (280 + ox, 585), (280 + ox, 315),
            (225 + ox, 365), (165 + ox, 290),
        ], fill=base, outline=hi)
        # Collar / neckline
        draw.arc((335 + ox, 155, 465 + ox, 235), 0, 180, fill=hi, width=5)
        draw.line((400 + ox, 215, 400 + ox, 575), fill=accent, width=3)

    elif shape in ("mens-jeans", "trousers", "womens-jeans"):
        # Tailored denim/trouser silhouette
        draw.polygon([
            (265 + ox, 175), (535 + ox, 175),
            (555 + ox, 590), (445 + ox, 590),
            (400 + ox, 345), (355 + ox, 590), (245 + ox, 590),
        ], fill=base, outline=hi)
        draw.rectangle((265 + ox, 175, 535 + ox, 210), fill=hi)
        draw.line((400 + ox, 210, 400 + ox, 320), fill=accent, width=3)

    elif shape in ("coffee-makers", "air-fryers", "mixers", "microwaves", "cookware"):
        draw.rounded_rectangle((245 + ox, 180, 555 + ox, 560), radius=34, fill=base, outline=hi, width=4)
        draw.rounded_rectangle((285 + ox, 225, 515 + ox, 325), radius=18, fill=(14, 18, 28), outline=accent, width=3)
        draw.rounded_rectangle((310 + ox, 390, 490 + ox, 530), radius=20, fill=hi)

    elif shape in ("skincare", "haircare", "fragrances", "beauty-tools", "grooming"):
        # Luxury flacon / serum bottle
        draw.rounded_rectangle((345 + ox, 175, 455 + ox, 245), radius=12, fill=accent)
        draw.rounded_rectangle((275 + ox, 250, 525 + ox, 560), radius=36, fill=base, outline=hi, width=4)
        draw.rounded_rectangle((310 + ox, 315, 490 + ox, 470), radius=18, fill=hi)

    elif shape in ("backpacks", "handbags", "travel-bags", "suitcases"):
        draw.rounded_rectangle((255 + ox, 215, 545 + ox, 555), radius=36, fill=base, outline=hi, width=4)
        draw.arc((335 + ox, 145, 465 + ox, 265), 180, 360, fill=hi, width=14)
        draw.rounded_rectangle((295 + ox, 345, 505 + ox, 490), radius=20, fill=(255, 255, 255, 24), outline=accent, width=2)

    else:
        # Clean luxury geometric pedestal product form (furniture, lighting, sports, books, garden, etc.)
        draw.rounded_rectangle((225 + ox, 215, 575 + ox, 535), radius=42, fill=base, outline=hi, width=4)
        draw.ellipse((295 + ox, 265, 505 + ox, 475), fill=(16, 22, 36), outline=accent, width=4)
        draw.ellipse((345 + ox, 315, 455 + ox, 425), fill=hi)


def generate_all_assets():
    create_fallback_svgs()
    sync_ai_assets()

    # Load all categories and subcategories dynamically from taxonomy TS using simple parse
    tax_file = ROOT / "src" / "db" / "catalog-taxonomy.ts"
    text = tax_file.read_text(encoding="utf-8")

    import re
    # Extract category slugs & their subcategory blocks cleanly
    cat_blocks = re.split(r'\n  \{\s*\n\s*slug:\s*"', text)[1:]
    print(f"Found {len(cat_blocks)} category definitions for studio asset generation.")

    generated_files = 0
    for c_idx, block in enumerate(cat_blocks):
        cat_slug = block.split('"', 1)[0]
        sub_matches = re.findall(r'subcategories:\s*\[([\s\S]*)$', block)
        if not sub_matches:
            continue
        sub_slugs = re.findall(r'\n      \{\s*\n\s*slug:\s*"([^"]+)"', sub_matches[0])

        # Category tile (always regenerate transparent RGBA studio icon)
        cat_tile_path = PUBLIC_IMAGES / "categories" / f"{cat_slug}.webp"
        col = COLOR_PALETTE[c_idx % len(COLOR_PALETTE)]
        first_sub = sub_slugs[0] if sub_slugs else cat_slug
        im_big = make_studio_backdrop(800, col[4], False)
        dbig = ImageDraw.Draw(im_big, "RGBA")
        draw_product_shape(dbig, first_sub, col[2], col[3], col[4], False)
        im_big.thumbnail((600, 600), Image.Resampling.LANCZOS)
        im_big.save(cat_tile_path, "WEBP", quality=86)

        # Category banner
        cat_banner_path = PUBLIC_IMAGES / "categories" / f"{cat_slug}-banner.webp"
        if not cat_banner_path.exists():
            col = COLOR_PALETTE[c_idx % len(COLOR_PALETTE)]
            banner = Image.new("RGBA", (1400, 420), (8, 10, 16, 255))
            glow = Image.new("RGBA", (1400, 420), (0, 0, 0, 0))
            gd = ImageDraw.Draw(glow)
            gd.ellipse((850, -60, 1380, 470), fill=(col[4][0], col[4][1], col[4][2], 70))
            glow = glow.filter(ImageFilter.GaussianBlur(85))
            banner = Image.alpha_composite(banner, glow)
            banner.convert("RGB").save(cat_banner_path, "WEBP", quality=85)

        for sub_slug in sub_slugs:
            sub_dir = PUBLIC_IMAGES / "products" / cat_slug / sub_slug
            sub_dir.mkdir(parents=True, exist_ok=True)

            for color_slug, _, base_rgb, hi_rgb, accent_rgb in COLOR_PALETTE:
                front_path = sub_dir / f"{color_slug}-front.webp"
                angle_path = sub_dir / f"{color_slug}-angle.webp"
                im = make_studio_backdrop(800, accent_rgb, False)
                draw_product_shape(ImageDraw.Draw(im, "RGBA"), sub_slug, base_rgb, hi_rgb, accent_rgb, False)
                im.save(front_path, "WEBP", quality=84)
                generated_files += 1

                im2 = make_studio_backdrop(800, accent_rgb, True)
                draw_product_shape(ImageDraw.Draw(im2, "RGBA"), sub_slug, base_rgb, hi_rgb, accent_rgb, True)
                im2.save(angle_path, "WEBP", quality=84)
                generated_files += 1

            detail_path = sub_dir / "studio-detail.webp"
            col = COLOR_PALETTE[1]
            im3 = make_studio_backdrop(800, col[4], True)
            draw_product_shape(ImageDraw.Draw(im3, "RGBA"), sub_slug, col[2], col[3], col[4], True)
            im3.save(detail_path, "WEBP", quality=84)
            generated_files += 1

    print(f"Generated/verified {generated_files} local studio WebP product assets in public/images/products/.")


if __name__ == "__main__":
    generate_all_assets()
