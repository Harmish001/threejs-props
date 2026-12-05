#!/usr/bin/env python3
"""Render a contact sheet PNG per prop into previews/ using headless Chromium (software WebGL).
Usage: python3 tools/render_previews.py [prop ...]
Needs: pip install playwright && playwright install chromium"""
import http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
httpd = socketserver.TCPServer(("127.0.0.1", 0), Quiet)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

manifest = json.loads((ROOT / "manifest.json").read_text())
wanted = sys.argv[1:] or list(manifest["props"])
(ROOT / "previews").mkdir(exist_ok=True)
CW, CH = 340, 300
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    for pid in wanted:
        info = manifest["props"][pid]
        rows, cols = len(info["variants"]), 5
        pg = b.new_page(viewport={"width": CW * cols, "height": CH * rows})
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"http://127.0.0.1:{port}/preview/?mode=film&prop={pid}&cw={CW}&ch={CH}")
        pg.wait_for_function("window.__ready === true", timeout=120000)
        pg.screenshot(path=str(ROOT / "previews" / f"{pid}.png"))
        print(pid, "ok", ("ERRORS: " + "; ".join(errs[:3])) if errs else "")
        pg.close()
    b.close()
