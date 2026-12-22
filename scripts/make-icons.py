# Makes the PWA icons in public/icons/ from the card back (src/assets/ui/card-back.webp): a square crop around its star.
# Run: python3 scripts/make-icons.py (needs Pillow). No new art: only crops and resizes.
from PIL import Image

def save(im, path):
    # 256-colour palette keeps the PNGs small (the art is soft; banding is not visible at icon sizes)
    im.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)

src = Image.open('src/assets/ui/card-back.webp').convert('RGB')
cx, cy = 240, 330  # the star's centre on the 480x720 card back

def crop(size):
    h = size // 2
    return src.crop((cx - h, cy - h, cx + h, cy + h))

for px in (192, 512):
    save(crop(330).resize((px, px), Image.LANCZOS), f'public/icons/icon-{px}.png')
# maskable: a wider crop so the star stays inside the safe circle (80%)
save(crop(440).resize((512, 512), Image.LANCZOS), 'public/icons/maskable-512.png')
save(crop(330).resize((180, 180), Image.LANCZOS), 'public/icons/apple-touch-icon.png')
save(crop(330).resize((32, 32), Image.LANCZOS), 'public/icons/favicon-32.png')
