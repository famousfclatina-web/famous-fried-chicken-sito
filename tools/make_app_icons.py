"""Icone della webapp (app/icons/): solo la mascotte sul rosso della brand identity (#AA191E).

Uso: python3 tools/make_app_icons.py [percorso/mascotte.png]
Di default legge la mascotte scontornata della Famous Card (../FAMOUS CARD/brand/source/mascot.png).
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'FAMOUS CARD' / 'brand' / 'source' / 'mascot.png'
OUT = ROOT / 'app' / 'icons'

RED = (170, 25, 30, 255)     # --red
SIZE = 1024                   # si disegna grande, poi si riduce


def build(scale_of_canvas):
    """Solo la mascotte, centrata sul rosso della brand identity: niente bordo né ombra."""
    mascot = Image.open(SRC).convert('RGBA')
    mascot = mascot.crop(mascot.getbbox())
    box = int(SIZE * scale_of_canvas)
    mascot.thumbnail((box, box), Image.LANCZOS)
    canvas = Image.new('RGBA', (SIZE, SIZE), RED)
    canvas.alpha_composite(mascot, ((SIZE - mascot.width) // 2, (SIZE - mascot.height) // 2))
    return canvas.convert('RGB')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    full = build(0.74)        # icona normale
    safe = build(0.56)        # "maskable": Android può ritagliarla a cerchio
    full.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-512.png', optimize=True)
    full.resize((192, 192), Image.LANCZOS).save(OUT / 'icon-192.png', optimize=True)
    full.resize((180, 180), Image.LANCZOS).save(OUT / 'apple-touch-icon-red.png', optimize=True)
    safe.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png', optimize=True)
    print('Icone salvate in', OUT)


if __name__ == '__main__':
    main()
