#!/usr/bin/env python3
"""Aggiorna la griglia "Seguici sui social" con gli ultimi post Instagram.

Legge il feed JSON di Behold (collegato all'account @famousfriedchicken.it), scarica le anteprime
in assets/img/instagram/ come WebP e riscrive la lista tra i marcatori IG:START / IG:END di index.html.
Gira ogni ora nella stessa GitHub Action del menu. Se il feed non risponde, il sito resta com'è.

Post fissati: Instagram non passa al feed i post in collaborazione pubblicati da un ALTRO account
(es. Marinella con Famous come collaboratore). Quelli si aggiungono a mano in tools/instagram_fissati.json,
con la loro immagine in assets/img/instagram/fissati/: escono per primi, poi i post automatici fino a 6.

Uso: python3 tools/build_instagram.py [--feed URL]
"""
import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
PINNED_FILE = ROOT / "tools" / "instagram_fissati.json"
IMG_DIR = ROOT / "assets" / "img" / "instagram"
MAX_POSTS = 6  # il piano gratuito di Behold restituisce al massimo 6 post
IMG_WIDTH = 640
TIMEOUT_S = 30
ALLOWED_IMAGE_HOSTS = ("behold.pictures", "cdn2.behold.pictures")
# Riserva: le anteprime ufficiali di Instagram, se Behold rifiuta l'immagine (succede con errore 403)
FALLBACK_IMAGE_HOST_RE = re.compile(r"^[\w-]+\.(cdninstagram\.com|fbcdn\.net)$")
MARK_START = "<!-- IG:START -->"
MARK_END = "<!-- IG:END -->"
MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio",
          "agosto", "settembre", "ottobre", "novembre", "dicembre"]
PLAY_ICON = ('<span class="social-post__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22">'
             '<path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>')


def fail(message: str) -> None:
    print(f"Instagram: {message}", file=sys.stderr)
    sys.exit(1)


