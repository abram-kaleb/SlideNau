import React, { useEffect, useMemo, useRef, useState, useId } from 'react';
import { buatSlides, ringkasAyat, gabungData, BUKU, kunci, pecahSlides } from './notasi.js';
import { tataSlide, titikGradien, ukurTeks, fontAda } from './layout.js';
import { buatPptx } from './pptx.js';
import { laporUnduh } from './lapor.js';
import { kemas, bongkar, keBase64 } from './berkas.js';
import { PALET, KATEGORI_PALET } from './palet.js';
import { PALET_TEMA, NAMA_TEMA, buatPetaTema, angkaNo } from './temaLagu.js';

const LAYAR = {
  '16:9': { w: 13.333, h: 7.5, label: '16:9 · 1920×1080 (TV/proyektor modern)' },
  '4:3': { w: 10, h: 7.5, label: '4:3 · 1024×768 (proyektor lama)' },
  '16:10': { w: 12, h: 7.5, label: '16:10 · 1920×1200' },
  '21:9': { w: 17.5, h: 7.5, label: '21:9 · layar ultra lebar' },
  kustom: { label: 'Kustom (isi piksel)' },
};
const FONTS = ['Arial', 'Calibri', 'Segoe UI', 'Verdana', 'Tahoma', 'Amasis MT Pro Black', 'Book Antiqua', 'Trebuchet MS', 'Century Gothic', 'Georgia', 'Cambria', 'Times New Roman'];

const t = (nama, bg1, bg2, jenis, sudut, not, lirik, extra = {}) => ({
  nama, jenisBg: jenis, warnaBg1: bg1, warnaBg2: bg2, sudutGradien: sudut, warnaNot: not, warnaLirik: lirik,
  warnaJudul: '', warnaHeader: extra.redup || '#8a8a8a', warnaFooter: extra.redup || '#8a8a8a',
  warnaAksen: extra.aksen || not, warnaTeksAksen: extra.teksAksen || '#10202c', warnaGlow: '', palet: null, ...extra.lain,
});
const TEMA = [
  t('Biru malam', '#0d1f2d', '#1c3d54', 'gradien', 160, '#f4c56a', '#ffffff', { redup: '#8fa9bd', aksen: '#f4c56a' }),
  t('Langit', '#6d9ccc', '#ffffff', 'gradien', 180, '#000000', '#000000', { redup: '#3b4a5a', aksen: '#1f5fa8', teksAksen: '#ffffff' }),
  t('Krem', '#efe9df', '#ffffff', 'solid', 180, '#000000', '#000000', { redup: '#6b6257', aksen: '#8b5e34', teksAksen: '#ffffff' }),
  t('Putih', '#ffffff', '#e9eef2', 'solid', 180, '#c43e1c', '#111111', { redup: '#6b6b6b', aksen: '#c43e1c', teksAksen: '#ffffff' }),
  t('Gading biru', '#f7f5f2', '#ffffff', 'solid', 180, '#0070c0', '#000000', { redup: '#6b6b6b', aksen: '#0070c0', teksAksen: '#ffffff', lain: { warnaJudul: '#0070c0' } }),
  t('Hijau', '#0b3d2e', '#1f6b47', 'gradien', 135, '#ffd27a', '#ffffff', { redup: '#a9d1b8', aksen: '#ffd27a' }),
  t('Marun', '#3b0a0a', '#7f1d1d', 'gradien', 150, '#fde68a', '#ffffff', { redup: '#e8b4b4', aksen: '#fde68a' }),
  t('Hitam', '#000000', '#222222', 'solid', 180, '#ffd84d', '#ffffff', { redup: '#9a9a9a', aksen: '#ffd84d' }),
  t('Layar hijau', '#00ff00', '#00ff00', 'solid', 180, '#ffffff', '#ffffff', { redup: '#ffffff', aksen: '#ffffff' }),
];

