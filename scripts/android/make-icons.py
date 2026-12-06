"""Builds the Android launcher icons, splash screens and the Play Store icon from the painted card back.

The art is the GPT Images card back (src/assets/ui/card-back.webp); this only crops and scales it.
Run from the repo root: python3 scripts/android/make-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
RES = ROOT / 'android/app/src/main/res'
BG = (20, 15, 36)  # #140f24, the app's night violet

back = Image.open(ROOT / 'src/assets/ui/card-back.webp').convert('RGB')
cx, cy = 240, 330  # centre of the star and ring on the 480x720 card back


def crop(half):
    return back.crop((cx - half, cy - half, cx + half, cy + half))


# Adaptive icon: full-bleed 108dp foreground; launchers show the middle ~66%, which holds the ring.
full = crop(240)
# Legacy square/round icons and the store icon: tighter, ring fills the frame.
tight = crop(175)

DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def rounded(img, radius_frac):
    m = Image.new('L', img.size, 0)
    r = int(img.size[0] * radius_frac)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, img.size[0] - 1, img.size[1] - 1), r, fill=255)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def circle(img):
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, img.size[0] - 1, img.size[1] - 1), fill=255)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


for d, k in DENS.items():
    folder = RES / f'mipmap-{d}'
    folder.mkdir(exist_ok=True)
    fg = round(108 * k)
    full.resize((fg, fg), Image.LANCZOS).save(folder / 'ic_launcher_foreground.png')
    lg = round(48 * k)
    t = tight.resize((lg, lg), Image.LANCZOS)
    rounded(t, 0.18).save(folder / 'ic_launcher.png')
    circle(t).save(folder / 'ic_launcher_round.png')

# Splash for Android 11 and older (Android 12+ draws the icon on the background colour itself).
for orient, (w, h) in {'port': (320, 480), 'land': (480, 320)}.items():
    for d, k in DENS.items():
        W, H = round(w * k), round(h * k)
        img = Image.new('RGB', (W, H), BG)
        s = round(min(W, H) * 0.45)
        star = circle(tight.resize((s, s), Image.LANCZOS))
        img.paste(star, ((W - s) // 2, (H - s) // 2), star)
        (RES / f'drawable-{orient}-{d}').mkdir(exist_ok=True)
        img.save(RES / f'drawable-{orient}-{d}' / 'splash.png', optimize=True)
        if orient == 'port' and d == 'mdpi':
            img.save(RES / 'drawable' / 'splash.png', optimize=True)

# Play Store icon: 512x512 PNG, square (Play rounds the corners itself).
store = ROOT / 'store/android'
store.mkdir(parents=True, exist_ok=True)
tight.resize((512, 512), Image.LANCZOS).save(store / 'icon-512.png')
print('icons, splash and store icon written')
