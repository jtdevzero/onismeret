#!/usr/bin/env python3
"""SPARHELT arculati elemek generálása (logó, ikonok). Futtatás: python3 etrend/tools/make-brand.py <manrope-latin-wght-normal.woff2>
A wordmark a Manrope (OFL) ExtraBold vágásából készül kontúrokká alakítva, az „A” betű egyedi: kereszt nélküli
főzőlap-tető, alatta a parázs. A márkajel a sparhelt (régi főzőlap) körgyűrűje és az S-lángforma."""
import sys, pathlib, io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = pathlib.Path(__file__).resolve().parent.parent
font = TTFont(sys.argv[1])
font = instancer.instantiateVariableFont(font, {'wght': 800})
gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font['head'].unitsPerEm
INK = '#18251F'; CREAM = '#FAF9F6'; EMBER = '#D85D39'; EMBER_DARK = '#FF8055'; GOLD = '#E9B96E'

def word(text, size, track):
    x = 0; parts = []; marks = []
    s = size / upm
    for ch in text:
        g = cmap[ord(ch)]
        adv = gs[g].width
        if ch == 'A':
            # egyedi „A”: két szár (Λ), kereszt nélkül; a parázs külön kör
            w = adv * s; stem = 0.205 * size; top = 0.72 * size; 
            pts = [(0, 0), (stem * 1.05, 0), (w / 2, top - stem * 1.25), (w - stem * 1.05, 0), (w, 0), (w / 2 + stem * 0.55, top), (w / 2 - stem * 0.55, top)]
            d = 'M%.1f %.1f' % (x + pts[0][0], -pts[0][1]) + ''.join(' L%.1f %.1f' % (x + px, -py) for px, py in pts[1:]) + 'Z'
            parts.append(d); marks.append((x + w / 2, -top * 0.27, stem * 0.36))
        else:
            pen = SVGPathPen(gs)
            gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, 0)))
            parts.append(pen.getCommands())
        x += adv * s + track
    return ' '.join(parts), marks, x - track

SIZE = 100
d, marks, width = word('SPARHELT', SIZE, 6)
cap = font['OS/2'].sCapHeight * SIZE / upm
H = cap + 16; PADX = 4

def wordmark(ink, ember, bg=None):
    dots = ''.join('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (mx + PADX, my + cap + 8, mr * 1.0, ember) for mx, my, mr in marks)
    rect = '<rect width="100%%" height="100%%" fill="%s"/>' % bg if bg else ''
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.0f %.0f" role="img" aria-label="SPARHELT">%s'
            '<g transform="translate(%d %.1f)"><path fill="%s" d="%s"/>%s</g></svg>') % (
        width + PADX * 2, H, rect, PADX, cap + 8, ink, d, dots.replace('cy="%.1f"' % 0, 'cy="0"')) if False else (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.0f %.0f" role="img" aria-label="SPARHELT">%s<g transform="translate(%d %.1f)"><path fill="%s" d="%s"/>%s</g></svg>\n' % (
            width + PADX * 2, H, rect, PADX, cap + 8, ink, d,
            ''.join('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (mx, my, mr, ember) for mx, my, mr in marks)))

# márkajel: főzőlap-gyűrű + S-láng, 512 rácson
def mark(ring, flame, spark, bg=None, scale=1.0, radius=112):
    body = ('<circle cx="256" cy="256" r="150" fill="none" stroke="%s" stroke-width="22" stroke-dasharray="760 183" stroke-dashoffset="-96" stroke-linecap="round"/>'
            '<path d="M322 196C322 160 290 144 256 144S190 168 190 204c0 76 132 52 132 124 0 38-32 58-66 58s-70-22-70-64" fill="none" stroke="%s" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>'
            '<circle cx="368" cy="144" r="22" fill="%s"/>') % (ring, flame, spark)
    g = '<g transform="translate(256 256) scale(%s) translate(-256 -256)">%s</g>' % (scale, body)
    r = '<rect width="512" height="512" rx="%d" fill="%s"/>' % (radius, bg) if bg else ''
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="SPARHELT">%s%s</svg>\n' % (r, g)

out = HERE / 'icons'
(out / 'logo-mark.svg').write_text(mark(GOLD, CREAM, EMBER, INK))
(out / 'icon.svg').write_text(mark(GOLD, CREAM, EMBER, INK))
(out / 'icon-maskable.svg').write_text(mark(GOLD, CREAM, EMBER, INK, 0.72, 0))
(out / 'logo-mark-light.svg').write_text(mark(GOLD, INK, EMBER))      # világos felületre, háttér nélkül
(out / 'logo-mark-dark.svg').write_text(mark(GOLD, CREAM, EMBER_DARK))  # sötét felületre
(out / 'logo-wordmark-light.svg').write_text(wordmark(INK, EMBER))
(out / 'logo-wordmark-dark.svg').write_text(wordmark(CREAM, EMBER_DARK))
print('kész', width, H)
