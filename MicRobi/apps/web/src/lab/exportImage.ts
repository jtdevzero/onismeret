/** Save the visible lab figures (canvas and SVG charts) as one PNG with a caption. Runs entirely in the browser. */
const resolveVars = (svg: string, root: HTMLElement): string => {
  const cs = getComputedStyle(root);
  return svg.replace(/var\((--[\w-]+)(?:,[^)]*)?\)/g, (_m, name: string) => cs.getPropertyValue(name).trim() || '#888');
};

function svgToImage(el: SVGSVGElement, w: number, h: number): Promise<HTMLImageElement> {
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  const color = getComputedStyle(el).color;
  clone.setAttribute('style', `color:${color};font-family:sans-serif`);
  const xml = resolveVars(new XMLSerializer().serializeToString(clone), document.documentElement);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('svg'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  });
}

export async function exportStage(stage: HTMLElement, title: string, footer: string): Promise<void> {
  const W = 640;
  const parts: { draw: (ctx: CanvasRenderingContext2D, y: number) => void; h: number }[] = [];
  for (const el of Array.from(stage.querySelectorAll('canvas, svg'))) {
    if (el.closest('svg') && el.tagName.toLowerCase() === 'svg' && el.parentElement?.closest('svg')) continue; // nested svg
    if (el.tagName.toLowerCase() === 'canvas') {
      const c = el as HTMLCanvasElement;
      const w = Math.min(W - 40, c.width);
      const h = Math.round((c.height * w) / c.width);
      parts.push({ h, draw: (ctx, y) => ctx.drawImage(c, (W - w) / 2, y, w, h) });
    } else {
      const s = el as SVGSVGElement;
      const vb = s.viewBox.baseVal;
      if (!vb || !vb.width) continue;
      const w = Math.min(W - 40, 560);
      const h = Math.round((vb.height * w) / vb.width);
      try {
        const img = await svgToImage(s, w, h);
        parts.push({ h, draw: (ctx, y) => ctx.drawImage(img, (W - w) / 2, y, w, h) });
      } catch { /* skip an element the browser cannot rasterise */ }
    }
  }
  if (!parts.length) return;
  const head = 48, foot = 36, gap = 12;
  const H = head + parts.reduce((a, p) => a + p.h + gap, 0) + foot;
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#10212b'; ctx.font = 'bold 20px sans-serif'; ctx.fillText(title.slice(0, 60), 20, 32);
  let y = head;
  for (const p of parts) { p.draw(ctx, y); y += p.h + gap; }
  ctx.fillStyle = '#4a5b66'; ctx.font = '12px sans-serif'; ctx.fillText(footer.slice(0, 90), 20, H - 14);
  const blob: Blob | null = await new Promise((r) => out.toBlob(r, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'microvita-lab.png'; a.click();
  URL.revokeObjectURL(url);
}