const lum = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const kontras = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const jenuh = h => { const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
const temaDariPalet = (p, nama) => {
  const w = [0, 6, 12, 18].map(k => p.slice(k, k + 6));
  const urut = [...w].sort((a, b) => lum(a) - lum(b));
  const gelap = lum(urut[0]) < 0.12;
  const bg1 = gelap ? urut[0] : urut[3], bg2 = gelap ? urut[1] : urut[2];
  const bgDua = kontras(bg1, bg2) < 1.6;
  const kandidat = [...w, gelap ? 'ffffff' : '111111'];

  const darPalet = w.filter(c => kontras(c, bg1) >= 3.5 && (!bgDua || kontras(c, bg2) >= 3)).sort((a, b) => kontras(b, bg1) - kontras(a, bg1));
  const teks = darPalet[0] || (gelap ? 'ffffff' : '111111');

  const glow = [...w].filter(c => c !== teks).sort((a, b) => kontras(b, teks) - kontras(a, teks))[0];
  const not = kandidat.filter(c => c !== teks && kontras(c, bg1) >= 3.5 && (!bgDua || kontras(c, bg2) >= 3.5)).sort((a, b) => jenuh(b) - jenuh(a))[0] || teks;
  return t(nama, '#' + bg1, '#' + (bgDua ? bg2 : bg1), bgDua ? 'gradien' : 'solid', 160, '#' + not, '#' + teks,
    { redup: '#' + (kandidat.find(c => c !== teks && c !== not && kontras(c, bg1) >= 2.5) || teks), aksen: '#' + not, teksAksen: '#' + bg1, lain: { palet: w.map(c => '#' + c), warnaGlow: glow && kontras(glow, teks) >= 2.5 ? '#' + glow : '' } });
};

const TEMA_KODE = new Map();
const TEMA_KAT = Object.fromEntries(KATEGORI_PALET.map(([k]) => [k, (PALET[k] || []).map(kode => {
  if (!TEMA_KODE.has(kode)) TEMA_KODE.set(kode, temaDariPalet(kode, `Palet ${kode}`));
  return TEMA_KODE.get(kode);
})]));
const TEMA_HUNT = TEMA_KAT.populer;
const TEMA_KUNCI = ['jenisBg', 'warnaBg1', 'warnaNot', 'warnaLirik'];
const WARNA_KUNCI = ['jenisBg', 'warnaBg1', 'warnaBg2', 'sudutGradien', 'warnaNot', 'warnaLirik', 'warnaJudul', 'warnaHeader', 'warnaFooter', 'warnaAksen', 'warnaTeksAksen', 'warnaGlow', 'palet', 'gelapGbr'];

const TEKS_KUNCI = ['fontJudul', 'ukuranJudul', 'fontNot', 'ukuranNot', 'notTebal', 'fontLirik', 'ukuranLirik', 'lirikTebal'];
const ambilTeks = x => Object.fromEntries(TEKS_KUNCI.filter(k => k in x).map(k => [k, x[k]]));
const ambilWarna = x => Object.fromEntries(WARNA_KUNCI.filter(k => k in x).map(k => [k, x[k]]));

const DASAR = { otomatisKecil: false, gayaJudul: 'klasik', gayaTanda: 'segitiga', tampilFooter: false, mode: 'gereja', sejajar: true, pecahFrasa: true, tampilHeader: false, slideJudul: true, notTebal: true, lirikTebal: true, kotakTeks: false, garisTepi: false, tandaAyat: false, rataBlok: 'center' };
const GAYA = [
  { id: 'ibum', nama: 'Ibadah Umum', ket: 'Not angka dan lirik · 4:3', tema: 'Biru malam',
    set: { ...DASAR, layar: '4:3', tampilNot: true, tampilLirik: true, rata: 'kiri', margin: 3, posisiTeks: 'tengah', fontNot: 'Tahoma', fontLirik: 'Tahoma', fontJudul: 'Verdana', ukuranNot: 44, ukuranLirik: 54, ukuranJudul: 60, barisPerSlide: 99,
      tandaAyat: true, gayaTanda: 'footer', tampilFooter: true, ukuranFooter: 22, gayaJudul: 'buku',
      formatJudul: '{buku} {no}  ·  AYAT {ayat}', labelBuku: { be: 'BUKU ENDE', bn: 'BUKU NYANYIAN', kj: 'KIDUNG JEMAAT', skm: 'SEKOLAH MINGGU' }, stripAyat: '–', garisBawahJudul: 'tidak', teksJongjong: 'Jemaat berdiri' } },
  { id: 'ibsor', nama: 'Ibadah Sore', ket: 'Lirik saja · 4:3', tema: 'Krem',
    set: { ...DASAR, layar: '4:3', tampilNot: false, tampilLirik: true, rata: 'tengah', margin: 3, posisiTeks: 'tengah', fontLirik: 'Verdana', fontJudul: 'Verdana', ukuranLirik: 54, ukuranJudul: 50, barisPerSlide: 2,
      formatJudul: '{buku} No. {no} : {ayat}', labelBuku: { be: 'B.E. HKBP', bn: 'B.N. HKBP', kj: 'KJ', skm: 'BESM' }, stripAyat: ' - ', garisBawahJudul: 'semua', teksJongjong: '--- Jemaat Berdiri ---' } },
  { id: 'remaja', nama: 'Ibadah Remaja', ket: 'Lirik dalam kotak · 16:9', tema: 'Langit',
    set: { ...DASAR, layar: '16:9', tampilNot: false, tampilLirik: true, rata: 'tengah', margin: 3, posisiTeks: 'atas', fontLirik: 'Verdana', fontJudul: 'Verdana', ukuranLirik: 54, ukuranJudul: 54, barisPerSlide: 2,
      kotakTeks: true, warnaKotak: '#ffffff', opasitasKotak: 30,
      formatJudul: '{buku} No. {no} : {ayat}', labelBuku: { be: 'BE', bn: 'BN', kj: 'KJ', skm: 'BESM' }, stripAyat: '-', garisBawahJudul: 'judul', teksJongjong: '- - - Jemaat Berdiri - - -' } },
  { id: 'streaming', nama: 'Streaming', ket: 'Untuk layar hijau OBS · 16:9', tema: 'Layar hijau',
    set: { ...DASAR, layar: '16:9', tampilNot: false, tampilLirik: true, rata: 'tengah', margin: 3, posisiTeks: 'tengah', fontLirik: 'Amasis MT Pro Black', fontJudul: 'Amasis MT Pro Black', ukuranLirik: 40, ukuranJudul: 40, barisPerSlide: 1,
      garisTepi: true, warnaGarisTepi: '#000000',
      formatJudul: '{buku} No. {no} : {ayat}', labelBuku: { be: 'B.E. HKBP', bn: 'B.N. HKBP', kj: 'KJ', skm: 'BESM' }, stripAyat: ' – ', garisBawahJudul: 'tidak', teksJongjong: '- - - Jemaat Berdiri - - -' } },
  { id: 'skm', nama: 'Sekolah Minggu', ket: 'Huruf klasik · 4:3', tema: 'Gading biru',
    set: { ...DASAR, layar: '4:3', tampilNot: false, tampilLirik: true, rata: 'tengah', margin: 3, posisiTeks: 'tengah', fontLirik: 'Book Antiqua', fontJudul: 'Book Antiqua', ukuranLirik: 48, ukuranJudul: 48, barisPerSlide: 4, lirikTebal: false, notTebal: false,
      formatJudul: '{buku} No. {no} : {ayat}', labelBuku: { be: 'B.E.', bn: 'B.N.', kj: 'KJ', skm: 'BESM' }, stripAyat: '-', garisBawahJudul: 'tidak', teksJongjong: '- - - Berdiri - - -' } },
];
const temaNama = n => TEMA.find(x => x.nama === n) || TEMA[0];
const latarCss = x => ({ background: x.jenisBg === 'gradien' ? `linear-gradient(${x.sudutGradien}deg, ${x.warnaBg1}, ${x.warnaBg2})` : x.warnaBg1 });

const POLOS = { ...DASAR, layar: '16:9', tampilNot: false, tampilLirik: true, rata: 'tengah', margin: 3, posisiTeks: 'tengah', fontNot: 'Calibri', fontLirik: 'Calibri', fontJudul: 'Calibri', ukuranNot: 36, ukuranLirik: 40, ukuranJudul: 54, barisPerSlide: 2,
  lirikTebal: false, notTebal: false, formatJudul: '{buku} {no}', labelBuku: { be: 'Buku Ende', bn: 'Buku Nyanyian', kj: 'Kidung Jemaat', skm: 'Sekolah Minggu' }, stripAyat: '-', garisBawahJudul: 'tidak', teksJongjong: 'Jemaat berdiri',
  jenisBg: 'solid', warnaBg1: '#ffffff', warnaBg2: '#ffffff', sudutGradien: 180, warnaNot: '#000000', warnaLirik: '#000000', warnaJudul: '', warnaHeader: '#595959', warnaFooter: '#595959', warnaAksen: '#000000', warnaTeksAksen: '#ffffff' };
const OPSI_AWAL = {
  ...POLOS, ibadah: null, layarW: 1024, layarH: 768, ukuranHeader: 16, tampilNada: true, warnaKotak: '#ffffff', opasitasKotak: 30, warnaGarisTepi: '#000000', warnaTanda: '#00b0f0', versiJarak: 2, versiFormat: 4,
};

const OPSI_UMUM = { ...OPSI_AWAL, ...GAYA[0].set, ...ambilWarna(POLOS), warnaGlow: '', palet: null, ibadah: GAYA[0].id };

const kodePalet = w => (w && w.palet ? w.palet.join(' ') : '');
const campur = (a, b, f) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

const cukupKontras = (c, bg, tx, min) => { let x = c; for (let f = 0.1; f <= 1 && kontras(x, bg) < min; f += 0.1) x = campur(c, tx, f); return x; };
const temaManual = ([b1, b2, ak, tx], nama) => {
  const not = cukupKontras(ak, b2, 'ffffff', 4.5);
  return t(nama, '#' + b1, '#' + b2, 'gradien', 160, '#' + not, '#' + tx,
    { redup: '#' + not, aksen: '#' + not, teksAksen: '#' + b1, lain: { palet: [b1, b2, ak, tx].map(c => '#' + c), warnaGlow: '' } });
};
const TEMA_LAGU = Object.fromEntries(Object.entries(PALET_TEMA).map(([k, ps]) => [k, ps.map((p, i) => temaManual(p, `${NAMA_TEMA[k]} ${i + 1}`))]));

const GELAP_WARNA = [...new Set(Object.values(PALET).flat())].flatMap(kode => {
  const w = [0, 6, 12, 18].map(k => kode.slice(k, k + 6));
  const bg = w.filter(c => lum(c) >= 0.015 && lum(c) <= 0.1 && jenuh(c) >= 45).sort((a, b) => lum(a) - lum(b))[0];
  if (!bg) return [];
  const terang = [...w, 'ffffff'].filter(c => c !== bg);
  const teks = terang.filter(c => kontras(c, bg) >= 7).sort((a, b) => jenuh(a) - jenuh(b))[0] || 'ffffff';
  const not = terang.filter(c => c !== teks && kontras(c, bg) >= 4.5).sort((a, b) => jenuh(b) - jenuh(a))[0] || teks;
  return [t(`Gelap ${kode}`, '#' + bg, '#' + bg, 'solid', 160, '#' + not, '#' + teks,
    { redup: '#' + not, aksen: '#' + not, teksAksen: '#' + bg, lain: { palet: w.map(c => '#' + c), warnaGlow: '' } })];
});
let PETA_TEMA = new Map();
const acakNo = n => ((n * 2654435761) >>> 0) % 997;
const warnaLagu = (item, sebelum = null) => {
  const tema = item.buku === 'be' ? PETA_TEMA.get(String(item.no)) : null;
  const daftar = (tema && TEMA_LAGU[tema]) || GELAP_WARNA;
  const n = angkaNo(item.no), awal = tema ? n : acakNo(n);
  let tm = daftar[awal % daftar.length];
  for (let k = 1; k < daftar.length && kodePalet(tm) === kodePalet(sebelum); k++) tm = daftar[(awal + k) % daftar.length];
  return ambilWarna(tm);
};

async function warnaDariGambar(src) {
  const im = await new Promise((ok, gagal) => { const x = new Image(); x.onload = () => ok(x); x.onerror = gagal; x.src = src; });
  const c = document.createElement('canvas'); c.width = 48; c.height = 48;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0, 48, 48);
  const px = g.getImageData(0, 0, 48, 48).data;
  const hex = (r, gg, b) => [r, gg, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  let sr = 0, sg = 0, sb = 0, sl = 0, n = 0; const ember = new Map();
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], gg = px[i + 1], b = px[i + 2];
    sr += r; sg += gg; sb += b; sl += lum(hex(r, gg, b)); n++;
    const k = ((r >> 5) << 6) | ((gg >> 5) << 3) | (b >> 5);
    const e = ember.get(k) || { r: 0, g: 0, b: 0, n: 0 }; e.r += r; e.g += gg; e.b += b; e.n++; ember.set(k, e);
  }
  const rata = hex(sr / n, sg / n, sb / n);
  const gelap = Math.min(70, Math.max(15, Math.round((1 - 0.2 / Math.max(sl / n, 0.2)) * 20) * 5));
  const bg = campur(rata, '000000', gelap / 100);
  const warnaE = [...ember.values()].map(e => ({ c: hex(e.r / e.n, e.g / e.n, e.b / e.n), n: e.n }));
  const hidup = [...warnaE].sort((a, b) => jenuh(b.c) * Math.sqrt(b.n) - jenuh(a.c) * Math.sqrt(a.n))[0];
  const aksen0 = hidup && jenuh(hidup.c) >= 40 ? hidup.c : 'ffd166';
  const aksen = cukupKontras(aksen0, bg, 'ffffff', 4.5);
  const palet = [rata, aksen0, ...[...warnaE].sort((a, b) => b.n - a.n).slice(0, 2).map(e => e.c)];
  return { ...ambilWarna(t('Dari gambar', '#' + bg, '#' + bg, 'solid', 160, '#' + aksen, '#ffffff',
    { redup: '#' + aksen, aksen: '#' + aksen, teksAksen: '#' + bg, lain: { palet: palet.map(x => '#' + x), warnaGlow: '#000000' } })), gelapGbr: gelap };
}
const KUNCI = 'notangka-ppt-v1';
const KUNCI_GAMBAR = 'notangka-ppt-gambar';

function ukuranLayar(o) {
  if (o.layar !== 'kustom') return LAYAR[o.layar] || LAYAR['16:9'];
  const pw = Math.max(100, +o.layarW || 1920), ph = Math.max(100, +o.layarH || 1080);
  return { w: Math.min(56, (7.5 * pw) / ph), h: 7.5 };
}

