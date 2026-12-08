import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createCipheriv, randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const ROOT = new URL('..', import.meta.url);
const p = (rel) => new URL(rel, ROOT);

function ambilKunci() {
  let k = process.env.VITE_DATA_KEY;
  if (!k && existsSync(p('.env'))) {
    for (const baris of readFileSync(p('.env'), 'utf8').split(/\r?\n/)) {
      const m = baris.match(/^\s*VITE_DATA_KEY\s*=\s*(.+?)\s*$/);
      if (m) { k = m[1].replace(/^["']|["']$/g, ''); break; }
    }
  }
  if (!k || !/^[0-9a-fA-F]{64}$/.test(k)) {
    throw new Error('VITE_DATA_KEY tidak ada / bukan hex 64 karakter.');
  }
  return Buffer.from(k, 'hex');
}

function ambilNota() {
  if (existsSync(p('nota.txt'))) {
    const t = readFileSync(p('nota.txt'), 'utf8').trim();
    if (t) return t;
  }
  return '';
}

const adaN = existsSync(p('notangka_be.json'));
const adaB = existsSync(p('data_lagu.json'));

if (!adaN || !adaB) {
  if (existsSync(p('public/data/n.enc'))) {
    console.log('[enkripsi] sumber tidak ada -> pakai n.enc yang sudah ada.');
    process.exit(0);
  }
  throw new Error('[enkripsi] notangka_be.json / data_lagu.json tidak ada.');
}

const notangka = JSON.parse(readFileSync(p('notangka_be.json'), 'utf8'));
const buku = JSON.parse(readFileSync(p('data_lagu.json'), 'utf8'));

const paket = { _: ambilNota(), notangka, buku };
const mentah = Buffer.from(JSON.stringify(paket), 'utf8');
const dipadat = gzipSync(mentah, { level: 9 });

const kunci = ambilKunci();
const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', kunci, iv);
const ct = Buffer.concat([cipher.update(dipadat), cipher.final()]);
const tag = cipher.getAuthTag();

writeFileSync(p('public/data/n.enc'), Buffer.concat([iv, ct, tag]));

const kb = (n) => (n / 1024).toFixed(0) + ' KB';
console.log(`[enkripsi] OK: ${notangka.length} lagu -> public/data/n.enc (${kb(dipadat.length)})`);
