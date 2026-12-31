#!/usr/bin/env python3
"""اختبار وحدة لحقل صورة الغلاف i في السكرابر (من غير إنترنت، بفيكستشرز صغيرة): python3 -I tests/test_cover_scraper.py"""
import os, sys, importlib.util
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("sb", os.path.join(ROOT, "scraper", "scrape_books.py"))
sb = importlib.util.module_from_spec(spec); spec.loader.exec_module(sb)
sb.STORE_HOST["shop"] = "shop.example.com"; sb.STORE_HOST["wp"] = "wp.example.com"
fails = []
def ok(c, m):
    if not c: fails.append(m)
U = "https://shop.example.com/products/a"
def r(img, store="shop"): return sb.rec(store, "كتاب", U if store == "shop" else "https://wp.example.com/a", 50, img=img)
ok(r("https://cdn.shopify.com/s/files/1/0/a.jpg")["i"].startswith("https://cdn.shopify.com"), "shopify cdn مقبول")
ok(r("https://shop.example.com/wp-content/uploads/a.jpg")["i"], "نفس دومين المتجر مقبول")
ok(r("https://img.shop.example.com/a.jpg")["i"], "سب دومين المتجر مقبول")
ok(r("//cdn.shopify.com/a.jpg")["i"] == "https://cdn.shopify.com/a.jpg", "// بيتحوّل لـhttps")
for bad in ("javascript:alert(1)", "data:image/png;base64,AAAA", "http://shop.example.com/a.jpg", "https://evil.com/a.jpg",
            "https://shop.example.com/" + "a" * 300, "https://shop.example.com/a b.jpg", "https://shop.example.com/a\".jpg", "", None):
    ok("i" not in r(bad), f"مرفوض: {str(bad)[:30]}")
ok("i" not in sb.rec("shop", "كتاب", U, 50), "من غير صورة: مفيش i")
ok(r({"url": "https://cdn.shopify.com/x.jpg"})["i"].endswith("x.jpg") and r(["https://cdn.shopify.com/y.jpg", "z"])["i"].endswith("y.jpg"), "JSON-LD image: dict و list")
# صفحة منتج: JSON-LD و og:image
st = {"id": "shop", "base": "https://shop.example.com"}
ld = '<html><head><script type="application/ld+json">{"@type":"Product","name":"ك","image":["https://cdn.shopify.com/ld.jpg"],"offers":{"price":"10","availability":"InStock"}}</script></head><body></body></html>'
x = sb.parse_product(st, U, ld); ok(x and x.get("i") == "https://cdn.shopify.com/ld.jpg", "JSON-LD image بيتلقط")
og = '<html><head><meta property="og:title" content="ك"><meta property="product:price:amount" content="10"><meta property="og:image" content="https://shop.example.com/og.jpg"></head><body><h1>ك</h1></body></html>'
x = sb.parse_product(st, U, og); ok(x and x.get("i") == "https://shop.example.com/og.jpg", "og:image بيتلقط")
x = sb.parse_product(st, U, og.replace("https://shop.example.com/og.jpg", "javascript:1")); ok(x and "i" not in x, "og:image مش آمن بيتشال")
# split_books: تقصير المسار وحد الحجم
import json, subprocess, tempfile
with tempfile.TemporaryDirectory() as t:
    books = [{"t": f"كتاب {n}", "a": "", "pub": "", "s": "shop", "p": 10 + n % 7, "o": None, "st": True, "u": f"https://shop.example.com/p/{n}", "c": "EGP",
              "i": f"https://shop.example.com/wp-content/uploads/{(n * 2654435761) % 10**9:09d}.jpg"} for n in range(3000)]
    books[0]["i"] = "https://cdn.shopify.com/s/files/1/x.jpg"
    json.dump({"generated": "x", "stores": [{"id": "shop", "base": "https://shop.example.com"}], "books": books}, open(t + "/books.json", "w"))
    subprocess.run([sys.executable, "-I", os.path.join(ROOT, "scraper", "split_books.py"), t + "/books.json"], check=True, capture_output=True)
    out = json.load(open(t + "/books/shop.json")); withi = [b for b in out if "i" in b]
    ok(len(withi) > 0 and all(b["i"].startswith("/wp-content/") or b["i"].startswith("https://cdn.shopify.com") for b in withi), "المسار اتقصّر لنسبي")
    ok(len(withi) < len(out), "عدد الصور محدود بميزانية الحجم")
print("\n".join("FAIL " + f for f in fails) or "OK cover scraper tests")
sys.exit(1 if fails else 0)