export function SlideSvg({ slide, o: oUmum, W, H, className }) {
  const id = useId().replace(/:/g, '');
  const o = useMemo(() => (slide.warna ? { ...oUmum, ...slide.warna } : oUmum), [slide.warna, oUmum]);
  const { els } = useMemo(() => tataSlide(slide, o, W, H), [slide, o, W, H]);
  const g = titikGradien(W, H, o.sudutGradien);
  const label = slide.jenis === 'baris' ? `${slide.lagu.label} ayat ${slide.ayat}` : slide.jenis === 'judul' ? slide.lagu.judul : 'jongjong';
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        {[...new Set(els.filter(e => e.garis).map(e => e.garis.color.toUpperCase()))].map(c => (
          <filter key={c} id={`glow-${c}${id}`} x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur in="SourceAlpha" stdDeviation={0.025} result="b" />
            <feFlood floodColor={'#' + c} floodOpacity={0.6} />
            <feComposite in2="b" operator="in" result="g" />
            <feMerge><feMergeNode in="g" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        ))}
      </defs>
      {o.jenisBg === 'gradien' && !slide.bg && (
        <defs>
          <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
            <stop offset="0" stopColor={o.warnaBg1} /><stop offset="1" stopColor={o.warnaBg2} />
          </linearGradient>
        </defs>
      )}
      {slide.bg
        ? <><image href={slide.bg} x="0" y="0" width={W} height={H} preserveAspectRatio="xMidYMid slice" />{o.gelapGbr > 0 && <rect width={W} height={H} fill="#000" fillOpacity={o.gelapGbr / 100} />}</>
        : <rect width={W} height={H} fill={o.jenisBg === 'gradien' ? `url(#g${id})` : o.warnaBg1} />}
      {els.map((e, i) => {
        if (e.k === 'pill') return e.tepi
          ? <rect key={i} x={e.x + e.tepi / 144} y={e.y + e.tepi / 144} width={e.w - e.tepi / 72} height={e.h - e.tepi / 72} rx={(e.h - e.tepi / 72) / 2} fill="none" stroke={'#' + e.color} strokeWidth={e.tepi / 72} />
          : <rect key={i} x={e.x} y={e.y} width={e.w} height={e.h} rx={e.h / 2} fill={'#' + e.color} />;
        if (e.k === 'rect') return <rect key={i} x={e.x} y={e.y} width={e.w} height={e.h} fill={'#' + e.color} fillOpacity={e.alpha} />;
        if (e.k === 'tri') return <polygon key={i} points={`${e.x},${e.y} ${e.x + e.w},${e.y} ${e.x},${e.y + e.h}`} fill={'#' + e.color} />;
        if (e.k === 'dot') return <circle key={i} cx={e.cx} cy={e.cy} r={e.r} fill={'#' + e.color} />;
        if (e.k === 'line') return <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={'#' + e.color} strokeWidth={e.wpt / 72} />;
        if (e.k === 'arc') {
          const rx = (e.x2 - e.x1) / 2;
          return <path key={i} d={`M${e.x1} ${e.yb} A${rx} ${e.h} 0 0 1 ${e.x2} ${e.yb}`} fill="none" stroke={'#' + e.color} strokeWidth={e.wpt / 72} />;
        }
        const anchor = e.align === 'left' ? 'start' : e.align === 'right' ? 'end' : 'middle';
        const x = e.align === 'left' ? e.x : e.align === 'right' ? e.x + e.w : e.x + e.w / 2;
        const fs = e.size / 72;
        const garis = e.garis ? { ...(e.garis.tepi ? { stroke: '#' + e.garis.color, strokeWidth: (e.garis.size / 72) * 2.2, paintOrder: 'stroke', strokeLinejoin: 'round' } : {}), filter: `url(#glow-${e.garis.color.toUpperCase()}${id})` } : {};
        return (
          <text key={i} x={x} y={e.y + e.h / 2} textAnchor={anchor} dominantBaseline="central" fontFamily={`"${e.font}", Arial, sans-serif`} fontSize={fs} fontWeight={e.bold ? 700 : 400}
            fill={'#' + e.color} textDecoration={e.underline ? 'underline' : undefined} letterSpacing={e.spasi ? e.spasi / 72 : undefined} fontStyle={e.miring ? 'italic' : undefined} {...(!e.spasi && !fontAda(e.font, e.bold) ? { textLength: ukurTeks(String(e.text), e.font, e.size, e.bold), lengthAdjust: 'spacingAndGlyphs' } : {})} {...garis}>{e.text}</text>
        );
      })}
    </svg>
  );
}

function parseDaftar(teks, maks) {
  const out = [];
  for (const bag of teks.split(/[,;\s]+/)) {
    const m = bag.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let n = Math.min(a, b); n <= Math.max(a, b) && out.length < 400; n++) if (n >= 1 && n <= maks) out.push(n);
  }
  return out;
}

function kompresGambar(src, maks = 1024, mutu = 0.6) {
  return new Promise(ok => {
    const im = new Image();
    im.onload = () => {
      const sk = Math.min(1, maks / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * sk); c.height = Math.round(im.height * sk);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', mutu));
    };
    im.onerror = () => ok(null);
    im.src = src;
  });
}

function bacaGambar(file) {
  return new Promise((ok, gagal) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const sk = Math.min(1, 1920 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * sk); c.height = Math.round(im.height * sk);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = () => { URL.revokeObjectURL(url); gagal(new Error('gambar tidak bisa dibaca')); };
    im.src = url;
  });
}

