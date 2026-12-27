from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BANNERS = ROOT / "public" / "images" / "banners"
PRODUCTS = ROOT / "public" / "images" / "products"
CATS = ROOT / "public" / "images" / "categories"

SPECS = [
    ("hero-audio.jpg", (139, 92, 246), (6, 182, 212), [
        CATS / "audio.webp",
        PRODUCTS / "audio" / "earbuds" / "midnight-blue-angle.webp",
        PRODUCTS / "audio" / "speakers" / "obsidian-black-front.webp",
    ]),
    ("hero-footwear.jpg", (14, 165, 233), (59, 130, 246), [
        PRODUCTS / "footwear" / "sneakers" / "midnight-blue-front.webp",
        PRODUCTS / "footwear" / "sports-shoes" / "obsidian-black-angle.webp",
    ]),
    ("hero-living.jpg", (16, 185, 129), (245, 158, 11), [
        PRODUCTS / "home-living" / "lighting" / "obsidian-black-front.webp",
        PRODUCTS / "home-living" / "furniture" / "titanium-grey-angle.webp",
    ]),
    ("hero-travel.jpg", (245, 158, 11), (59, 130, 246), [
        PRODUCTS / "bags-luggage" / "suitcases" / "titanium-grey-front.webp",
        PRODUCTS / "bags-luggage" / "backpacks" / "obsidian-black-angle.webp",
    ]),
]

for filename, c1, c2, sources in SPECS:
    canvas = Image.new("RGBA", (1600, 900), (6, 7, 11, 255))
    glow = Image.new("RGBA", (1600, 900), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((740, 80, 1460, 820), fill=(c1[0], c1[1], c1[2], 95))
    gd.ellipse((980, 180, 1560, 760), fill=(c2[0], c2[1], c2[2], 75))
    glow = glow.filter(ImageFilter.GaussianBlur(110))
    canvas = Image.alpha_composite(canvas, glow)

    # Composite product visuals cleanly on the right half
    positions = [(830, 140, 560), (1180, 290, 360), (700, 370, 320)]
    for idx, src in enumerate(sources):
        if not src.exists():
            continue
        x, y, size = positions[idx % len(positions)]
        im = Image.open(src).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
        # Soft rounded mask to blend seamlessly into obsidian canvas
        mask = Image.new("L", (size, size), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle((12, 12, size - 12, size - 12), radius=52, fill=245)
        mask = mask.filter(ImageFilter.GaussianBlur(14))
        canvas.paste(im, (x, y), mask)

    # Left dark gradient scrim for crisp left typography
    scrim = Image.new("RGBA", (1600, 900), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for px in range(0, 900, 4):
        alpha = int(245 * max(0.0, 1.0 - (px / 900.0) ** 1.3))
        sd.rectangle((px, 0, px + 4, 900), fill=(6, 7, 11, alpha))
    canvas = Image.alpha_composite(canvas, scrim)

    out = BANNERS / filename
    canvas.convert("RGB").save(out, "JPEG", quality=90)
    print(f"Created {out.name}")
