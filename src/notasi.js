export function parseNot(src) {
  const s = String(src || '').replace(/\?/g, '');
  const toks = [];
  let leg = 0, legId = 0, curLeg = null, legFirst = false;
  let br = 0, brId = 0, curBr = null;
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '(') { leg++; if (leg === 1) curLeg = ++legId; legFirst = true; i++; continue; }
    if (c === ')') { leg = Math.max(0, leg - 1); if (leg === 0) curLeg = null; i++; continue; }
    if (c === '[') { br++; if (br === 1) curBr = ++brId; i++; continue; }
    if (c === ']') { br = Math.max(0, br - 1); if (br === 0) curBr = null; i++; continue; }
    if (c === ':' && s[i + 1] === '|') { toks.push({ t: 'bar', k: ':|' }); i += 2; continue; }
    if (c === '|') {
      if (s[i + 1] === '|') { toks.push({ t: 'bar', k: '||' }); i += 2; continue; }
      if (s[i + 1] === ':') { toks.push({ t: 'bar', k: '|:' }); i += 2; continue; }
      toks.push({ t: 'bar', k: '|' }); i++; continue;
    }
    if (c === '.') { toks.push({ t: 'hold', br: curBr, leg: curLeg }); i++; continue; }
    if (c >= '0' && c <= '7') {
      let oct = 0, acc = '', j = i + 1;
      while (j < s.length && (s[j] === ',' || s[j] === "'" || s[j] === '#')) {
        if (s[j] === ',') oct--; else if (s[j] === "'") oct++; else acc = '#';
        j++;
      }
      const tok = { t: c === '0' ? 'rest' : 'note', d: c, oct, acc, br: curBr, leg: curLeg, syl: false };
      if (tok.t === 'note' && (!curLeg || legFirst)) { tok.syl = true; legFirst = false; }
      toks.push(tok);
      i = j; continue;
    }
    i++;
  }
  return toks;
}

export function splitSyl(line) {
  const out = [];
  for (const w of String(line || '').trim().split(/\s+/)) {
    if (!w) continue;
    const parts = w.split('-').filter(Boolean);
    parts.forEach((p, k) => out.push(k < parts.length - 1 ? p + '-' : p));
  }
  return out;
}

export function pasangLirik(notStr, baris) {
  const toks = parseNot(notStr).map(t => ({ ...t }));
  const syl = splitSyl(baris);
  const slot = toks.filter(t => t.syl);
  slot.forEach((t, k) => { if (k < syl.length) t.lirik = syl[k]; });
  if (syl.length > slot.length && slot.length) {
    const last = slot[slot.length - 1];
    last.lirik = [last.lirik, ...syl.slice(slot.length)].join(' ');
  }
  return { toks, selisih: syl.length - slot.length };
}

export function ringkasAyat(list, strip = '-') {

  const a = [...new Set(list)].sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i < a.length;) {
    let j = i;
    while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
    if (j - i >= 2) out.push(`${a[i]}${strip}${a[j]}`); else for (let k = i; k <= j; k++) out.push(String(a[k]));
    i = j + 1;
  }
  return out.join(', ');
}

export const BUKU = {
  be: { nama: 'Buku Ende', singkat: 'BE' },
  bn: { nama: 'Buku Nyanyian', singkat: 'BN' },
  kj: { nama: 'Kidung Jemaat', singkat: 'KJ' },
  skm: { nama: 'Sekolah Minggu', singkat: 'BESM' },
};
export const kunci = it => `${it.buku || 'be'}:${it.no}`;

export function gabungData(notangka, buku) {
  const notMap = new Map((notangka || []).map(l => [String(l.no), l]));
  const out = [];
  for (const [b, arr] of Object.entries(buku || {})) {
    for (const l of arr) {
      const label = `${(BUKU[b] || { singkat: b.toUpperCase() }).singkat} ${l.no}`;
      const n = b === 'be' ? notMap.get(String(l.no)) : null;
      if (n) { out.push({ ...n, judul: n.judul || l.judul, buku: b, key: `${b}:${l.no}`, label, adaNot: true }); continue; }

      const isi = l.isi || [];
      const bait = isi.filter(x => x.tipe === 'bait');
      const ref = isi.filter(x => x.tipe !== 'bait');
      const pem = {};
      let ke = 0;
      isi.forEach(x => {
        if (x.tipe === 'bait') { ke = x.ke || ke + 1; pem[ke] = [...(x.lirik || [])]; }
        else if (ke && !(ref.length === 1 && bait.length > 1)) pem[ke].push(...(x.lirik || []));
      });
      if (ref.length === 1 && bait.length > 1) Object.keys(pem).forEach(k => pem[k].push(...(ref[0].lirik || [])));
      out.push({ no: l.no, judul: l.judul, buku: b, key: `${b}:${l.no}`, label, adaNot: false, pemenggalan: pem, frasa: [], pengecualian: [] });
    }
  }

  for (const n of notangka || []) if (!out.some(x => x.key === `be:${n.no}`)) out.push({ ...n, buku: 'be', key: `be:${n.no}`, label: `BE ${n.no}`, adaNot: true });
  return out;
}