def fetch(url: str) -> bytes:
    if not url.startswith("https://"):
        fail(f"indirizzo non sicuro: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "famous-site-bot/1.0"})
    with urllib.request.urlopen(req, timeout=TIMEOUT_S) as resp:
        return resp.read()


def host_of(url: str) -> str:
    match = re.match(r"https://([^/]+)/", url)
    return match.group(1) if match else ""


def valid_post(post: dict) -> dict | None:
    """Tiene solo i campi che servono, dopo averli controllati."""
    post_id = str(post.get("id", ""))
    permalink = str(post.get("permalink", ""))
    if not post_id.isdigit() or not re.match(r"^https://www\.instagram\.com/(p|reel|tv)/[\w-]+/?$", permalink):
        return None
    if post.get("visibility", "visible") != "visible":
        return None
    sizes = post.get("sizes") or {}
    image = (sizes.get("medium") or sizes.get("large") or {}).get("mediaUrl", "")
    if host_of(image) not in ALLOWED_IMAGE_HOSTS:
        image = ""
    fallback = str(post.get("thumbnailUrl") or "") if post.get("mediaType") == "VIDEO" else str(post.get("mediaUrl") or "")
    if not FALLBACK_IMAGE_HOST_RE.match(host_of(fallback)):
        fallback = ""
    if not image and not fallback:
        return None
    try:
        when = datetime.strptime(str(post.get("timestamp", ""))[:10], "%Y-%m-%d")
    except ValueError:
        return None
    caption = str(post.get("prunedCaption") or post.get("caption") or "").strip()
    return {
        "id": post_id,
        "href": permalink,
        "image": image,
        "fallback": fallback,
        "is_video": post.get("mediaType") == "VIDEO",
        "date": f"{when.day} {MONTHS[when.month - 1]}",
        "caption": caption.splitlines()[0][:90] if caption else "",
    }


POST_LINK_RE = re.compile(r"^https://www\.instagram\.com/(?:[\w.]+/)?(p|reel|tv)/([\w-]+)/?$")


def load_pinned() -> list[dict]:
    """Post fissati a mano (le collaborazioni pubblicate da altri account). Le voci non valide vengono saltate."""
    if not PINNED_FILE.exists():
        return []
    try:
        entries = json.loads(PINNED_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError as err:
        print(f"Instagram: {PINNED_FILE.name} non è un JSON valido ({err}), ignoro i post fissati", file=sys.stderr)
        return []
    pinned = []
    for entry in entries if isinstance(entries, list) else []:
        link = str(entry.get("link", "")).strip()
        image = str(entry.get("immagine", "")).strip()
        match = POST_LINK_RE.match(link)
        if not match or not image.startswith("assets/img/instagram/fissati/") or not (ROOT / image).is_file():
            print(f"Instagram: post fissato saltato (link o immagine non validi): {link or entry}", file=sys.stderr)
            continue
        pinned.append({
            "code": match.group(2),
            "href": link,
            "image_path": image,
            "is_video": str(entry.get("tipo", "post")).lower() == "reel",
            "date": str(entry.get("data", "")).strip(),
            "caption": str(entry.get("testo", "")).strip()[:90],
        })
    return pinned


def code_of(link: str) -> str:
    match = POST_LINK_RE.match(link)
    return match.group(2) if match else link


def save_image(urls: list[str], post_id: str) -> str:
    """Scarica l'anteprima una sola volta (gli id dei post non cambiano): prima da Behold, poi da Instagram."""
    target = IMG_DIR / f"ig-{post_id}.webp"
    if target.exists():
        return target.name
    data = None
    for url in [u for u in urls if u]:
        try:
            data = fetch(url)
            break
        except Exception as err:  # immagine rifiutata o irraggiungibile: provo la successiva
            print(f"Instagram: immagine del post {post_id} non scaricata da {host_of(url)} ({err})", file=sys.stderr)
    if data is None:
        fail(f"nessuna immagine scaricabile per il post {post_id}")
    with tempfile.NamedTemporaryFile(suffix=".jpg") as tmp:
        tmp.write(data)
        tmp.flush()
        if shutil.which("cwebp") is None:
            fail("serve cwebp per convertire le immagini")
        subprocess.run(["cwebp", "-quiet", "-q", "80", "-resize", str(IMG_WIDTH), "0", tmp.name, "-o", str(target)], check=True)
    return target.name


def render_item(post: dict, image_src: str) -> str:
    kind = "Reel" if post["is_video"] else "Post"
    label = f"{kind} Instagram del {post['date']}" if post["date"] else f"{kind} Instagram"
    if post["caption"]:
        label += f": {post['caption']}"
    return (
        f'            <li><a class="social-post" href="{html.escape(post["href"])}" target="_blank" rel="noopener" '
        f'aria-label="{html.escape(label)}"><img src="{html.escape(image_src)}" alt="" width="640" height="640" '
        f'loading="lazy">{PLAY_ICON if post["is_video"] else ""}</a></li>'
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--feed", default=os.environ.get("INSTAGRAM_FEED_URL", ""))
    args = parser.parse_args()
    if not args.feed:
        fail("manca INSTAGRAM_FEED_URL (segreto di GitHub), la griglia resta com'è")

    try:
        feed = json.loads(fetch(args.feed))
    except Exception as err:  # rete o JSON non validi: non tocchiamo il sito
        fail(f"feed non leggibile ({err})")
    raw_posts = feed.get("posts") if isinstance(feed, dict) else None
    if not isinstance(raw_posts, list):
        fail("il feed non contiene una lista di post")
    pinned = load_pinned()[:MAX_POSTS]
    pinned_codes = {p["code"] for p in pinned}
    feed_posts = [p for p in (valid_post(x) for x in raw_posts if isinstance(x, dict)) if p and code_of(p["href"]) not in pinned_codes]
    posts = feed_posts[: MAX_POSTS - len(pinned)]
    if len(pinned) + len(posts) < 3:
        fail(f"troppo pochi post validi ({len(pinned) + len(posts)}), lascio la griglia com'è")

    IMG_DIR.mkdir(parents=True, exist_ok=True)
    items = [render_item(p, p["image_path"]) for p in pinned]
    items += [render_item(p, f"assets/img/instagram/{save_image([p['image'], p['fallback']], p['id'])}") for p in posts]

    page = INDEX.read_text(encoding="utf-8")
    start, end = page.find(MARK_START), page.find(MARK_END)
    if start < 0 or end < start:
        fail("marcatori IG:START / IG:END non trovati in index.html")
    block = MARK_START + "\n" + "\n".join(items) + "\n            "
    INDEX.write_text(page[:start] + block + page[end:], encoding="utf-8")

    keep = {f"ig-{p['id']}.webp" for p in posts}
    for old in IMG_DIR.glob("*.webp"):
        if old.name not in keep:
            old.unlink()
    print(f"Instagram: {len(pinned)} fissati + {len(posts)} dal feed")


if __name__ == "__main__":
    main()
