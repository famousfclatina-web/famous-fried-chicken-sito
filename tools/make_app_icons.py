"""Icone della webapp (app/icons/): mascotte su fondo rosso Famous, con bordo crema e ombra blu "adesivo".

Uso: python3 tools/make_app_icons.py [percorso/mascotte.png]
Di default legge la mascotte scontornata della Famous Card (../FAMOUS CARD/brand/source/mascot.png).
"""
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'FAMOUS CARD' / 'brand' / 'source' / 'mascot.png'
OUT = ROOT / 'app' / 'icons'

RED = (170, 25, 30, 255)     # --red
CREAM = (255, 251, 243, 255)  # --cream
NAVY = (41, 36, 88, 255)      # --navy
SIZE = 1024                   # si disegna grande, poi si riduce


def silhouette(alpha, color):
    layer = Image.new('RGBA', alpha.size, color)
    layer.putalpha(alpha)
    return layer


def build(scale_of_canvas):
    mascot = Image.open(SRC).convert('RGBA')
    mascot = mascot.crop(mascot.getbbox())
    box = int(SIZE * scale_of_canvas)
    mascot.thumbnail((box, box), Image.LANCZOS)

    pad = 80
    w, h = mascot.size
    alpha = Image.new('L', (w + 2 * pad, h + 2 * pad), 0)
    alpha.paste(mascot.getchannel('A'), (pad, pad))
    outline = alpha.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(1.2))

    canvas = Image.new('RGBA', (SIZE, SIZE), RED)
    x = (SIZE - outline.width) // 2 - 10
    y = (SIZE - outline.height) // 2 - 6
    shadow = 26
    canvas.alpha_composite(silhouette(outline, NAVY), (x + shadow, y + shadow))
    canvas.alpha_composite(silhouette(outline, CREAM), (x, y))
    canvas.alpha_composite(mascot, (x + pad, y + pad))
    return canvas.convert('RGB')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    full = build(0.70)        # icona normale
    safe = build(0.56)        # "maskable": Android può ritagliarla a cerchio
    full.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-512.png', optimize=True)
    full.resize((192, 192), Image.LANCZOS).save(OUT / 'icon-192.png', optimize=True)
    full.resize((180, 180), Image.LANCZOS).save(OUT / 'apple-touch-icon.png', optimize=True)
    safe.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png', optimize=True)
    print('Icone salvate in', OUT)


if __name__ == '__main__':
    main()
