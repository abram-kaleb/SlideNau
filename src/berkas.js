const KEPALA = [83, 78, 65, 85];
const KUNCI = new TextEncoder().encode('SlideNau·HKBP·BukuEnde·notangka');

function acak(b) {
  const h = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) h[i] = b[i] ^ KUNCI[i % KUNCI.length] ^ ((i * 131) & 255);
  return h;
}

async function alir(b, Kelas, jenis) {
  const s = new Response(b).body.pipeThrough(new Kelas(jenis));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

export async function kemas(obj) {
  let isi = new TextEncoder().encode(JSON.stringify(obj));
  let gz = 0;
  if (typeof CompressionStream !== 'undefined') {
    try { isi = await alir(isi, CompressionStream, 'gzip'); gz = 1; } catch { }
  }
  const out = new Uint8Array(6 + isi.length);
  out.set(KEPALA, 0);
  out[4] = 1;
  out[5] = gz;
  out.set(acak(isi), 6);
  return out;
}

export async function bongkar(buf) {
  const b = new Uint8Array(buf);
  if (!KEPALA.every((x, i) => b[i] === x)) return JSON.parse(new TextDecoder().decode(b));
  let isi = acak(b.subarray(6));
  if (b[5] === 1) {
    if (typeof DecompressionStream === 'undefined') throw new Error('browser terlalu lama untuk membuka file ini');
    isi = await alir(isi, DecompressionStream, 'gzip');
  }
  return JSON.parse(new TextDecoder().decode(isi));
}

export function keBase64(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
