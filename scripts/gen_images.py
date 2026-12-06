# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11"]
# ///
"""v3.J — generate site images from images/holidays.csv (imagemill-style).

For each row with publish=yes whose image is missing (or named via --redo):
  OpenAI image API → public/images/<name>.webp (page, 1200×800)
                   + public/images/og/<name>.jpg (og:image, 1200×630)
Both carry XMP: AI-generated (IPTC digitalSourceType trainedAlgorithmicMedia),
CC BY 4.0 licence, credit isitholiday.today. No visible watermark.

  uv run scripts/gen_images.py --env ~/work/projects/sites/portfolio/portfolio.env [--limit N] [--redo NAME.webp ...]
"""
from __future__ import annotations

import argparse
import base64
import csv
import io
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "images" / "holidays.csv"
OUT = ROOT / "public" / "images"
OG = OUT / "og"
STYLE = (
    " Editorial photograph, natural light, realistic, landscape orientation, shallow depth of field."
    " No people, no faces, no hands, no text, no letters, no numbers, no signs, no logos, no brands, no watermark."
)
SITE = "isitholiday.today"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"

XMP = """<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about=""
 xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
 xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
 xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"
 xmlns:dc="http://purl.org/dc/elements/1.1/"
 Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"
 photoshop:Credit="{site}"
 xmpRights:Marked="True"
 xmpRights:WebStatement="{license}">
<dc:description><rdf:Alt><rdf:li xml:lang="x-default">{alt}</rdf:li></rdf:Alt></dc:description>
<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">CC BY 4.0. Credit: {site} (https://{site}/). AI-generated image.</rdf:li></rdf:Alt></dc:rights>
</rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>"""


def load_env(path: Path) -> None:
    for line in path.read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def generate(prompt: str, model: str, quality: str) -> tuple[bytes, dict]:
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        sys.exit("✗ OPENAI_API_KEY not set — pass --env <file with OPENAI_API_KEY>")
    body = json.dumps({"model": model, "prompt": prompt + STYLE, "size": "1536x1024", "quality": quality, "n": 1})
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations",
        data=body.encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            data = json.load(r)
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:300]
        kind = "↷ transient" if e.code in (429, 500, 502, 503) else "✗"
        raise RuntimeError(f"{kind} HTTP {e.code}: {detail}") from e
    return base64.b64decode(data["data"][0]["b64_json"]), data.get("usage", {})


def cover(img: Image.Image, w: int, h: int) -> Image.Image:
    scale = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    left, top = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((left, top, left + w, top + h))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", type=Path, help="file with OPENAI_API_KEY=…")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--redo", nargs="*", default=[], help="filenames to regenerate")
    ap.add_argument("--model", default="gpt-image-2")
    ap.add_argument("--quality", default="medium")
    a = ap.parse_args()
    if a.env:
        load_env(a.env.expanduser())
    OG.mkdir(parents=True, exist_ok=True)

    rows = [r for r in csv.DictReader(CSV.open()) if r["publish"].strip().lower() == "yes"]
    done = 0
    for r in rows:
        name = r["filename"]
        webp, jpg = OUT / name, OG / name.replace(".webp", ".jpg")
        if webp.exists() and jpg.exists() and name not in a.redo:
            print(f"✓ {name} (exists)", flush=True)
            continue
        if a.limit and done >= a.limit:
            print(f"↷ {name} (over --limit)", flush=True)
            continue
        try:
            png, usage = generate(r["prompt"], a.model, a.quality)
        except RuntimeError as e:
            print(f"{e} — {name}", flush=True)
            continue
        img = Image.open(io.BytesIO(png)).convert("RGB")
        xmp = XMP.format(site=SITE, license=LICENSE, alt=r["alt_text"].replace("&", "&amp;").replace("<", "&lt;")).encode()
        cover(img, 1200, 800).save(webp, "WEBP", quality=80, method=6, xmp=xmp)
        cover(img, 1200, 630).save(jpg, "JPEG", quality=82, optimize=True, progressive=True, xmp=xmp)
        done += 1
        print(f"✓ {name} → {webp.stat().st_size // 1024} KB webp, {jpg.stat().st_size // 1024} KB jpg  usage={usage}", flush=True)


if __name__ == "__main__":
    main()
