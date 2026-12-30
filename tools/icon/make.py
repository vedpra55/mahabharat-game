"""Makes every app icon, the splash picture and the store pictures from the game's own art. Run: python3 tools/icon/make.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import numpy as np, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); RES = f'{R}/android/app/src/main/res'; ART = f'{R}/public/art'; N = 1080
def glow(n, inner, mid, outer, cx=.5, cy=.44):
    y, x = np.mgrid[0:n, 0:n] / n; d = np.hypot(x - cx, y - cy)[..., None] / .72; a, b, c = [np.array(q, float) for q in (inner, mid, outer)]
    return Image.fromarray(np.where(d < .5, a + (b - a) * (d / .5), b + (c - b) * np.clip((d - .5) / .5, 0, 1)).clip(0, 255).astype('uint8'), 'RGB').convert('RGBA')
wheel = Image.open(f'{ART}/wheel.webp').convert('RGBA'); hero = Image.open(f'{R}/tools/icon/hero.png').convert('RGBA')
def shade(im, k, blur, dy=0):
    a = im.getchannel('A').filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * k)); o = Image.new('RGBA', im.size, (30, 4, 8, 0)); o.putalpha(a); q = Image.new('RGBA', im.size); q.paste(o, (0, dy), o); return q
back = glow(N, (255, 176, 58), (190, 46, 20), (58, 8, 22)); w = wheel.resize((760, 760), Image.LANCZOS); layer = Image.new('RGBA', (N, N)); layer.paste(w, (N // 2 - 380, 500 - 380), w); back.alpha_composite(shade(layer, .7, 16, 10)); back.alpha_composite(layer)
K = 1.16; h = ImageEnhance.Color(hero.resize((int(1000 * K),) * 2, Image.LANCZOS)).enhance(1.12); fore = Image.new('RGBA', (N, N)); fore.paste(h, (int(536 - 470 * K), int(506 - 478 * K)), h)
front = shade(fore, .75, 22, 8); front.alpha_composite(fore); full = back.copy(); full.alpha_composite(front)
def mask(n, r): m = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), r * n * 4, fill=255); return m.resize((n, n), Image.LANCZOS)
seen = full.crop((150, 150, 930, 930))  # what a phone shows of the big picture
def save(im, path, **k): os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, **k)
one = Image.new('RGBA', (N, N)); m = wheel.resize((640, 640), Image.LANCZOS); g = np.asarray(m.convert('L')).astype(float); a = np.asarray(m.getchannel('A')).astype(float) * np.clip((g - 40) / 60, 0, 1); q = Image.fromarray(np.dstack([np.full((640, 640, 3), 255), a]).astype('uint8'), 'RGBA'); one.paste(q, (220, 220), q)
for name, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    d = f'{RES}/mipmap-{name}'; b = int(108 * k); s = int(48 * k)
    save(back.convert('RGB').resize((b, b), Image.LANCZOS), f'{d}/ic_launcher_background.webp', quality=92); save(front.resize((b, b), Image.LANCZOS), f'{d}/ic_launcher_foreground.webp', quality=94); save(one.resize((b, b), Image.LANCZOS), f'{d}/ic_launcher_monochrome.webp', lossless=True)
    for n, r in (('ic_launcher', .2), ('ic_launcher_round', .5)): i = seen.resize((s, s), Image.LANCZOS); i.putalpha(mask(s, r)); save(i, f'{d}/{n}.webp', lossless=True)
    p = Image.new('RGBA', (int(288 * k),) * 2); i = seen.resize((int(168 * k),) * 2, Image.LANCZOS); i.putalpha(mask(i.width, .5)); p.paste(i, (int(60 * k),) * 2, i); save(p, f'{RES}/drawable-{name}/splash.webp', quality=92)
save(seen.convert('RGB').resize((512, 512), Image.LANCZOS), f'{R}/store/icon-512.png')
i = seen.resize((192, 192), Image.LANCZOS); i.putalpha(mask(192, .2)); save(i, f'{ART}/icon.webp', quality=90)
t = Image.open(f'{ART}/load.webp').convert('RGB'); t = t.resize((1024, 576), Image.LANCZOS).crop((0, 50, 1024, 550)).convert('RGBA'); logo = Image.open(f'{ART}/logo-en.webp').convert('RGBA'); l = logo.resize((470, int(470 * logo.height / logo.width)), Image.LANCZOS); t.alpha_composite(l, (44, 60)); save(t.convert('RGB'), f'{R}/store/feature-1024x500.png')
sheet = Image.new('RGB', (1240, 560), (238, 238, 240)); x = 20
for n, r in ((300, .5), (300, .24), (96, .5), (48, .24)): i = seen.resize((n, n), Image.LANCZOS); i.putalpha(mask(n, r)); sheet.paste(i, (x, 20), i); x += n + 20
z = Image.new('RGBA', (300, 300), (60, 76, 110, 255)); z.alpha_composite(one.crop((150, 150, 930, 930)).resize((300, 300), Image.LANCZOS)); z.putalpha(mask(300, .5)); sheet.paste(z, (x, 20), z); sheet.paste(t.convert('RGB').resize((450, 220)), (20, 330)); save(sheet, os.environ.get('SHEET', '/tmp/sheet.png'))
