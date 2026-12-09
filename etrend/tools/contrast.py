#!/usr/bin/env python3
"""WCAG-kontrasztellenőrzés a design-tokenekre (src/css/00-tokens.css). Kimenet: Markdown tábla."""
import re, sys
css = open(__file__.replace('tools/contrast.py', 'src/css/00-tokens.css')).read()
def block(sel):
    m = re.search(re.escape(sel) + r"\s*\{(.*?)\n\}", css, re.S); return dict(re.findall(r"--([\w-]+):\s*(#[0-9a-fA-F]{6})", m.group(1)))
light, dark = block(':root'), block("html[data-theme='dark']")
dark = {**light, **dark}
def lum(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
def cr(a, b):
    x, y = sorted([lum(a), lum(b)], reverse=True); return (x + .05) / (y + .05)
pairs = [('ink', 'bg', 4.5), ('ink', 'surface', 4.5), ('ink-2', 'surface', 4.5), ('muted', 'bg', 4.5), ('muted', 'surface', 4.5), ('muted', 'surface-2', 4.5),
 ('on-accent', 'accent-strong', 4.5), ('accent-ink', 'bg', 4.5), ('accent-ink', 'surface', 4.5), ('on-primary', 'primary', 4.5),
 ('success', 'success-soft', 4.5), ('warning', 'warning-soft', 4.5), ('error', 'error-soft', 4.5), ('info', 'info-soft', 4.5),
 ('protein', 'surface', 3), ('carb', 'surface', 3), ('fat', 'surface', 3), ('hydration', 'surface', 3), ('inventory', 'surface', 3), ('budget', 'surface', 3),
 ('field-line', 'surface', 3), ('focus', 'bg', 3), ('gold-ink', 'gold-soft', 4.5)]
bad = 0
print('| Pár | Elvárt | Világos | Noir |\n|---|---|---|---|')
for f, b, need in pairs:
    r = []
    for t in (light, dark):
        v = cr(t[f], t[b]); ok = v >= need; bad += not ok; r.append(f"{v:.2f} {'✓' if ok else '✗'}")
    print(f"| {f} / {b} | {need}:1 | {r[0]} | {r[1]} |")
sys.exit(1 if bad else 0)
