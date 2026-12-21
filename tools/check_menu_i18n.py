#!/usr/bin/env python3
"""Elenca i testi del menu (da Qromo) che nella Famous App non hanno ancora la traduzione.

Controlla le descrizioni dei prodotti e le scelte "NO ..." (gli altri nomi sono quasi tutti
nomi propri o già in inglese). Le traduzioni stanno in app/menu-i18n.js e app/i18n.js.
Uso: python3 tools/check_menu_i18n.py   (in GitHub Actions stampa un avviso, non blocca niente)
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ("en", "es", "fr", "de")


def load_js_object(path, start_marker):
    text = path.read_text(encoding="utf-8")
    start = text.index("{", text.index(start_marker))
    return json.loads(text[start:text.rindex("}") + 1])


def main():
    menu = load_js_object(ROOT / "assets/js/menu-data.js", "window.FFC_MENU")
    menu_dict = load_js_object(ROOT / "app/menu-i18n.js", "window.FFC_MENU_I18N")
    app_text = (ROOT / "app/i18n.js").read_text(encoding="utf-8")
    needed = set()
    for cat in menu["categories"]:
        for item in cat["items"]:
            if item.get("description"):
                needed.add(item["description"])
            for group in item.get("options") or []:
                needed.update(c["name"] for c in group["choices"] if c["name"].upper().startswith("NO "))
    missing = sorted(t for t in needed
                     if any(t not in menu_dict.get(lang, {}) for lang in LANGS)
                     and json.dumps(t, ensure_ascii=False) not in app_text)
    if not missing:
        print("Menu: tutte le descrizioni sono tradotte.")
        return
    in_actions = os.environ.get("GITHUB_ACTIONS") == "true"
    print(("::warning::" if in_actions else "") + f"Menu: {len(missing)} testi da tradurre in app/menu-i18n.js")
    for t in missing:
        print("  -", t)


if __name__ == "__main__":
    main()
