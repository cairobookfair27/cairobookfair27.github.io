#!/usr/bin/env python3
"""بيولّد qr.svg: كود QR للينك الموقع، ملف ثابت من غير أي مكتبة جافاسكريبت ولا خدمة برا (الخصوصية).
بيحتاج مكتبة reportlab وقت التوليد بس (pip install reportlab)، والموقع نفسه مابيستخدمهاش.
    python tools/build_qr.py [اللينك]"""
import os, sys
from reportlab.graphics.barcode import qrencoder
URL = sys.argv[1] if len(sys.argv) > 1 else "https://cairobookfair27.github.io/"
q = qrencoder.QRCode(None, qrencoder.QRErrorCorrectLevel.Q)
q.addData(URL); q.make()
n, quiet, cell = q.getModuleCount(), 4, 10
size = (n + 2 * quiet) * cell
rects = "".join(f'M{(c + quiet) * cell} {(r + quiet) * cell}h{cell}v{cell}h-{cell}z' for r in range(n) for c in range(n) if q.isDark(r, c))
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}" role="img" aria-label="كود QR يفتح {URL}">'
       f'<title>كود QR: {URL}</title><rect width="100%" height="100%" fill="#fff"/><path d="{rects}" fill="#000"/></svg>')
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "qr.svg")
open(out, "w", encoding="utf-8").write(svg); print("اتكتب", out, f"({n}×{n} وحدة)", URL)
