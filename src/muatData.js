const HEX = import.meta.env.VITE_DATA_KEY;

function hexKeBytes(hex) {
  const b = new Uint8Array(hex.length / 2);
  for (let i = 0; i < b.length; i++) b[i] = parseInt(hex.substr(i * 2, 2), 16);
  return b;
}

async function gunzip(buf) {
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('gzip');
    const stream = new Response(buf).body.pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  throw new Error('Browser tidak mendukung DecompressionStream.');
}

async function muatMentah() {
  // Mode dev: ambil JSON asli langsung (tanpa dekripsi), supaya bisa dibuka
  // dari HP lewat http://IP-laptop (crypto.subtle cuma ada di HTTPS/localhost).
  const ambil = (f) => fetch('/' + f).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [notangka, buku] = await Promise.all([ambil('notangka_be.json'), ambil('data_lagu.json')]);
  return notangka && buku ? { notangka, buku } : null;
}

export async function muatData() {
  if (import.meta.env.DEV) {
    const d = await muatMentah();
    if (d) return d;
  }
  if (!HEX || !/^[0-9a-fA-F]{64}$/.test(HEX)) {
    throw new Error('Kunci data tidak tersedia.');
  }
  const url = `${import.meta.env.BASE_URL}data/n.enc`;
  const paket = new Uint8Array(await fetch(url).then((r) => {
    if (!r.ok) throw new Error('Gagal mengambil data (' + r.status + ').');
    return r.arrayBuffer();
  }));

  const iv = paket.slice(0, 12);
  const sisa = paket.slice(12);

  const key = await crypto.subtle.importKey(
    'raw', hexKeBytes(HEX), { name: 'AES-GCM' }, false, ['decrypt']
  );
  let dipadat;
  try {
    dipadat = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sisa);
  } catch {
    throw new Error('Data gagal didekripsi.');
  }

  const d = JSON.parse(new TextDecoder().decode(await gunzip(dipadat)));
  if (d._) {
    console.log('%c' + d._, 'color:#7c3aed;font-size:13px;line-height:1.5;font-family:system-ui');
  }
  return { notangka: d.notangka, buku: d.buku };
}