export function teksJudul(lagu, ayatList, o) {
  const ayat = ringkasAyat(ayatList, o.stripAyat ?? '-');
  const lb = (o.labelBuku && o.labelBuku[lagu.buku]) || (BUKU[lagu.buku] || {}).singkat || '';
  return {
    baris1: String(o.formatJudul || '{buku} No.{no}:{ayat}').replace('{buku}', lb).replace('{no}', lagu.no).replace('{ayat}', ayat),
    baris2: ['modern', 'sampul', 'buku'].includes(o.gayaJudul) ? String(lagu.judul || '') : `\u201c${String(lagu.judul || '').toUpperCase()}\u201d`,
    buku: lb, no: lagu.no, ayat,
  };
}

export function buatSlides(dataByNo, playlist, o, gambar = {}) {
  const slides = [];
  for (const item of playlist) {
    const lagu = dataByNo.get(kunci(item));
    if (!lagu) continue;
    const bg = (gambar.lagu && gambar.lagu[kunci(item)]) || null;
    const ayatList = item.ayat.length ? item.ayat : Object.keys(lagu.pemenggalan || {}).map(Number);
    if (o.slideJudul) slides.push({ jenis: 'judul', pi: item._i, warna: item.warna || null, lagu, bg, judul: teksJudul(lagu, ayatList, o) });
    for (const a of ayatList) {
      if (item.jongjong && Number(item.jongjong) === a) slides.push({ jenis: 'jongjong', pi: item._i, warna: item.warna || null, lagu, bg });
      const lines = (lagu.pemenggalan || {})[String(a)] || [];
      const isi = lines.map((teks, idx) => {
        const b = idx + 1;
        const fr = (lagu.frasa || []).find(f => (f.baris_json || f.baris || []).includes(b));
        const exc = (lagu.pengecualian || []).find(p => Number(p.ayat) === Number(a) && Number(p.baris_json ?? p.baris) === b);
        const notStr = exc ? exc.not : fr ? fr.not : null;
        if (!notStr) return { teks, b, toks: null, selisih: 0 };
        const r = pasangLirik(notStr, teks);
        return { teks, b, ...r };
      });
      const per = Math.max(1, o.barisPerSlide || 1);
      for (let k = 0; k < isi.length; k += per) {
        slides.push({ jenis: 'baris', pi: item._i, warna: item.warna || null, lagu, bg, ayat: a, awalAyat: k === 0, totalAyat: Object.keys(lagu.pemenggalan || {}).length, baris: isi.slice(k, k + per) });
      }
    }
  }
  return slides;
}

function potongToks(toks) {
  const total = toks.filter(t => t.lirik).length;
  let best = -1, skor = Infinity, jalan = 0, prev = '';
  toks.forEach((t, i) => {
    if (t.lirik) { jalan++; prev = t.lirik; }
    const batas = t.t === 'bar' || (toks[i + 1] && toks[i + 1].lirik && /[,.;:?!]$/.test(prev));
    if (!batas || i === toks.length - 1 || jalan === 0 || jalan === total) return;
    const sk = Math.abs(jalan - total / 2) - (/[,.;:?!]$/.test(prev) ? 1.5 : 0);
    if (sk < skor) { skor = sk; best = i; }
  });
  if (best < 0) return null;
  return [toks.slice(0, best + 1), toks.slice(best + 1)];
}

export function pecahSlides(slides, muat) {
  const out = [];
  for (const sl of slides) {
    if (sl.jenis !== 'baris') { out.push(sl); continue; }
    const antre = [sl];
    let guard = 0;
    while (antre.length && guard++ < 200) {
      const x = antre.shift();
      if (muat(x)) { out.push(x); continue; }
      if (x.baris.length > 1) {

        let h = 1;
        while (h < x.baris.length - 1 && muat({ ...x, baris: x.baris.slice(0, h + 1) })) h++;
        antre.unshift({ ...x, baris: x.baris.slice(0, h) }, { ...x, awalAyat: false, baris: x.baris.slice(h), lanjutan: true });
        continue;
      }
      const b = x.baris[0];
      const pot = b && b.toks ? potongToks(b.toks) : null;
      if (!pot) { out.push(x); continue; }
      antre.unshift({ ...x, baris: [{ ...b, toks: pot[0] }] }, { ...x, awalAyat: false, baris: [{ ...b, toks: pot[1], selisih: 0 }], lanjutan: true });
    }
  }
  return out;
}
