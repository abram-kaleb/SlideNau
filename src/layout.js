import { BUKU } from './notasi.js';

const _m = Object.values(import.meta.glob('./metrikFont.json', { eager: true }))[0];
const METRIK = _m ? (_m.default || _m) : null;
const IDX = METRIK ? new Map(Array.from(METRIK.chars).map((c, i) => [c, i])) : null;

let ctx = null;
const cache = new Map();
function ukurKanvas(teks, font, bold) {
  if (!ctx) ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${bold ? '700 ' : ''}100px "${font}", Arial, sans-serif`;
  return ctx.measureText(teks).width;
}
export function ukurTeks(teks, font, pt, bold) {
  const key = `${font}|${bold ? 1 : 0}|${teks}`;
  let w100 = cache.get(key);
  if (w100 == null) {
    const m = METRIK && METRIK.font[font];
    if (m) {
      const lebar = m[bold ? 'b' : 'n'];
      let w = 0, sisa = '';
      for (const c of String(teks)) { const i = IDX.get(c); if (i == null) sisa += c; else w += lebar[i]; }
      w100 = (w / METRIK.satuan) * 100 + (sisa ? ukurKanvas(sisa, font, bold) : 0);
    } else w100 = ukurKanvas(teks, font, bold);
    cache.set(key, w100);
  }
  return (w100 / 100) * (pt / 72);
}

const adaCache = new Map();
export function fontAda(font, bold) {
  const key = `${font}|${bold ? 1 : 0}`;
  if (!adaCache.has(key)) {
    if (!ctx) ctx = document.createElement('canvas').getContext('2d');
    const w = f => { ctx.font = `${bold ? '700 ' : ''}100px ${f}`; return ctx.measureText('mmmmmmmmmmlliWWQ@#0123').width; };
    adaCache.set(key, ['monospace', 'serif', 'sans-serif'].some(f => Math.abs(w(`"${font}", ${f}`) - w(f)) > 0.05));
  }
  return adaCache.get(key);
}

const hx = c => String(c || '#000000').replace('#', '');

function layBaris(br, o, s, availW) {
  const n = (o.ukuranNot * s) / 72;
  const l = (o.ukuranLirik * s) / 72;
  const gereja = o.mode === 'gereja';
  const fL = [o.fontLirik, o.ukuranLirik * s, o.lirikTebal];
  const cols = br.toks.map(t => {
    if (gereja) {

      if (t.t === 'bar') return { t, w: n * 0.75 };
      return { t, w: t.t === 'hold' ? n * 0.7 : n * 0.95 };
    }
    if (t.t === 'bar') return { t, w: t.k === '|' ? n * 0.55 : n * 0.85 };
    const base = n * 0.85;
    const sw = t.lirik && o.tampilLirik ? ukurTeks(t.lirik, ...fL) + l * 0.45 : 0;
    return { t, w: Math.max(base, sw) };
  });

  const seg = [];
  let cur = [], prev = '';

  for (const c of cols) {
    const awalKata = c.t.lirik && prev && !prev.endsWith('-') && cur.some(x => x.t.t !== 'bar');
    if (gereja && awalKata) {
      const frasa = /[,.;:?!]$/.test(prev);
      seg.push(cur); cur = []; if (frasa) cur.frasa = true;
    }

    if (!gereja && awalKata && /[,.;:?!]$/.test(prev)) { seg.push(cur); cur = []; cur.frasa = true; }
    if (c.t.lirik) prev = c.t.lirik;
    cur.push(c);
    if (!gereja && c.t.t === 'bar') { seg.push(cur); cur = []; if (/[,.;:?!]$/.test(prev)) cur.frasa = true; }
  }
  if (cur.length) seg.push(cur);

  const teksLirik = cs => {
    let out = '';
    for (const c of cs) {
      const t = c.t.lirik;
      if (!t) continue;
      if (out.endsWith('-')) out = out.slice(0, -1) + t; else out += (out ? ' ' : '') + t;
    }
    return out;
  };

  const sejajar = gereja && o.sejajar && o.tampilLirik;
  const alignRow = cs => {
    const spW = ukurTeks(' ', ...fL) * 1.1;
    const groups = [];
    let g = { cols: [] }, prevDash = false;
    for (const c of cs) {
      if (c.t.lirik && !prevDash && g.cols.some(x => x.t.lirik)) { groups.push(g); g = { cols: [] }; }
      g.cols.push(c);
      if (c.t.lirik) prevDash = c.t.lirik.endsWith('-');
    }
    groups.push(g);
    const pos = [], kata = [];
    let x = 0, k = 0;
    groups.forEach((gr, gi) => {
      let cursor = x, wordX = null, teks = '';
      for (const c of gr.cols) {
        if (c.t.lirik) {
          const last = gi === groups.length - 1 && c === gr.cols.filter(z => z.t.lirik).slice(-1)[0];
          const sy = c.t.lirik.endsWith('-') && !last ? c.t.lirik.slice(0, -1) : c.t.lirik;
          if (wordX == null) wordX = cursor;
          const s0 = wordX + ukurTeks(teks, ...fL);
          const cx = s0 + ukurTeks(sy, ...fL) / 2;
          const nx = Math.max(cursor, cx - c.w / 2);
          pos[k] = nx; cursor = nx + c.w;
          teks += sy;
        } else { pos[k] = cursor; cursor += c.w; }
        k++;
      }
      if (wordX != null) kata.push({ x: wordX, teks });
      const akhirKata = wordX != null ? wordX + ukurTeks(teks, ...fL) + spW : 0;
      x = Math.max(cursor, akhirKata);
    });
    const lastK = kata[kata.length - 1];
    const w = Math.max(pos.length ? pos[pos.length - 1] + cs[cs.length - 1].w : 0, lastK ? lastK.x + ukurTeks(lastK.teks, ...fL) : 0);
    return { pos, kata, w };
  };
  const lebarRow = cs => {
    if (sejajar) return alignRow(cs).w;
    const nw = cs.reduce((a, c) => a + c.w, 0);
    return gereja && o.tampilLirik ? Math.max(nw, ukurTeks(teksLirik(cs), ...fL)) : nw;
  };
  const susun = (segs, lebar) => {
    const rows = [];
    let row = [];
    const push = () => { if (row.length) rows.push({ cols: row, w: lebarRow(row) }); row = []; };
    for (const sg of segs) {
      if (lebarRow([...row, ...sg]) <= lebar + 1e-9) { row.push(...sg); continue; }
      if (lebarRow(sg) <= lebar) { push(); row.push(...sg); continue; }
      for (const c of sg) { if (row.length && lebarRow([...row, c]) > lebar) push(); row.push(c); }
    }
    push();
    return rows;
  };

  const susunRata = segs => {
    let r = susun(segs, availW);
    if (r.length > 1) {
      const total = r.reduce((a, x) => a + x.w, 0);
      for (let lebar = total / r.length; lebar < availW; lebar += n * 0.25) {
        const coba = susun(segs, lebar);
        if (coba.length <= r.length) { r = coba; break; }
      }
    }
    return r;
  };

  const grup = [];
  for (const sg of seg) {
    if (!grup.length || ((!gereja || o.pecahFrasa) && sg.frasa)) grup.push([]);
    grup[grup.length - 1].push(sg);
  }

  let rows = gereja ? grup.flatMap(susunRata) : grup.filter(g => g.length).flatMap(g => { const cs = g.flat(), w = lebarRow(cs); return w <= availW + 1e-6 ? [{ cols: cs, w }] : susunRata(g); });

  const below = n * (gereja ? 0.14 : 0.1);
  const atas = n * 0.32;
  const tinggiL = l * 0.96;
  if (gereja) rows.forEach(r => { r.lirik = teksLirik(r.cols); if (sejajar) { r.al = alignRow(r.cols); r.w = r.al.w; } });
  const rowH = atas + n + below + (o.tampilLirik ? tinggiL : 0);
  const gap = n * (gereja ? 0.12 : 0.55);

  rows.forEach((r, i) => {
    const legs = new Map();
    r.cols.forEach(c => { if (c.t.leg && c.t.t !== 'rest') legs.set(c.t.leg, (legs.get(c.t.leg) || 0) + 1); });
    r.ekstra = i > 0 && [...legs.values()].some(v => v > 1) ? n * 0.3 : 0;
  });
  const ekstraTotal = rows.reduce((a, r) => a + (r.ekstra || 0), 0);
  return { rows, n, l, rowH, gap, below, atas, tinggiL, gereja, h: rows.length * rowH + Math.max(0, rows.length - 1) * gap + ekstraTotal, maxW: Math.max(0, ...rows.map(r => r.w)) };
}

function gambarBaris(L, o, x0W, top, els) {
  const { n, l, rowH, gap, below, atas: tA, tinggiL, gereja } = L;
  const cN = hx(o.warnaNot), cL = hx(o.warnaLirik);
  const lw = Math.max(1, o.ukuranNot * o._s * (o.notTebal ? 0.085 : 0.05));
  const r = n * (o.notTebal ? 0.085 : 0.07), sp = n * 0.22;
  let yJalan = top;
  L.rows.forEach((row, ri) => {
    const y0 = yJalan + (row.ekstra || 0);
    yJalan = y0 + rowH + gap;
    const cy = y0 + tA + n * 0.5;
    const ly = y0 + tA + n + below;

    const xRow = o.rata === 'kiri' ? o._mx : o.rata === 'blok' ? o._mx + (o._blokX || 0) : (x0W - row.w) / 2 + o._mx;
    let x = xRow;
    if (row.al) {
      for (const kt of row.al.kata) els.push({ k: 'text', x: xRow + kt.x, y: ly, w: ukurTeks(kt.teks, o.fontLirik, o.ukuranLirik * o._s, o.lirikTebal) + l, h: tinggiL, text: kt.teks, align: 'left', ...gayaTeks(o, cL, o.ukuranLirik * o._s) });
    } else if (gereja && row.lirik && o.tampilLirik) {
      els.push({ k: 'text', x: xRow, y: ly, w: Math.max(row.w, 0.5) + l, h: tinggiL, text: row.lirik, align: 'left', ...gayaTeks(o, cL, o.ukuranLirik * o._s) });
    }
    const legs = new Map(), brs = new Map();
    row.cols.forEach(({ t, w }, ci) => {
      if (row.al) x = xRow + row.al.pos[ci];
      const cx = x + w / 2;
      if (t.t === 'bar') {
        const y1 = cy - n * 0.42, y2 = cy + n * 0.42;
        const first = ci === 0;
        if (t.k === '|' && !first) els.push({ k: 'line', x1: cx, y1, x2: cx, y2, wpt: lw, color: cN });
        if (t.k === '||') {
          els.push({ k: 'line', x1: cx - n * 0.13, y1, x2: cx - n * 0.13, y2, wpt: lw, color: cN });
          els.push({ k: 'line', x1: cx + n * 0.07, y1, x2: cx + n * 0.07, y2, wpt: lw * 2, color: cN });
        }
        if (t.k === ':|' || t.k === '|:') {
          const lx = t.k === ':|' ? cx + n * 0.12 : cx - n * 0.12;
          const dx = t.k === ':|' ? cx - n * 0.12 : cx + n * 0.12;
          els.push({ k: 'line', x1: lx, y1, x2: lx, y2, wpt: lw * 1.6, color: cN });
          els.push({ k: 'dot', cx: dx, cy: cy - n * 0.15, r, color: cN });
          els.push({ k: 'dot', cx: dx, cy: cy + n * 0.15, r, color: cN });
        }
      } else {
        const sym = t.t === 'hold' ? '.' : t.d;
        els.push({ k: 'text', x: cx - n, y: cy - n * 0.6, w: n * 2, h: n * 1.2, text: sym, font: o.fontNot, size: o.ukuranNot * o._s, color: cN, bold: o.notTebal, align: 'center' });
        if (t.t === 'note') {

          const atas = cy - n * 0.5 - (t.br ? n * 0.2 : r * 0.6);
          for (let k = 1; k <= t.oct; k++) els.push({ k: 'dot', cx, cy: atas - (k - 1) * sp, r, color: cN });
          for (let k = 1; k <= -t.oct; k++) els.push({ k: 'dot', cx, cy: cy + n * 0.56 + r + (k - 1) * sp, r, color: cN });
          if (t.acc === '#') els.push({ k: 'line', x1: cx - n * 0.2, y1: cy + n * 0.3, x2: cx + n * 0.2, y2: cy - n * 0.3, wpt: lw, color: cN });
        }
        if (t.leg && t.t !== 'rest') {
          const g = legs.get(t.leg) || { x1: cx, x2: cx, oct: 0, cnt: 0 };
          g.x2 = cx; g.cnt++; g.top = Math.max(g.top || 0, (t.br ? n * 0.2 : 0) + Math.max(0, t.oct || 0) * sp); legs.set(t.leg, g);
        }
        if (t.br) {
          const g = brs.get(t.br) || { x1: x + w * 0.12, x2: x + w * 0.88 };
          g.x2 = x + w - w * 0.12; brs.set(t.br, g);
        }
        if (t.lirik && o.tampilLirik && !gereja) {
          els.push({ k: 'text', x: cx - 3, y: ly, w: 6, h: l * 1.3, text: t.lirik, align: 'center', ...gayaTeks(o, cL, o.ukuranLirik * o._s) });
        }
      }
      x += w;
    });
    for (const g of brs.values()) els.push({ k: 'line', x1: g.x1, y1: cy - n * 0.5, x2: g.x2, y2: cy - n * 0.5, wpt: lw, color: cN });
    for (const g of legs.values()) {
      if (g.cnt < 2 || g.x2 - g.x1 < n * 0.2) continue;
      const yb = cy - n * 0.6 - (g.top || 0);
      els.push({ k: 'arc', x1: g.x1 - n * 0.05, x2: g.x2 + n * 0.05, yb, h: n * 0.28, wpt: lw, color: cN });
    }
  });
}

export function bungkusRata(teks, font, pt, bold, w) {
  const awal = bungkusTeks(teks, font, pt, bold, w);
  if (awal.length < 2) return awal;
  const total = ukurTeks(String(teks), font, pt, bold);
  for (let lw = total / awal.length; lw < w; lw += w * 0.02) {
    const coba = bungkusTeks(teks, font, pt, bold, lw);
    if (coba.length <= awal.length) return coba;
  }
  return awal;
}

export function bungkusTeks(teks, font, pt, bold, w) {
  const out = [];
  let cur = '';
  for (const kata of String(teks).split(/\s+/).filter(Boolean)) {
    const coba = cur ? cur + ' ' + kata : kata;
    if (cur && ukurTeks(coba, font, pt, bold) > w) { out.push(cur); cur = kata; } else cur = coba;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}

function terang(hex) {
  const h = hx(hex).padEnd(6, '0');
  const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.4;
}

function lumi(hex) {
  const h = hx(hex).padEnd(6, '0');
  const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const kontrasW = (a, b) => { const [x, y] = [lumi(a), lumi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function garisOtomatis(warna, size, tepi, pilihan) {
  const c = pilihan && kontrasW(pilihan, warna) >= 2.5 ? hx(pilihan).toUpperCase() : terang(warna) ? '000000' : 'FFFFFF';
  return { color: c, size: Math.max(0.5, size * 0.02), glow: true, tepi: !!tepi };
}
function gayaTeks(o, warna, size, extra = {}) {
  return { font: o.fontLirik, size, color: warna, bold: o.lirikTebal, garis: garisOtomatis(warna, size, o.ibadah === 'streaming', o.warnaGlow), ...extra };
}

function blokParagraf(paragraf, o, W, H, mx, my, els, ukuranAwal) {
  const pad = 0;
  const availW = W - 2 * mx - 2 * pad, availH = H - 2 * my - 2 * pad;
  let s = 1, baris, lh, tinggi;
  for (let k = 0; k < 16; k++) {
    baris = [];
    paragraf.forEach(p => {
      const sz = p.size * s;
      bungkusRata(p.text, p.font || o.fontLirik, sz, p.bold ?? o.lirikTebal, availW).forEach(t => baris.push({ ...p, text: t, size: sz }));
    });
    lh = b => (b.size / 72) * 1.18;
    tinggi = baris.reduce((a, b) => a + lh(b), 0);
    break;
    s *= 0.93;
  }
  const atas = o.posisiTeks === 'atas';
  let y = atas ? my + pad : my + pad + Math.max(0, (availH - tinggi) / 2);
  if (false) {
    els.push({ k: 'rect', x: mx, y: y - pad, w: W - 2 * mx, h: tinggi + 2 * pad, color: hx(o.warnaKotak), alpha: (o.opasitasKotak ?? 30) / 100 });
  }
  for (const b of baris) {
    const h = lh(b);
    els.push({ k: 'text', x: mx + pad, y, w: availW, h, text: b.text, align: o.rataBlok || 'center', ...gayaTeks(o, b.color, b.size, { underline: !!b.underline, bold: b.bold ?? o.lirikTebal, ...(b.font ? { font: b.font } : {}) }) });
    y += h;
  }
  return { s, muat: tinggi <= availH + 1e-6 };
}

export const MAKS_BARIS_OPTIMAL = 4;
export function tataSlide(slide, o, W, H) {

  if (slide.jenis === 'jongjong' && slide.lagu && slide.lagu.buku === 'be') {
    const ganti = m => (m === m.toUpperCase() ? 'JONGJONG' : 'Jongjong');
    const asal = o.teksJongjong || 'Jemaat berdiri';
    o = { ...o, teksJongjong: /berdiri/i.test(asal) ? asal.replace(/jemaat\s+berdiri|berdiri/i, ganti) : 'Jongjong' };
  }
  const els = [];
  const m = (o.margin ?? 6) / 100, mx = Math.min(W, H) * m, my = H * m;
  const cL = hx(o.warnaLirik);
  if (slide.jenis === 'baris' && slide.awalAyat && o.tandaAyat && o.gayaTanda !== 'footer') {
    const th = H * 0.072;
    els.push({ k: 'tri', x: 0, y: 0, w: th * 1.3, h: th, color: hx(o.warnaTanda || '#00B0F0') });
  }

  const fsz = o.ukuranFooter || 14;

  const ftr = 0;
  if (o.tampilFooter && slide.jenis === 'baris' && slide.awalAyat) {
    const teks = String(slide.ayat);
    const tw = ukurTeks(teks, o.fontLirik, fsz, true);
    const ph = (fsz / 72) * 1.7, pw = Math.max(ph * 1.6, tw + ph * 1.1);
    const x = W - mx - pw, y = my * 0.6;
    els.push({ k: 'pill', x, y, w: pw, h: ph, color: hx(o.warnaAksen || '#f4c56a') });
    els.push({ k: 'text', x, y, w: pw, h: ph, text: teks, font: o.fontLirik, size: fsz, bold: true, align: 'center',
      color: hx(o.warnaTeksAksen || '#10202c') });
  }

  if ((slide.jenis === 'judul' || slide.jenis === 'jongjong') && o.gayaJudul === 'buku') {
    const ts = o.ukuranJudul, fJ = o.fontJudul || o.fontLirik;
    const cA = hx(o.warnaAksen || '#f4c56a'), cJ = o.warnaJudul ? hx(o.warnaJudul) : cL;
    const x = mx * 2, lw = W - 2 * x;
    if (slide.jenis === 'jongjong') {
      const sz = ts * 0.75, h = (sz / 72) * 1.3;
      els.push({ k: 'text', x, y: (H - h) / 2, w: lw, h, text: String(o.teksJongjong || '').toUpperCase(), font: fJ, size: sz, color: cJ, bold: true, align: 'center', spasi: sz * 0.1, garis: garisOtomatis(cJ, sz, false, o.warnaGlow) });
      return { els, s: 1, muat: true };
    }
    const j = slide.judul, lg = slide.lagu;
    const szJ = ts, szAy = ts * 0.7;
    const barisJ = bungkusRata(String(j.baris2 || '').toUpperCase(), fJ, szJ, true, lw);
    const lhJ = (szJ / 72) * 1.12, hAy = (szAy / 72) * 1.7;
    const ayTeks = `${(BUKU[lg.buku] || {}).nama || ''} No. ${lg.no}${j.ayat ? ` : ${j.ayat}` : ''}`.trim();
    const gap = (ts / 72) * 0.35;

    const chip = [lg.logu != null && lg.logu !== '' ? `BL ${lg.logu}` : '', lg.nada_dasar ? `Do = ${lg.nada_dasar}` : '', lg.birama || ''].filter(Boolean);
    const szC = ts * 0.42, hC = (szC / 72) * 1.6, jarakC = (szC / 72) * 0.6, fC = o.fontLirik;
    const wC = chip.map(t => ukurTeks(t, fC, szC, true) + hC * 0.9);

    const tinggi = (ayTeks ? hAy + gap : 0) + barisJ.length * lhJ + (chip.length ? gap + hC : 0);
    let y = Math.max(my, (H - tinggi) / 2);
    if (ayTeks) {

      const fP = o.fontLirik, wP = ukurTeks(ayTeks, fP, szAy, true) + hAy * 1.1;
      els.push({ k: 'pill', x: (W - wP) / 2, y, w: wP, h: hAy, color: cA });
      els.push({ k: 'text', x: (W - wP) / 2, y, w: wP, h: hAy, text: ayTeks, font: fP, size: szAy, bold: true, align: 'center', color: hx(o.warnaTeksAksen || '#10202c') });
      y += hAy + gap;
    }
    barisJ.forEach(t => { els.push({ k: 'text', x, y, w: lw, h: lhJ, text: t, font: fJ, size: szJ, color: cJ, bold: true, align: 'center', garis: garisOtomatis(cJ, szJ, false, o.warnaGlow) }); y += lhJ; });
    if (chip.length) {
      y += gap;
      let cx = (W - (wC.reduce((a, b) => a + b, 0) + jarakC * (chip.length - 1))) / 2;
      chip.forEach((t, i) => {
        els.push({ k: 'pill', x: cx, y, w: wC[i], h: hC, color: cA, tepi: Math.max(1.5, szC * 0.08) });
        els.push({ k: 'text', x: cx, y, w: wC[i], h: hC, text: t, font: fC, size: szC, bold: true, align: 'center', color: cA });
        cx += wC[i] + jarakC;
      });
    }
    return { els, s: 1, muat: true };
  }

  if (slide.jenis === 'judul' && o.gayaJudul === 'sampul') {
    const j = slide.judul, lg = slide.lagu;
    const ts = o.ukuranJudul, fJ = o.fontJudul || o.fontLirik;
    const cA = hx(o.warnaAksen || '#f4c56a'), cJ = o.warnaJudul ? hx(o.warnaJudul) : cL, cM = hx(o.warnaFooter || o.warnaHeader || o.warnaLirik);
    const lw = W - 2 * mx * 2;
    const szLbl = ts * 0.38, szNo = ts * 2.6, szJ = ts * 0.8, szAy = ts * 0.36, szMeta = ts * 0.3;
    const lbl = String(j.buku || '').toUpperCase();
    const barisJ = bungkusRata(j.baris2, fJ, szJ, true, lw);
    const hLbl = (szLbl / 72) * 1.3, hNo = (szNo / 72) * 1.02, lhJ = (szJ / 72) * 1.15;
    const ayTeks = j.ayat ? `Ayat ${j.ayat}` : '';
    const hAy = (szAy / 72) * 1.8, wAy = ayTeks ? ukurTeks(ayTeks, fJ, szAy, true) + hAy * 1.2 : 0;
    const metaTeks = [lg.nada_dasar && `Do = ${lg.nada_dasar}`, lg.birama].filter(Boolean).join('   ·   ');
    const hMeta = metaTeks ? (szMeta / 72) * 1.4 : 0;
    const gap = (ts / 72) * 0.3;
    const tinggi = hLbl + hNo + gap + barisJ.length * lhJ + (ayTeks ? gap * 1.3 + hAy : 0) + (metaTeks ? gap * 0.8 + hMeta : 0);
    let y = Math.max(my, (H - tinggi) / 2);
    const x = (W - lw) / 2;
    els.push({ k: 'text', x, y, w: lw, h: hLbl, text: lbl, font: fJ, size: szLbl, color: cA, bold: true, align: 'center', spasi: szLbl * 0.25, garis: garisOtomatis(cA, szLbl, false, o.warnaGlow) });
    y += hLbl;
    els.push({ k: 'text', x, y, w: lw, h: hNo, text: String(j.no), font: fJ, size: szNo, color: cJ, bold: true, align: 'center', garis: garisOtomatis(cJ, szNo, false, o.warnaGlow) });
    y += hNo + gap;
    barisJ.forEach(t => { els.push({ k: 'text', x, y, w: lw, h: lhJ, text: t, font: fJ, size: szJ, color: cJ, bold: true, align: 'center', garis: garisOtomatis(cJ, szJ, false, o.warnaGlow) }); y += lhJ; });
    if (ayTeks) {
      y += gap * 1.3;
      els.push({ k: 'pill', x: (W - wAy) / 2, y, w: wAy, h: hAy, color: cA });
      els.push({ k: 'text', x: (W - wAy) / 2, y, w: wAy, h: hAy, text: ayTeks, font: fJ, size: szAy, bold: true, align: 'center', color: hx(o.warnaTeksAksen || '#10202c') });
      y += hAy;
    }
    if (metaTeks) { y += gap * 0.8; els.push({ k: 'text', x, y, w: lw, h: hMeta, text: metaTeks, font: fJ, size: szMeta, color: cM, bold: false, align: 'center' }); }
    return { els, s: 1, muat: true };
  }
  if (slide.jenis === 'jongjong' && o.gayaJudul === 'sampul') {
    const ts = o.ukuranJudul * 0.85, fJ = o.fontJudul || o.fontLirik;
    const h = (ts / 72) * 1.3, y = (H - h) / 2;
    els.push({ k: 'text', x: mx, y, w: W - 2 * mx, h, text: o.teksJongjong, font: fJ, size: ts, color: cL, bold: true, align: 'center', garis: garisOtomatis(cL, ts, false, o.warnaGlow) });
    return { els, s: 1, muat: true };
  }
  if (slide.jenis === 'judul' && o.gayaJudul === 'modern') {
    const j = slide.judul, lg = slide.lagu;
    const ts = o.ukuranJudul, fJ = o.fontJudul || o.fontLirik;
    const lx = mx * 1.6, lw = W - lx - mx * 1.6;
    const baris = bungkusRata(j.baris2, fJ, ts, true, lw);
    const lhJ = (ts / 72) * 1.12, lbl = ts * 0.4, meta = ts * 0.34;
    const metaTeks = [lg.nada_dasar && `Do = ${lg.nada_dasar}`, lg.birama].filter(Boolean).join('   ·   ');
    const tinggi = (lbl / 72) * 1.3 + (ts / 72) * 0.35 + baris.length * lhJ + (ts / 72) * 0.45 + 0.07 + (metaTeks ? (ts / 72) * 0.4 + (meta / 72) * 1.3 : 0);
    let y = (H - tinggi) / 2;
    const cA = hx(o.warnaAksen || '#f4c56a');
    els.push({ k: 'text', x: lx, y, w: lw, h: (lbl / 72) * 1.3, text: j.baris1, font: fJ, size: lbl, color: cA, bold: true, align: 'left', garis: garisOtomatis(cA, lbl, false, o.warnaGlow) });
    y += (lbl / 72) * 1.3 + (ts / 72) * 0.35;
    baris.forEach(t => { const cJ = o.warnaJudul ? hx(o.warnaJudul) : cL; els.push({ k: 'text', x: lx, y, w: lw, h: lhJ, text: t, font: fJ, size: ts, color: cJ, bold: true, align: 'left', garis: garisOtomatis(cJ, ts, false, o.warnaGlow) }); y += lhJ; });
    y += (ts / 72) * 0.45;
    els.push({ k: 'rect', x: lx, y, w: Math.min(1.4, lw * 0.25), h: 0.07, color: cA, alpha: 1 });
    y += 0.07 + (ts / 72) * 0.4;
    if (metaTeks) els.push({ k: 'text', x: lx, y, w: lw, h: (meta / 72) * 1.3, text: metaTeks, font: fJ, size: meta, color: hx(o.warnaFooter || o.warnaHeader), bold: false, align: 'left' });
    return { els, s: 1, muat: true };
  }
  if (slide.jenis === 'jongjong' && o.gayaJudul === 'modern') {
    const ts = o.ukuranJudul * 0.8, fJ = o.fontJudul || o.fontLirik;
    const tw = ukurTeks(o.teksJongjong, fJ, ts, true);
    const h = (ts / 72) * 1.3, y = (H - h) / 2;
    els.push({ k: 'text', x: mx, y, w: W - 2 * mx, h, text: o.teksJongjong, font: fJ, size: ts, color: cL, bold: true, align: 'center', garis: garisOtomatis(cL, ts, false, o.warnaGlow) });
    els.push({ k: 'rect', x: (W - Math.min(tw, 1.4)) / 2, y: y + h + 0.12, w: Math.min(tw, 1.4), h: 0.07, color: hx(o.warnaAksen || '#f4c56a'), alpha: 1 });
    return { els, s: 1, muat: true };
  }
  if (slide.jenis === 'judul') {
    const j = slide.judul;
    const ul = o.garisBawahJudul || 'judul';
    blokParagraf([
      { text: j.baris1, size: o.ukuranJudul, color: o.warnaJudul ? hx(o.warnaJudul) : cL, underline: ul === 'semua', bold: true, font: o.fontJudul },
      { text: j.baris2, size: o.ukuranJudul, color: o.warnaJudul ? hx(o.warnaJudul) : cL, underline: ul !== 'tidak', bold: true, font: o.fontJudul },
    ], o, W, H, mx, my, els);
    return { els, s: 1, muat: true };
  }
  if (slide.jenis === 'jongjong') {
    blokParagraf([{ text: o.teksJongjong || '- - - jongjong - - -', size: o.ukuranJudul, color: cL, bold: true, font: o.fontJudul }], o, W, H, mx, my, els);
    return { els, s: 1, muat: true };
  }
  const hdr = o.tampilHeader ? (o.ukuranHeader / 72) * 1.6 : 0;
  const cH = hx(o.warnaHeader);
  if (hdr) {
    const lg = slide.lagu;
    els.push({ k: 'text', x: mx, y: my * 0.6, w: W * 0.7, h: hdr, text: `${lg.label || 'BE ' + lg.no} · ${lg.judul}`, font: o.fontLirik, size: o.ukuranHeader, color: cH, bold: true, align: 'left' });
    const kanan = [`Ayat ${slide.ayat}`, o.tampilNada && lg.nada_dasar ? `Do = ${lg.nada_dasar}` : '', o.tampilNada && lg.birama ? lg.birama : ''].filter(Boolean).join(' · ');
    els.push({ k: 'text', x: W * 0.55, y: my * 0.6, w: W * 0.45 - mx, h: hdr, text: kanan, font: o.fontLirik, size: o.ukuranHeader, color: cH, bold: false, align: 'right' });
  }
  const pakaiNot = o.tampilNot && slide.baris.some(b => b.toks);
  if (!pakaiNot) {
    const r = blokParagraf(slide.baris.map(b => ({ text: b.teks.replace(/\s*-\s*/g, ''), size: o.ukuranLirik, color: cL })), o, W, H - hdr - ftr, mx, my + hdr, els);
    return { els, s: r.s, muat: r.muat };
  }
  const availW = W - 2 * mx, top0 = my + hdr, availH = H - top0 - my - ftr;
  let s = 1, Ls, total, perlu = Infinity, perluTinggi = Infinity;

  if (o.mode !== 'gereja') {
    o = { ...o, rata: 'blok' };
    const lebar = Math.max(0, ...slide.baris.filter(br => br.toks).map(br => layBaris(br, o, 1, 1e6).maxW));
    perlu = lebar > 0 ? availW / lebar : Infinity;
    const N = o.ukuranNot / 72, Lz = o.tampilLirik ? o.ukuranLirik / 72 : 0;
    perluTinggi = availH / (4 * (N * 1.42 + Lz * 0.96) + 3 * N * 0.55 + N * 0.3);

    if (slide._skala) s = slide._skala;
    else if (lebar > availW) s = Math.max(0.6, perlu * 0.995);
  }
  for (let tries = 0; tries < 14; tries++) {
    Ls = slide.baris.map(br => {
      if (br.toks) return layBaris(br, o, s, o.mode !== 'gereja' ? availW * 1.01 : availW);
      const sz = o.ukuranLirik * s;
      const lines = bungkusRata(br.teks.replace(/\s*-\s*/g, ''), o.fontLirik, sz, o.lirikTebal, availW);
      return { plain: true, lines, sz, h: (sz / 72) * 1.2 * lines.length, maxW: availW };
    });
    const gapB = (o.ukuranNot * s / 72) * (o.mode === 'gereja' ? 0.12 : 0.55);
    total = Ls.reduce((a, L) => a + L.h, 0) + gapB * (Ls.length - 1);
    const fitW = Ls.every(L => L.plain || L.rows.every(r => r.w <= availW + 1e-6));
    break;
    s *= 0.92;
  }
  const lebarBlok = Math.max(0, ...Ls.filter(L => !L.plain).flatMap(L => L.rows.map(r => r.w)));
  o = { ...o, _s: s, _mx: mx, _blokX: Math.max(0, (availW - lebarBlok) / 2) };
  const gapB = (o.ukuranNot * s / 72) * (o.mode === 'gereja' ? 0.12 : 0.55);
  let y = top0 + (o.posisiTeks === 'atas' ? 0 : Math.max(0, (availH - total) / 2));
  Ls.forEach(L => {
    if (L.plain) {
      L.lines.forEach((t, k) => els.push({ k: 'text', x: mx, y: y + k * (L.sz / 72) * 1.2, w: availW, h: (L.sz / 72) * 1.2, text: t, align: o.rata === 'kiri' ? 'left' : 'center', ...gayaTeks(o, cL, L.sz) }));
    } else gambarBaris(L, o, availW, y, els);
    y += L.h + gapB;
  });
  const jmlBaris = Ls.reduce((a, L) => a + (L.plain ? L.lines.length : L.rows.length), 0);
  return { els, s, perlu, perluTinggi, muat: total <= availH + 1e-6 && (o.mode === 'gereja' || jmlBaris <= MAKS_BARIS_OPTIMAL) };
}

export function titikGradien(W, H, sudut) {
  const a = (sudut * Math.PI) / 180;
  const dx = Math.sin(a), dy = -Math.cos(a);
  const len = Math.abs(W * dx) + Math.abs(H * dy);
  const cx = W / 2, cy = H / 2;
  return { x1: cx - (dx * len) / 2, y1: cy - (dy * len) / 2, x2: cx + (dx * len) / 2, y2: cy + (dy * len) / 2 };
}
