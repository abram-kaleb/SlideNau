import PptxGenJS from 'pptxgenjs';
import { tataSlide, titikGradien } from './layout.js';

function kanvas(W, H) {
  const pw = 1920, ph = Math.round((1920 * H) / W);
  const c = document.createElement('canvas');
  c.width = pw; c.height = ph;
  return c;
}

function gambarGradien(W, H, o) {
  const c = kanvas(W, H), g = c.getContext('2d');
  const p = titikGradien(c.width, c.height, o.sudutGradien);
  const lg = g.createLinearGradient(p.x1, p.y1, p.x2, p.y2);
  lg.addColorStop(0, o.warnaBg1);
  lg.addColorStop(1, o.warnaBg2);
  g.fillStyle = lg;
  g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

function muatGambar(src) {
  return new Promise((ok, gagal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = gagal; im.src = src; });
}
async function gambarCover(src, W, H, gelap = 0) {
  const im = await muatGambar(src);
  const c = kanvas(W, H), g = c.getContext('2d');
  const sk = Math.max(c.width / im.width, c.height / im.height);
  const w = im.width * sk, h = im.height * sk;
  g.drawImage(im, (c.width - w) / 2, (c.height - h) / 2, w, h);
  if (gelap > 0) { g.fillStyle = `rgba(0,0,0,${gelap / 100})`; g.fillRect(0, 0, c.width, c.height); }
  return c.toDataURL('image/jpeg', 0.88);
}

function opsiTeks(e) {
  const t = {
    x: e.x, y: e.y, w: e.w, h: e.h, fontFace: e.font, fontSize: Math.round(e.size * 10) / 10,
    color: e.color, bold: !!e.bold, align: e.align, valign: 'middle', margin: 0, wrap: false, fit: 'none',
  };
  if (e.underline) t.underline = { style: 'sng' };
  if (e.spasi) t.charSpacing = e.spasi;
  if (e.miring) t.italic = true;
  if (e.garis) {
    if (e.garis.tepi) t.outline = { size: e.garis.size, color: e.garis.color };
    t.glow = { size: Math.max(4, Math.round(e.size * 0.22)), opacity: e.garis.tepi ? 0.6 : 0.45, color: e.garis.color };
  }
  return t;
}

export async function buatPptx(slides, o, W, H) {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'NOTANGKA', width: W, height: H });
  pptx.layout = 'NOTANGKA';
  pptx.title = 'Buku Ende';

  const latarCache = new Map();
  const latarUntuk = x => {
    const kunci = `${x.jenisBg}|${x.warnaBg1}|${x.warnaBg2}|${x.sudutGradien}`;
    if (!latarCache.has(kunci)) latarCache.set(kunci, x.jenisBg === 'gradien' ? { data: gambarGradien(W, H, x) } : { color: x.warnaBg1.replace('#', '') });
    return latarCache.get(kunci);
  };
  const cache = new Map();
  for (const sl of slides) {
    const s = pptx.addSlide();
    if (sl.bg) {
      const gelap = (sl.warna ? { ...o, ...sl.warna } : o).gelapGbr || 0, kc = `${gelap}|${sl.bg}`;
      if (!cache.has(kc)) cache.set(kc, await gambarCover(sl.bg, W, H, gelap));
      s.background = { data: cache.get(kc) };
    } else s.background = latarUntuk(sl.warna ? { ...o, ...sl.warna } : o);
    const { els } = tataSlide(sl, sl.warna ? { ...o, ...sl.warna } : o, W, H);
    for (const e of els) {
      if (e.k === 'text') s.addText(e.text, opsiTeks(e));
      else if (e.k === 'pill') {

        s.addShape(pptx.ShapeType.roundRect, { x: e.x, y: e.y, w: e.w, h: e.h, rectRadius: e.h / 2,
          ...(e.tepi ? { fill: { type: 'none' }, line: { color: e.color, width: e.tepi } } : { fill: { color: e.color }, line: { type: 'none' } }) });
      } else if (e.k === 'rect') {
        s.addShape(pptx.ShapeType.rect, { x: e.x, y: e.y, w: e.w, h: e.h, fill: { color: e.color, transparency: Math.round((1 - e.alpha) * 100) }, line: { type: 'none' } });
      } else if (e.k === 'tri') {
        s.addShape(pptx.ShapeType.rtTriangle, { x: e.x, y: e.y, w: e.w, h: e.h, flipV: true, fill: { color: e.color }, line: { type: 'none' } });
      } else if (e.k === 'dot') {
        s.addShape(pptx.ShapeType.ellipse, { x: e.cx - e.r, y: e.cy - e.r, w: e.r * 2, h: e.r * 2, fill: { color: e.color }, line: { type: 'none' } });
      } else if (e.k === 'line') {
        const x = Math.min(e.x1, e.x2), y = Math.min(e.y1, e.y2);
        const flipV = (e.x2 - e.x1) * (e.y2 - e.y1) < 0;
        s.addShape(pptx.ShapeType.line, { x, y, w: Math.abs(e.x2 - e.x1), h: Math.abs(e.y2 - e.y1), flipV, line: { color: e.color, width: e.wpt } });
      } else if (e.k === 'arc') {
        s.addShape(pptx.ShapeType.arc, { x: e.x1, y: e.yb - e.h, w: e.x2 - e.x1, h: e.h * 2, angleRange: [180, 0], line: { color: e.color, width: e.wpt } });
      }
    }
  }
  return pptx.write({ outputType: 'blob' });
}