const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const diHP = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
async function simpanBlob(blob, nama) {
  blob = new Blob([blob], { type: PPTX_MIME });
  try {
    if (window.claude && window.claude.use) {
      const d = await window.claude.use('downloads');
      if (d) { await d.save({ filename: nama, data: blob }); return 'ok'; }
    }
  } catch (err) { if (err && /declin|cancel|abort/i.test(String(err.message || err))) return 'batal'; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'ok';
}

export default function App({ muatData }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [playlist, setPlaylist] = useState([]);
  const [gambar, setGambar] = useState({ umum: null, lagu: {}, warna: {} });
  const sentuh = useRef(null);

  const [o, setO] = useState({ ...OPSI_UMUM });
  useEffect(() => { try { localStorage.removeItem(KUNCI); localStorage.removeItem(KUNCI_GAMBAR); } catch {} }, []);
  const [pane, setPane] = useState(null);
  const [bukaPalet, setBukaPalet] = useState(false);
  const [pitaBuka, setPitaBuka] = useState(false);
  const [urutanBuka, setUrutanBuka] = useState(true);
  const animTutup = (sel, lalu) => {
    const el = document.querySelector(sel);
    if (!el || !window.matchMedia('(max-width:900px)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { lalu(); return; }
    el.classList.add('menutup');
    setTimeout(() => { el.classList.remove('menutup'); lalu(); }, 170);
  };
  const [tarik, setTarik] = useState(null);
  const [seret, setSeret] = useState(null);
  const [aturIdx, setAturIdx] = useState(null);
  const [buka, setBuka] = useState(null);
  const [dialogBaru, setDialogBaru] = useState(false);
  const [gantiIbadah, setGantiIbadah] = useState(false);
  const [katWarna, setKatWarna] = useState('populer');
  const cariRef = useRef(null);
  const fileProyek = useRef(null);
  const [modeTambah, setModeTambah] = useState(false);
  const [langkahBuku, setLangkahBuku] = useState(true);
  const [detail, setDetail] = useState(null);
  const [lompat, setLompat] = useState(null);
  const [cari, setCari] = useState('');
  const [idx, setIdx] = useState(0);
  const [status, setStatus] = useState('');
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => { muatData().then(setData).catch(e => setErr('Gagal memuat data lagu: ' + e.message)); }, []);

  const semua = useMemo(() => (data ? gabungData(data.notangka, data.buku) : []), [data]);
  useMemo(() => { PETA_TEMA = data ? buatPetaTema(data.buku.be) : new Map(); }, [data]);
  const byNo = useMemo(() => new Map(semua.map(l => [l.key, l])), [semua]);
  const [bukuAktif, setBukuAktif] = useState('be');

  const adaNotDiUrutan = playlist.some(p => byNo.get(kunci(p))?.adaNot);
  const { w: W, h: H } = ukuranLayar(o);
  const slides = useMemo(() => {
    if (!data) return [];
    const awal = buatSlides(byNo, playlist.map((p, i) => ({ ...p, _i: i })).filter(p => byNo.has(kunci(p))), o, { lagu: gambar.lagu });
    const oSl = sl => (sl.warna ? { ...o, ...sl.warna } : o);

    let isi = awal;
    if (o.tampilNot && o.mode !== 'gereja') {
      const ukur = awal.filter(sl => sl.jenis === 'baris' && (oSl(sl).mode || o.mode) !== 'gereja').map(sl => tataSlide(sl, oSl(sl), W, H));
      const lebar = ukur.map(r => r.perlu).filter(x => x >= 0.6 && x < Infinity);
      const tinggi = ukur.map(r => r.perluTinggi).filter(x => x > 0 && x < Infinity);
      const skala = Math.max(0.45, 0.9 * Math.min(1, ...lebar.map(x => x * 0.995), ...tinggi));
      isi = awal.map(sl => (sl.jenis === 'baris' ? { ...sl, _skala: skala } : sl));
    }

    return pecahSlides(isi, sl => tataSlide(sl, oSl(sl), W, H).muat);
  }, [byNo, playlist, o, data, gambar, W, H]);
  const cur = Math.min(idx, Math.max(0, slides.length - 1));
  const selisih = useMemo(() => {
    const out = [];
    for (const s of slides) if (s.jenis === 'baris') for (const b of s.baris) if (b.selisih) out.push(`${s.lagu.label} ayat ${s.ayat} baris ${b.b} (${b.selisih > 0 ? '+' : ''}${b.selisih} suku kata)`);
    return out;
  }, [slides]);

  useEffect(() => {
    const k = e => {
      if (e.key === 'Escape') { setDialogBaru(false); setGantiIbadah(false); if (detail) setDetail(null); else setModeTambah(false); return; }
      if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') setIdx(i => Math.min(i + 1, slides.length - 1));
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') setIdx(i => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [slides.length, detail, o.ibadah]);

  useEffect(() => {
    const el = document.querySelector(`.thumb[data-k="${cur}"]`);
    if (!el) return;
    const box = el.closest('.thumbs');

    if (box && getComputedStyle(box).display === 'flex') {
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      box.scrollTo({ left: box.scrollLeft + r.left - b.left - (b.width - r.width) / 2, behavior: 'smooth' });
    } else el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [cur]);

  useEffect(() => {
    if (!detail || detail.edit != null) return;
    requestAnimationFrame(() => document.querySelector(diHP() ? '.mode-tambah' : '.terpilih')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }, [detail?.buku, detail?.no, detail?.edit]);

  const set = (k, v) => setO(p => ({ ...p, [k]: v }));

  const warnaAwal = (item, sebelum = null) => ({ ...warnaLagu(item, sebelum), ...(o.warnaTeksUmum || {}) });
  const tambah = nos => setPlaylist(p => nos.filter(n => byNo.has(`${bukuAktif}:${n}`)).reduce((acc, no) => [...acc, { buku: bukuAktif, no, ayat: [], warna: o.ibadah === 'streaming' ? null : warnaAwal({ buku: bukuAktif, no }, acc.length ? acc[acc.length - 1].warna : null) }], p));
  const ubahItem = (i, f) => setPlaylist(p => p.map((it, k) => (k === i ? f(it) : it)));

  const [gerak, setGerak] = useState(null);
  const pindah = (dari, ke) => { if (dari === ke) return; setGerak({ dari, ke, t: Date.now() }); setTimeout(() => setGerak(null), 320); setAturIdx(null); setDetail(null); setPlaylist(p => { const a = [...p]; const [x] = a.splice(dari, 1); a.splice(ke, 0, x); return a; }); };
  const geser = (i, d) => setAturIdx(null) || setPlaylist(p => { const a = [...p]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const isi = semua.filter(l => l.buku === bukuAktif);
    if (!q) return isi;
    const lirik = l => (l._cari ??= Object.values(l.pemenggalan || {}).flat().join(' ').replace(/-/g, '').toLowerCase());
    const judulCocok = isi.filter(l => String(l.no).toLowerCase() === q || String(l.no).startsWith(q) || l.judul.toLowerCase().includes(q));
    const lirikCocok = q.length >= 3 ? isi.filter(l => !judulCocok.includes(l) && lirik(l).includes(q)) : [];
    return [...judulCocok, ...lirikCocok];
  }, [semua, cari, bukuAktif]);

  const namaProyek = () => {
    const nos = [...new Set(playlist.map(p => `${(BUKU[p.buku || 'be'] || {}).singkat} ${p.no}`))];
    return nos.length ? `Slide ${nos.slice(0, 6).join(' ')}${nos.length > 6 ? ' dst' : ''}` : 'Presentasi baru';
  };
  const dataProyek = () => ({ app: 'SlideNau', versi: 1, o, playlist, gambar });
  const proyekLapor = async () => {
    const lagu = {};
    for (const [k, v] of Object.entries(gambar.lagu || {})) lagu[k] = v ? await kompresGambar(v) : v;
    return { app: 'SlideNau', versi: 1, o, playlist, gambar: { ...gambar, umum: gambar.umum ? await kompresGambar(gambar.umum) : null, lagu } };
  };
  async function simpanProyek() {
    const blob = new Blob([await kemas(dataProyek())], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${namaProyek()}.slidenau`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    setStatus(`Tersimpan: ${a.download}`);
  }
  async function bukaProyek(file) {
    if (!file) return;
    try {
      const d = await bongkar(await file.arrayBuffer());
      if (!d || d.app !== 'SlideNau' || !Array.isArray(d.playlist)) throw new Error('bukan file SlideNau');
      setO({ ...OPSI_UMUM, ...(d.o || {}) });
      setPlaylist(d.playlist.map(x => ({ ...x, ayat: Array.isArray(x.ayat) ? x.ayat : [] })));
      setGambar({ umum: null, lagu: {}, warna: {}, ...(d.gambar || {}) });
      setIdx(0); setBuka(null); setAturIdx(null); setDetail(null);
      setStatus(`Dibuka: ${file.name} (${d.playlist.length} lagu).`);
    } catch (x) {
      setStatus(/terlalu lama/.test(String(x && x.message)) ? 'Browser ini terlalu lama untuk membuka file ini. Coba Chrome/Safari terbaru.' : 'File ini bukan file SlideNau atau sudah rusak.');
    }
  }

  async function buat() {
    if (!slides.length) return;
    setSibuk(true); setStatus('Membuat PPTX…');
    try {
      const blob = await buatPptx(slides, o, W, H);
      const nos = [...new Set(playlist.map(p => `${(BUKU[p.buku || 'be'] || {}).singkat} ${p.no}`))];
      const nama = `Slide ${nos.slice(0, 6).join(' ')}${nos.length > 6 ? ' dst' : ''}.pptx`;
      const r = await simpanBlob(blob, nama);
      setStatus(r === 'batal' ? 'Unduhan dibatalkan.' : `Selesai: ${nama} (${slides.length} slide).`);
      if (r !== 'batal') proyekLapor().then(kemas).then(b => laporUnduh({
        lagu: playlist.map(it => {
          const l = byNo.get(kunci(it));
          const ay = it.ayat.length ? it.ayat : (l ? Object.keys(l.pemenggalan || {}).map(Number) : []);
          return `${(BUKU[it.buku || 'be'] || {}).singkat || ''} ${it.no} : ${ringkasAyat(ay, '–')}${l ? ' — ' + l.judul : ''}${it.jongjong ? ` (jongjong ay. ${it.jongjong})` : ''}`;
        }),
        not: !o.tampilNot ? 'Lirik saja' : o.mode === 'gereja' ? 'Not Standar' : 'Not Optimal',
        layar: o.layar,
        slide: slides.length,
        berkas: keBase64(b),
      }));
    } catch (x) {
      setStatus('Gagal membuat PPTX: ' + (x.message || x));
    }
    setSibuk(false);
  }

  const angka = (k, min, max, step = 1) => (
    <input type="number" min={min} max={max} step={step} value={o[k]} onChange={e => set(k, Math.max(min, Math.min(max, +e.target.value || min)))} />
  );
  const cek = (k, label) => (
    <label className="cek"><input type="checkbox" checked={!!o[k]} onChange={e => set(k, e.target.checked)} /> {label}</label>
  );
  const tebal = k => (
    <button type="button" className={o[k] ? 'tebal on' : 'tebal'} aria-pressed={!!o[k]} title="Tebal" onClick={() => set(k, !o[k])}>B</button>
  );

  const iniIdx = aturIdx != null && playlist[aturIdx] ? aturIdx : slides[cur] ? slides[cur].pi : null;
  const oIni = iniIdx != null && playlist[iniIdx]?.warna ? { ...o, ...playlist[iniIdx].warna } : o;
  const terapkanWarna = obj => {
    const w = ambilWarna(obj);
    if (iniIdx != null) setPlaylist(p => p.map((x, k) => (k === iniIdx ? { ...x, sendiri: { ...(x.sendiri || {}), ...Object.fromEntries(Object.keys(w).map(t => [t, true])) }, warna: { ...(x.warna || {}), ...w } } : x)));
    else setO(p => ({ ...p, ...w }));
  };

  const setUmum = (k, v) => {
    setO(p => ({ ...p, [k]: v, ...(WARNA_KUNCI.includes(k) ? { warnaTeksUmum: { ...(p.warnaTeksUmum || {}), [k]: v } } : {}) }));
    if (WARNA_KUNCI.includes(k)) setPlaylist(p => p.map(x => (x.sendiri?.[k] || gambar.lagu[kunci(x)] || !x.warna ? x : { ...x, warna: { ...x.warna, [k]: v } })));
  };

  const warnaTeksAuto = () => {
    const ks = Object.keys(o.warnaTeksUmum || {});
    setO(p => ({ ...p, warnaTeksUmum: null }));
    setPlaylist(p => p.reduce((acc, x) => {
      if (gambar.lagu[kunci(x)] || !x.warna) return [...acc, x];
      const tm = warnaLagu(x, acc.length ? acc[acc.length - 1].warna : null), w = { ...x.warna };
      ks.forEach(t => { if (!x.sendiri?.[t]) { if (t in tm) w[t] = tm[t]; else delete w[t]; } });
      return [...acc, { ...x, warna: w }];
    }, []));
  };
  const warnaKeSemua = () => { setO(p => ({ ...p, ...ambilWarna(oIni), ...ambilTeks(oIni) })); setPlaylist(p => p.map(x => ({ ...x, warna: null }))); };

  const setLagu = (k, v) => { if (iniIdx != null) setPlaylist(p => p.map((x, i) => (i === iniIdx ? { ...x, warna: { ...(x.warna || {}), [k]: v } } : x))); else set(k, v); };
  const masihPolos = !oIni.palet && oIni.warnaBg1 === POLOS.warnaBg1 && oIni.warnaLirik === POLOS.warnaLirik;
  const gayaAktif = o.ibadah;
  const ibadahIni = GAYA.find(g => g.id === o.ibadah);
  const pilihIbadah = g => { setO(p => ({ ...p, ...g.set, ...ambilWarna(POLOS), warnaGlow: '', palet: null, ...(g.id === 'streaming' ? ambilWarna(temaNama('Layar hijau')) : {}), ibadah: g.id })); setPlaylist(p => p.reduce((acc, x) => [...acc, { ...x, warna: g.id === 'streaming' ? null : x.warna && x.warna.palet ? ambilWarna(x.warna) : warnaLagu(x, acc.length ? acc[acc.length - 1].warna : null) }], [])); if (g.id === 'skm') setBukuAktif('skm'); setGantiIbadah(false); };
  const pilihGambar = async (file, no) => {
    if (!file) return;
    try {
      const d = await bacaGambar(file);
      if (no == null) { setGambar(g => ({ ...g, umum: d })); return; }

      const w = await warnaDariGambar(d);
      setGambar(g => ({ ...g, lagu: { ...g.lagu, [no]: d }, warna: { ...(g.warna || {}), [no]: w } }));
      setPlaylist(p => p.map(x => (kunci(x) === no ? { ...x, warna: { ...(x.warna || {}), ...w } } : x)));
    } catch (x) { setErr(x.message); }
  };
  const isi = o.tampilNot && o.tampilLirik ? 'keduanya' : o.tampilLirik ? 'lirik' : 'not';

  const gantiFont = (k, v, ikut) => setO(p => ({ ...p, [k]: v, ...(ikut && p.fontNot === p.fontLirik ? { fontNot: v } : {}) }));
  const pilihFont = (k, ikut) => (
    <>
      <select value={FONTS.includes(o[k]) ? o[k] : '__lain'} onChange={e => gantiFont(k, e.target.value === '__lain' ? '' : e.target.value, ikut)}>
        {FONTS.map(f => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
        <option value="__lain">Font lain…</option>
      </select>
      {!FONTS.includes(o[k]) && <input type="text" placeholder="Nama font persis" value={o[k]} onChange={e => gantiFont(k, e.target.value, ikut)} />}
    </>
  );

  const slideAwal = i => slides.findIndex(s => s.pi === i);

  const kanvasRef = useRef(null);
  useEffect(() => {
    const el = kanvasRef.current;
    if (!el) return;
    let kumpul = 0, jeda = 0;
    const roda = e => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const now = Date.now();
      kumpul += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (now < jeda || Math.abs(kumpul) < 40) return;
      const arah = kumpul > 0 ? 1 : -1;
      setIdx(i => Math.max(0, Math.min(slides.length - 1, i + arah)));
      kumpul = 0; jeda = now + 220;
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  }, [slides.length]);
  useEffect(() => { if (lompat != null) { const k = slides.findIndex(s => s.pi === lompat); if (k >= 0) setIdx(k); setLompat(null); } }, [lompat, slides]);
  const tutupPane = () => setPane(null);
  const mulaiTambah = () => { setCari(''); setDetail(null); setLangkahBuku(true); setModeTambah(true); };
  const Tombol = ({ ikon, label, onClick, aktif, besar, disabled, title }) => (
    <button type="button" className={`rb${besar ? ' besar' : ''}${aktif ? ' on' : ''}`} onClick={onClick} disabled={disabled} title={title || label} aria-pressed={aktif}>
      <Ikon n={ikon} /><span>{label}</span>
    </button>
  );

  const PilihFont = ({ k }) => (
    <select className="font-pilih" value={FONTS.includes(oIni[k]) ? oIni[k] : FONTS[0]} onChange={e => setLagu(k, e.target.value)} aria-label="Font" style={{ fontFamily: oIni[k] }}>
      {FONTS.map(f => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
    </select>
  );
  const Ukuran = ({ k, min, label }) => (
    <input className="uk" type="number" min={min} max="120" value={oIni[k]} onChange={e => { const v = +e.target.value; if (v > 0) setLagu(k, Math.min(120, v)); else if (e.target.value === '') setLagu(k, ''); }}
      onBlur={() => setLagu(k, Math.max(min, Math.min(120, +oIni[k] || min)))} aria-label={label} title={label} />
  );
  const Tebal = ({ k, label }) => (
    <button type="button" className={oIni[k] ? 'mini-b on' : 'mini-b'} onClick={() => setLagu(k, !oIni[k])} title={label} aria-pressed={!!oIni[k]}>B</button>
  );
  const WarnaTeks = ({ k, fallback, label, kotak }) => {
    const v = oIni[k] || fallback || '#000000';
    return (
      <label className={kotak ? 'warna-btn kotak' : 'warna-btn'} title={label}>
        {kotak ? <span className="isi" style={{ background: v }} /> : <><span className="huruf">A</span><span className="bar" style={{ background: v }} /></>}
        <input type="color" value={v} onChange={e => (WARNA_KUNCI.includes(k) ? terapkanWarna({ [k]: e.target.value }) : setLagu(k, e.target.value))} aria-label={label} />
      </label>
    );
  };
  const daftarWarna = TEMA_KAT[katWarna] || [];

  const galeriWarna = (
    <div className="pilih-warna">
      <select className="kat-pilih" value={katWarna} onChange={e => { setKatWarna(e.target.value); setBukaPalet(true); }} aria-label="Kategori warna">
        {KATEGORI_PALET.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
      <button type="button" className={bukaPalet ? 'palet-ini buka' : 'palet-ini'} onClick={() => setBukaPalet(b => !b)} aria-expanded={bukaPalet} aria-label="Pilih palet warna">
        <span className="contoh" style={latarCss(oIni)}><b style={{ color: oIni.warnaLirik }}>Aa</b></span>
        {oIni.palet ? <span className="strip">{oIni.palet.map(c => <i key={c} style={{ background: c }} />)}</span> : <span className="redup">Pilih palet warna</span>}
        <span className="panah" aria-hidden="true">▾</span>
      </button>
      {bukaPalet && (
        <ul className="daftar-palet" role="listbox" aria-label="Palet warna">
          {daftarWarna.map(tm => {
            const on = TEMA_KUNCI.every(k => tm[k] === oIni[k]);
            return (
              <li key={tm.nama}>
                <button type="button" role="option" aria-selected={on} className={on ? 'on' : ''} onClick={() => { terapkanWarna(tm); setBukaPalet(false); }} title={tm.palet ? tm.palet.join(' ') : tm.nama}>
                  <span className="contoh" style={latarCss(tm)}>{o.tampilNot && <i style={{ color: tm.warnaNot }}>1 5</i>}<b style={{ color: tm.warnaLirik }}>Aa</b></span>
                  {tm.palet && <span className="strip">{tm.palet.map(c => <i key={c} style={{ background: c }} />)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="redup kecil">Palet dari <a href="https://colorhunt.co" target="_blank" rel="noreferrer">Color Hunt</a>, disesuaikan supaya tulisan tetap jelas.</p>
    </div>
  );

  const polosLagu = it => { const x = it.warna ? { ...o, ...it.warna } : o; return !x.palet && x.warnaBg1 === POLOS.warnaBg1 && x.warnaLirik === POLOS.warnaLirik; };

  const bukaAtur = (i, paksa) => { const k = slideAwal(i); if (k >= 0) setIdx(k); setDetail(null); setBukaPalet(false); setAturIdx(a => (paksa ? i : a === i ? null : i)); };
  const bukaAyat = (i, paksa) => { const it = playlist[i]; setAturIdx(null); if (!paksa && detail && detail.edit === i) { setDetail(null); return; } setDetail({ buku: it.buku || 'be', no: it.no, ayat: it.ayat.length ? it.ayat : Object.keys(byNo.get(kunci(it))?.pemenggalan || {}).map(Number).sort((a, b) => a - b), jongjong: it.jongjong || 0, edit: i }); };
  const formAtur = i => {
    const it = playlist[i]; const key = kunci(it); const l = byNo.get(key);
    const gbr = gambar.lagu[key];
    const hapusGbr = () => {
      setGambar(g => { const x = { ...g.lagu }, w = { ...(g.warna || {}) }; delete x[key]; delete w[key]; return { ...g, lagu: x, warna: w }; });
      setPlaylist(p => p.map((x, k) => (k === i ? { ...x, warna: { ...(x.warna || {}), ...warnaAwal(x, k > 0 ? p[k - 1].warna : null), gelapGbr: 0 } } : x)));
    };
    const punyaNot = o.tampilNot && l && l.adaNot;
    const BarisTeks = ({ nama, f, u, min, t, w, fallback }) => (
      <div className="atur-teks">
        <span className="atur-nama">{nama}</span>
        {PilihFont({ k: f })}
        {Ukuran({ k: u, min, label: `Ukuran ${nama.toLowerCase()}` })}
        {t ? Tebal({ k: t, label: `${nama} tebal` }) : <span />}
        {WarnaTeks({ k: w, fallback, label: `Warna ${nama.toLowerCase()}` })}
      </div>
    );
    return (
      <div className="atur-lagu form">
        <h3>Latar</h3>
        <div className="baris-gbr">
          <span className="kotak-gbr">{gbr ? <img src={gbr} alt="" /> : <Ikon n="latar" />}</span>
          <span className="teks-gbr"><b>Gambar latar</b>{!gbr && <small>Belum ada gambar</small>}</span>
          <label className="tombol kecil-btn">{gbr ? 'Ganti' : 'Pilih'}<input type="file" accept="image/*" hidden onChange={e => { pilihGambar(e.target.files?.[0], key); e.target.value = ''; }} /></label>
          {gbr && <button className="kecil" onClick={hapusGbr} title="Hapus gambar" aria-label="Hapus gambar latar">✕</button>}
        </div>
        {gbr ? (
          <label className="atur-gelap">
            <span>Gelapkan gambar</span>
            <input type="range" min="0" max="90" step="5" value={oIni.gelapGbr ?? 0} onChange={e => setLagu('gelapGbr', +e.target.value)} aria-label="Gelapkan gambar latar (persen)" />
            <b>{oIni.gelapGbr ?? 0}%</b>
          </label>
        ) : galeriWarna}
        <h3>Teks</h3>
        {BarisTeks({ nama: 'Judul', f: 'fontJudul', u: 'ukuranJudul', min: 20, w: 'warnaJudul', fallback: oIni.warnaLirik })}
        {punyaNot && BarisTeks({ nama: 'Not', f: 'fontNot', u: 'ukuranNot', min: 10, t: 'notTebal', w: 'warnaNot' })}
        {BarisTeks({ nama: 'Lirik', f: 'fontLirik', u: 'ukuranLirik', min: 8, t: 'lirikTebal', w: 'warnaLirik' })}
        {playlist.length > 1 && <button className="link semua-lagu" onClick={warnaKeSemua}>Pakai pengaturan ini untuk semua lagu</button>}
        <button type="button" className="tombol selesai-edit" onClick={() => setAturIdx(null)}>Selesai</button>
      </div>
    );
  };
  const formDetail = () => {
    if (!detail) return null;
          const l = byNo.get(kunci(detail));
    const ayatSemua = l ? Object.keys(l.pemenggalan || {}).map(Number).sort((a, b) => a - b) : [];

    const dipilih = detail.ayat;
    const toggle = a => setDetail(d => ({ ...d, ayat: d.ayat.includes(a) ? d.ayat.filter(x => x !== a) : [...d.ayat, a].sort((x, y) => x - y) }));
    const simpanDetail = () => {
      if (!dipilih.length) return;
      const item = { buku: detail.buku || 'be', no: detail.no, ayat: dipilih.length === ayatSemua.length ? [] : dipilih, jongjong: dipilih.includes(detail.jongjong) && detail.jongjong !== dipilih[0] ? detail.jongjong : 0 };

      if (detail.edit != null) {
        const lama = playlist[detail.edit], kLama = kunci(lama), kBaru = kunci(item);
        if (kLama !== kBaru && gambar.lagu[kLama]) setGambar(g => {
          const lg = { ...g.lagu, [kBaru]: g.lagu[kLama] }, wr = { ...(g.warna || {}), [kBaru]: (g.warna || {})[kLama] };
          if (!playlist.some((x, k) => k !== detail.edit && kunci(x) === kLama)) { delete lg[kLama]; delete wr[kLama]; }
          return { ...g, lagu: lg, warna: wr };
        });
        const auto = kLama !== kBaru && !gambar.lagu[kLama] && !Object.keys(lama.sendiri || {}).length && o.ibadah !== 'streaming';
        setPlaylist(p => p.map((x, k) => (k === detail.edit ? { ...x, ...item, ...(auto ? { warna: warnaAwal(item, k ? p[k - 1].warna : null) } : {}) } : x)));
      }
      else setPlaylist(p => [...p, { ...item, warna: o.ibadah === 'streaming' ? null : (gambar.warna || {})[kunci(item)] || warnaAwal(item, p.length ? p[p.length - 1].warna : null) }]);
      const posisi = detail.edit != null ? detail.edit : playlist.length;
      setDetail(null); setModeTambah(false); setCari(''); setUrutanBuka(true);
      setTimeout(() => setLompat(posisi), 0);
      if (diHP()) setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
    };
          return (
      <div className="detail-form">
        {l && l.buku === 'be' && !l.adaNot && o.tampilNot && (
          <p className="info-not">Not angka lagu ini <b>belum ada</b>. Slide-nya akan berisi lirik saja.</p>
        )}
        {detail.edit != null && (() => {
          const bk = detail.gantiBuku || detail.buku || 'be';
          const q = (detail.gantiCari || '').trim().toLowerCase();
          const hasil = detail.gantiBuka ? semua.filter(x => x.buku === bk && (!q || String(x.no).startsWith(q) || x.judul.toLowerCase().includes(q))) : [];
          return (
            <div className="ganti-lagu">
              <h3>Lagu</h3>
              <div className="terpilih-baris">
                <span className="nomor">{(BUKU[detail.buku || 'be'] || {}).singkat} {detail.no}</span>
                <span className="judul">{l ? l.judul : ''}</span>
                <button type="button" className="tombol kecil-btn" onClick={() => setDetail(d => ({ ...d, gantiBuka: !d.gantiBuka, gantiCari: '', gantiBuku: d.buku || 'be' }))}>{detail.gantiBuka ? 'Tutup' : 'Ganti lagu'}</button>
              </div>
              {detail.gantiBuka && <>
                <div className="ganti-cari">
                  <select value={bk} onChange={e => setDetail(d => ({ ...d, gantiBuku: e.target.value }))} aria-label="Buku lagu">
                    {Object.entries(BUKU).map(([k, v]) => <option key={k} value={k}>{v.singkat}</option>)}
                  </select>
                  <input type="search" autoFocus placeholder="Nomor atau judul…" value={detail.gantiCari || ''} onChange={e => setDetail(d => ({ ...d, gantiCari: e.target.value }))} aria-label="Cari lagu pengganti" />
                </div>
                <ul className="katalog ganti-hasil">
                  {hasil.map(x => (
                    <li key={x.key}>
                      <button type="button" onClick={() => { setDetail(d => ({ ...d, buku: x.buku, no: x.no, ayat: [], jongjong: 0, gantiBuka: false })); requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('li.diedit .ganti-lagu')?.scrollIntoView({ block: 'start', behavior: 'smooth' }))); }}>
                        <span className="nomor">{x.no}</span><span className="judul">{x.judul}</span><span className="plus">›</span>
                      </button>
                    </li>
                  ))}
                  {!hasil.length && <li className="redup kosong-cari">Tidak ada lagu yang cocok.</li>}
                </ul>
              </>}
            </div>
          );
        })()}
        <h3>1. Ayat yang dinyanyikan</h3>
        <div className={dipilih.length ? 'ayat-angka' : 'ayat-angka perlu'}>
          {ayatSemua.map(a => (
            <button key={a} className={dipilih.includes(a) ? 'angka on' : 'angka'} aria-pressed={dipilih.includes(a)} onClick={() => toggle(a)}>{a}</button>
          ))}
          {ayatSemua.length > 1 && (
            <button className="angka semua" onClick={() => setDetail(d => ({ ...d, ayat: d.ayat.length === ayatSemua.length ? [] : ayatSemua }))}>
              {dipilih.length === ayatSemua.length ? 'Kosongkan' : 'Semua'}
            </button>
          )}
        </div>
        {!dipilih.length && <p className="redup petunjuk">Klik nomor ayat yang mau dinyanyikan.</p>}

        {dipilih.length > 1 && <>
          <h3>2. Jongjong (jemaat berdiri)</h3>
          <select className="pilih-penuh" value={detail.jongjong || 0} onChange={e => setDetail(d => ({ ...d, jongjong: +e.target.value || 0 }))}>
            <option value={0}>Tidak ada</option>
            {dipilih.slice(1).map(a => <option key={a} value={a}>Sebelum ayat {a}</option>)}
          </select>
        </>}

        {detail.edit == null && <>
        <h3>{dipilih.length > 1 ? '3' : '2'}. Gambar latar</h3>
        <div className="gbr-pilih">
          <label className="gbr besar-gbr">
            {gambar.lagu[kunci(detail)] ? <img src={gambar.lagu[kunci(detail)]} alt="" /> : <Ikon n="latar" />}
            <span>{gambar.lagu[kunci(detail)] ? 'Ganti gambar' : 'Pilih gambar (boleh kosong)'}</span>
            <input type="file" accept="image/*" hidden onChange={e => { pilihGambar(e.target.files?.[0], kunci(detail)); e.target.value = ''; }} />
          </label>
          {gambar.lagu[kunci(detail)] && <button className="link" onClick={() => setGambar(g => { const x = { ...g.lagu }, w = { ...(g.warna || {}) }; delete x[kunci(detail)]; delete w[kunci(detail)]; return { ...g, lagu: x, warna: w }; })}>hapus gambar</button>}
        </div>
        </>}

        <div className="aksi-detail">
        <button className="tombol" onClick={() => setDetail(null)}>Batal</button>
        <button className={dipilih.length ? 'tambah-utama simpan-detail perlu' : 'tambah-utama simpan-detail'} onClick={simpanDetail} disabled={!dipilih.length}>
          {detail.edit != null ? 'Simpan' : 'Tambahkan ke urutan'}
        </button>
        </div>
      </div>
    );
  };

  return (
    <div className={['pp', modeTambah ? 'fokus fokus-tambah' : detail && detail.edit != null ? 'fokus fokus-ayat' : aturIdx != null ? 'fokus fokus-atur' : ''].join(' ').trim()}>
      <aside className="lagu-panel" aria-label="Daftar lagu">
        <div className="merek"><span className="logo" aria-hidden="true">P</span><span>SlideNau</span></div>

        {modeTambah ? (
          <div className="mode-tambah">
            <div className="lengket">
            <div className="panel-kepala">
              <h2>Tambah Lagu</h2>
              <button className="tombol kecil-btn" onClick={() => { setModeTambah(false); setCari(''); setDetail(null); }}>Batal</button>
            </div>
            {langkahBuku ? null : (
              <button className="buku-terpilih" onClick={() => { setLangkahBuku(true); setDetail(null); setCari(''); }} title="Ganti buku lagu">
                <span className="ikon-buku" aria-hidden="true">{BUKU[bukuAktif].singkat}</span>
                <span><b>{BUKU[bukuAktif].nama}</b><small>Klik untuk ganti buku</small></span>
                <span className="ganti">Ganti</span>
              </button>
            )}
            {!langkahBuku && <form className="cari-lagu" onSubmit={e => {
              e.preventDefault();
              const n = +cari.trim();
              if (n && byNo.has(`${bukuAktif}:${n}`)) setDetail({ buku: bukuAktif, no: n, ayat: [], jongjong: 0 });
              else if (daftar.length) setDetail({ buku: daftar[0].buku, no: daftar[0].no, ayat: [], jongjong: 0 });
            }}>
              <input ref={cariRef} type="search" placeholder={`Cari di ${BUKU[bukuAktif].nama}…`} value={cari} onChange={e => { setCari(e.target.value); setDetail(null); }} aria-label="Cari lagu" />
            </form>}
            </div>
            {}
            <div className="gulir">
            {langkahBuku ? (
              <>
                <p className="redup petunjuk">Pilih buku lagunya dulu:</p>
                <ul className="daftar-buku">
                  {Object.entries(BUKU).map(([k, v]) => {
                    const isi = semua.filter(l => l.buku === k);
                    return (
                      <li key={k}>
                        <button className={bukuAktif === k ? 'on' : ''} onClick={() => { setBukuAktif(k); setLangkahBuku(false); setTimeout(() => cariRef.current?.focus(), 0); }}>
                          <span className="ikon-buku" aria-hidden="true">{v.singkat}</span>
                          <span><b>{v.nama}</b><small>{isi.length} lagu</small></span>
                          <span className="plus">›</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : <>
            {!detail && <p className="redup petunjuk">Klik lagu yang mau dipakai, lalu pilih ayatnya.</p>}
            {detail && detail.edit == null ? (
              <div className="terpilih">
                <div className="terpilih-baris">
                  <span className="nomor">{detail.no}</span>
                  <span className="judul">{byNo.get(kunci(detail))?.judul}</span>
                  <button className="kecil" onClick={() => setDetail(null)} title="Pilih lagu lain" aria-label="Pilih lagu lain">✕</button>
                </div>
                {formDetail()}
              </div>
            ) : (
            <ul className="katalog">
              {daftar.map(l => {
                const ada = playlist.some(p => kunci(p) === l.key);
                return (
                  <li key={l.key}>
                    <button onClick={() => setDetail({ buku: l.buku, no: l.no, ayat: [], jongjong: 0 })} className={ada ? 'ada' : ''} title={ada ? 'Sudah ada di urutan — klik untuk menambah lagi' : 'Pilih lagu ini'}>
                      <span className="nomor">{l.no}</span><span className="judul">{l.judul}</span><span className="plus">{ada ? '✓' : '›'}</span>
                    </button>
                  </li>
                );
              })}
              {data && !daftar.length && <li className="redup kosong-cari">Tidak ada lagu yang cocok.</li>}
            </ul>
            )}
            </>}
            </div>
          </div>
        ) : (
          <div className={playlist.length && !urutanBuka ? 'mode-daftar tutup' : 'mode-daftar'}>
            <button type="button" className="pita-toggle urutan-toggle" onClick={() => { if (urutanBuka) animTutup('.mode-daftar', () => setUrutanBuka(false)); else { setUrutanBuka(true); if (pitaBuka) animTutup('.pita', () => setPitaBuka(false)); } }} aria-expanded={!playlist.length || urutanBuka}>
              <Ikon n="kiri" /><span className="pt-judul">Urutan lagu</span>
              <span className="pt-ringkas">{playlist.length ? `${playlist.length} lagu · ${playlist.map(p => `${(BUKU[p.buku || 'be'] || {}).singkat} ${p.no}`).join(', ')}` : 'Belum ada lagu'}</span>
              <span className="pt-panah" aria-hidden="true">▾</span>
            </button>
            <div className="panel-kepala"><h2>Urutan Lagu</h2><span className="redup">{playlist.length ? `${playlist.length} lagu` : ''}</span></div>
            {}
            {!playlist.length && <button className="tambah-utama" onClick={mulaiTambah}><Ikon n="tambah" /> Tambah Lagu</button>}
            {!playlist.length && (
              <div className="ajakan">
                <b>Belum ada lagu</b>
                <span>Klik <i>Tambah Lagu</i> di atas, lalu pilih lagu dari daftar Buku Ende.</span>
              </div>
            )}
              <ol className="urutan">
                {playlist.map((it, i) => {
                  const l = byNo.get(kunci(it));
                  const ayat = l ? Object.keys(l.pemenggalan || {}).map(Number) : [];
                  const aktif = slides[cur] && slides[cur].pi === i;
                  return (
                    <li key={i} className={[aktif ? 'aktif' : '', aturIdx === i ? 'diatur' : '', aturIdx === i || (detail && detail.edit === i) ? 'diedit' : '', tarik === i ? 'ditarik' : '', gerak && Math.abs(gerak.ke - gerak.dari) === 1 ? (i === gerak.ke ? (gerak.ke < gerak.dari ? 'gerak-naik' : 'gerak-turun') : i === gerak.dari ? (gerak.ke < gerak.dari ? 'gerak-turun' : 'gerak-naik') : '') : (gerak && i === gerak.ke ? 'gerak-pindah' : ''), tarik != null && seret === i && tarik !== i ? (tarik < i ? 'taruh-bawah' : 'taruh-atas') : ''].join(' ').trim()}
                      onDragOver={e => { if (tarik == null) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (seret !== i) setSeret(i); }}
                      onDrop={e => { e.preventDefault(); if (tarik != null) pindah(tarik, i); setTarik(null); setSeret(null); }}>
                      <div className="urutan-baris" draggable onDragStart={e => { setTarik(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); }} onDragEnd={() => { setTarik(null); setSeret(null); }} title="Seret untuk mengubah urutan">
                        <div className="urutan-nama" title={l ? l.judul : ''}>
                          <b>{`${(BUKU[it.buku || 'be'] || {}).singkat || ''} No. ${it.no} : ${ringkasAyat(it.ayat.length ? it.ayat : ayat, '–')}`}{l && l.buku === 'be' && !l.adaNot && o.tampilNot ? <i className="tanpa-not">belum ada not angka</i> : null}</b><span>{l ? l.judul : '(tidak ada di data)'}</span>
                          {it.jongjong ? <em>jongjong sebelum ayat {it.jongjong}</em> : null}
                          {o.ibadah && polosLagu(it) && aturIdx !== i && <i className="titik-ajak" aria-label="Latar dan warna belum dipilih" />}
                        </div>
                        <span className="pegangan" aria-hidden="true">⠿</span>
                        <span className="aksi">
                          <button className="aksi-btn" onClick={() => bukaAyat(i)} title="Ubah lagu, ayat dan jongjong" aria-label="Ubah lagu, ayat dan jongjong"><Ikon n="pensil" /><span className="aksi-label">Ayat</span></button>
                          <button className={aturIdx === i ? "aksi-btn on" : "aksi-btn"} onClick={() => bukaAtur(i)} title="Atur latar dan teks" aria-label="Atur latar dan teks" aria-expanded={aturIdx === i}><Ikon n="gear" /><span className="aksi-label">Atur</span></button>
                          <button className="aksi-btn hp-saja" disabled={i === 0} onClick={() => pindah(i, i - 1)} title="Naikkan" aria-label="Naikkan lagu">↑</button>
                          <button className="aksi-btn hp-saja" disabled={i === playlist.length - 1} onClick={() => pindah(i, i + 1)} title="Turunkan" aria-label="Turunkan lagu">↓</button>
                          <button className="aksi-btn hapus" onClick={() => { setPlaylist(p => p.filter((_, k) => k !== i)); setBuka(null); setAturIdx(null); }} title="Hapus lagu" aria-label="Hapus lagu"><Ikon n="sampah" /></button>
                        </span>
                      </div>
                      {(aturIdx === i || (detail && detail.edit === i)) && (
                        <div className="tab-edit" role="tablist" aria-label="Edit lagu">
                          <button type="button" role="tab" aria-selected={!!(detail && detail.edit === i)} onClick={() => bukaAyat(i, true)}><Ikon n="pensil" />Ayat</button>
                          <button type="button" role="tab" aria-selected={!(detail && detail.edit === i)} onClick={() => bukaAtur(i, true)}><Ikon n="gear" />Atur</button>
                        </div>
                      )}
                      {detail && detail.edit === i && formDetail()}
                      {aturIdx === i && !(detail && detail.edit === i) && formAtur(i)}
                    </li>
                  );
                })}
              </ol>
            {playlist.length > 0 && <button className="tambah-lagi" onClick={mulaiTambah}>+ Tambah lagu lagi</button>}
          </div>
        )}
      </aside>

      <div className="kanan">
        <header className="bar-judul">
          <span className="nama">{playlist.length ? playlist.map(p => `${(BUKU[p.buku || 'be'] || {}).singkat} ${p.no}`).join(', ') : 'Presentasi baru'}</span>
          <button className="bar-btn" onClick={() => setDialogBaru(true)} title="Mulai dari awal"><Ikon n="baru" />Baru</button>
          <button className="bar-btn" onClick={() => fileProyek.current?.click()} title="Buka file .slidenau"><Ikon n="buka" />Buka</button>
          <button className="bar-btn" onClick={simpanProyek} disabled={!playlist.length} title="Simpan sebagai file .slidenau"><Ikon n="simpanFile" />Simpan</button>
          <input ref={fileProyek} type="file" accept=".slidenau,.json" hidden onChange={e => { bukaProyek(e.target.files[0]); e.target.value = ''; }} />
          <button className="bar-btn simpan" onClick={buat} disabled={!slides.length || sibuk}><Ikon n="unduh" />{sibuk ? 'Membuat…' : 'Unduh PPTX'}</button>
        </header>

        <div className={pitaBuka ? 'pita' : 'pita tutup'} role="toolbar" aria-label="Desain">
          <button type="button" className="pita-toggle" onClick={() => { if (pitaBuka) animTutup('.pita', () => setPitaBuka(false)); else { setPitaBuka(true); if (urutanBuka && playlist.length) animTutup('.mode-daftar', () => setUrutanBuka(false)); else setUrutanBuka(false); } }} aria-expanded={pitaBuka}>
            <Ikon n="atur" /><span className="pt-judul">Pengaturan slide</span>
            <span className="pt-ringkas">{o.layar === '16:9' ? 'Lebar 16:9' : 'Standar 4:3'} · {!o.tampilNot ? 'Lirik saja' : o.mode === 'gereja' ? 'Not per kata' : 'Not per suku kata'}</span>
            <span className="pt-panah" aria-hidden="true">▾</span>
          </button>
          <div className="grup teks-umum">
            <div className="isi-grup kolom">
              {[['Judul', 'fontJudul', 'ukuranJudul', 20, null, 'warnaJudul'], ...(o.tampilNot ? [['Not', 'fontNot', 'ukuranNot', 10, 'notTebal', 'warnaNot']] : []), ['Lirik', 'fontLirik', 'ukuranLirik', 8, 'lirikTebal', 'warnaLirik']].map(([nama, f, u, min, tb, w]) => {
                const vw = (o.warnaTeksUmum || {})[w] || oIni[w] || (w === 'warnaJudul' ? oIni.warnaLirik : '') || '#000000';
                return (
                  <div key={nama} className="atur-teks">
                    <span className="atur-nama">{nama}</span>
                    <select className="font-pilih" value={FONTS.includes(o[f]) ? o[f] : FONTS[0]} onChange={e => setUmum(f, e.target.value)} style={{ fontFamily: o[f] }} aria-label={`Font ${nama.toLowerCase()} semua lagu`}>
                      {FONTS.map(x => <option key={x} value={x} style={{ fontFamily: x }}>{x}</option>)}
                    </select>
                    <input className="uk" type="number" min={min} max="120" value={o[u]} aria-label={`Ukuran ${nama.toLowerCase()} semua lagu`}
                      onChange={e => { const v = +e.target.value; if (v > 0) setUmum(u, Math.min(120, v)); else if (e.target.value === '') setUmum(u, ''); }}
                      onBlur={() => setUmum(u, Math.max(min, Math.min(120, +o[u] || min)))} />
                    {tb ? <button type="button" className={o[tb] ? 'mini-b on' : 'mini-b'} onClick={() => setUmum(tb, !o[tb])} title={`${nama} tebal`} aria-pressed={!!o[tb]}>B</button> : <span />}
                    <label className={(o.warnaTeksUmum || {})[w] ? 'warna-btn' : 'warna-btn auto'} title={(o.warnaTeksUmum || {})[w] ? `Warna ${nama.toLowerCase()} semua lagu` : `Warna ${nama.toLowerCase()}: auto (ikut tema lagu)`}>
                      <span className="huruf">A</span><span className="bar" style={{ background: vw }} />
                      <input type="color" value={vw} onChange={e => setUmum(w, e.target.value)} aria-label={`Warna ${nama.toLowerCase()} semua lagu`} />
                    </label>
                  </div>
                );
              })}
            </div>
            <span className="nama-grup">Teks semua lagu{o.warnaTeksUmum && Object.keys(o.warnaTeksUmum).length ? <> · <button type="button" className="link" onClick={warnaTeksAuto} title="Warna teks kembali ikut tema tiap lagu">warna auto</button></> : null}</span>
          </div>
          <div className="grup">
            <div className="isi-grup pilih-rasio" role="radiogroup" aria-label="Ukuran slide">
              {[['4:3', 'Standar', '4:3'], ['16:9', 'Lebar', '16:9']].map(([k, n, r]) => (
                <button key={k} type="button" role="radio" aria-checked={o.layar === k} className={o.layar === k ? 'rasio on' : 'rasio'} onClick={() => set('layar', k)}>
                  <span className="bentuk" style={{ aspectRatio: k.replace(':', ' / ') }} /><b>{n}</b><small>{r}</small>
                </button>
              ))}
            </div>
            <span className="nama-grup">Ukuran slide</span>
          </div>
          <div className="grup">
            {}
            <div className="isi-grup pilih-rasio" role="radiogroup" aria-label="Not angka">
              {[['lirik', 'Lirik saja', 'tanpa not', null, 'Aa\nAa'], ['gereja', 'Standar', 'per kata', 'gereja', '1 5\nAa'], ['optimal', 'Optimal', 'per suku kata', 'optimal', '1 5\nBe-ha']].map(([k, n, ket, mode, ikon]) => {
                const on = k === 'lirik' ? !o.tampilNot : o.tampilNot && (o.mode === 'gereja') === (mode === 'gereja');
                return (
                  <button key={k} type="button" role="radio" aria-checked={on} className={on ? 'rasio on' : 'rasio'} onClick={() => setO(p => ({ ...p, tampilNot: k !== 'lirik', ...(mode ? { mode } : {}) }))}>
                    <span className="ikon-not" aria-hidden="true">{ikon.split('\n').map((t, j) => <i key={j} className={j === 0 && mode ? 'not-kecil' : ''}>{t}</i>)}</span><b>{n}</b><small>{ket}</small>
                  </button>
                );
              })}
            </div>
            <span className="nama-grup">Not angka (hanya Buku Ende)</span>
          </div>
        </div>

        {err && <p className="galat" role="alert">{err} <button className="link" onClick={() => setErr('')}>tutup</button></p>}

        <div className={pane ? 'kerja ada-pane' : 'kerja'}>
        <aside className="thumbs" aria-label="Daftar slide">
          {!slides.length && <p className="redup petunjuk">Slide akan muncul di sini.</p>}
          {playlist.map((it, i) => {
            const l = byNo.get(kunci(it));
            const milik = slides.map((s, k) => [s, k]).filter(([s]) => s.pi === i);
            if (!milik.length) return null;
            return (
              <section key={i} className="seksi">
                <div className="seksi-label" title={l ? l.judul : ''}>{l ? `${l.label} ${l.judul}` : it.no}</div>
                <ol className="daftar-thumb">
                  {milik.map(([s, k]) => (
                    <li key={k}>
                      <span className="no">{k + 1}</span>
                      <button className={k === cur ? 'thumb aktif' : 'thumb'} onClick={() => setIdx(k)} aria-label={`Slide ${k + 1}`} data-k={k}>
                        <SlideSvg slide={s} o={o} W={W} H={H} />
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </aside>

          <main className="kanvas" aria-label="Slide" ref={kanvasRef} title="Scroll untuk pindah slide"
            onTouchStart={e => { const t = e.touches[0]; sentuh.current = { x: t.clientX, y: t.clientY }; }}
            onTouchEnd={e => { const g = sentuh.current; sentuh.current = null; if (!g) return; const t = e.changedTouches[0]; const dx = t.clientX - g.x, dy = t.clientY - g.y;
              if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) setIdx(Math.max(0, Math.min(slides.length - 1, cur + (dx < 0 ? 1 : -1)))); }}>
            <div className="slide-bingkai" style={{ aspectRatio: `${W} / ${H}`, '--rasio': W / H }}>
              {slides[cur] ? <SlideSvg slide={slides[cur]} o={o} W={W} H={H} className="besar" /> : (
                <div className="kosong polos">
                  {data ? <>
                    <button className="placeholder judul-ph" onClick={mulaiTambah}>Klik untuk menambahkan lagu</button>
                    <button className="placeholder sub-ph" onClick={mulaiTambah}>{o.ibadah ? 'Pilih lagu dari Buku Ende, Buku Nyanyian, Kidung Jemaat atau Sekolah Minggu' : 'Pilih jenis ibadah di atas, lalu tambahkan lagu'}</button>
                  </> : <span className="memuat">Memuat…</span>}
                </div>
              )}
            </div>
          </main>

          {pane && (
            <aside className="pane" aria-label="Panel">
              <div className="pane-kepala">
                <h2>{{ latar: 'Latar', cek: 'Perlu dicek' }[pane]}</h2>
                <button className="kecil" onClick={tutupPane} aria-label="Tutup panel">✕</button>
              </div>
            {pane === 'cek' && <div className="form">
              <p className="redup kecil">Jumlah suku kata di baris ini tidak pas dengan notnya di data. Suku kata lebih digabung ke not terakhir.</p>
              <ul className="daftar-cek">{selisih.map(s => <li key={s}>{s}</li>)}</ul>
            </div>}
          </aside>
          )}
        </div>
      <footer className="status-bar">
        <span>{slides.length ? `Slide ${cur + 1} dari ${slides.length}` : 'Tidak ada slide'}</span>
        {slides[cur] && <span>{slides[cur].lagu.label}{slides[cur].ayat ? ` · ayat ${slides[cur].ayat}` : ''}</span>}
        <span>{(LAYAR[o.layar] || {}).label?.split(' ·')[0] || 'Kustom'}</span>
        {selisih.length > 0 && <button className="status-cek" onClick={() => setPane('cek')}>⚠ {selisih.length} baris perlu dicek</button>}
        <span className="status-pesan" aria-live="polite">{status}</span>
      </footer>
      </div>
      {dialogBaru && (
        <div className="dialog-latar" onClick={e => { if (e.target === e.currentTarget) setDialogBaru(false); }}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="judul-baru">
            <h2 id="judul-baru">Mulai dari awal?</h2>
            <p>Pilih yang mau dihapus. Ini tidak bisa dibatalkan.</p>
            <button className="pilihan" autoFocus onClick={() => { setPlaylist([]); setIdx(0); setBuka(null); setStatus('Daftar lagu dikosongkan.'); setDialogBaru(false); }}>
              <b>Kosongkan daftar lagu</b><span>Format, font dan warna tetap seperti sekarang.</span>
            </button>
            <button className="pilihan" onClick={() => { setPlaylist([]); setO({ ...OPSI_UMUM }); setGambar({ umum: null, lagu: {}, warna: {} }); setIdx(0); setBuka(null); setPane(null); setStatus('Semua kembali ke awal.'); setDialogBaru(false); }}>
              <b>Hapus semuanya</b><span>Lagu, pengaturan tampilan dan gambar latar kembali seperti baru.</span>
            </button>
            <button className="tombol" onClick={() => setDialogBaru(false)}>Batal</button>
          </div>
        </div>
      )}

    </div>
  );
}

const IKON = {
  tambah: 'M12 5v14M5 12h14',
  baru: 'M6 3h8l4 4v14H6zM14 3v4h4',
  unduh: 'M12 4v11m0 0l-4-4m4 4l4-4M5 19h14',
  buka: 'M3 7V5h6l2 2h10v12H3zM3 7h18',
  simpanFile: 'M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7',
  kiri: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  tengah: 'M4 6h16M7 10h10M4 14h16M7 18h10',
  atas: 'M4 4h16M12 20V8m0 0l-4 4m4-4l4 4',
  layar: 'M3 5h18v12H3zM8 21h8M12 17v4',
  latar: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6',
  judul: 'M4 6h16M12 6v13M8 19h8',
  atur: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6',
  not: 'M6 18V6m0 0h4M14 18V6m-1 12h2M18 18V9',
  segitiga: 'M3 3h12L3 15z',
  header: 'M3 4h18v4H3zM3 12h18M3 16h12M3 20h14',
  pensil: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  sampah: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
};
function Ikon({ n }) {
  return <svg className="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d={IKON[n] || ''} /></svg>;
}
