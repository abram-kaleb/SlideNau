const LAPOR_URL = 'https://script.google.com/macros/s/AKfycbyQk0tP5IzsQ_RmmwI_w3rKYC_5Kw2oOJQazRpXxcR0RsYfaW-L44nJdHD5qeLrcU0o9Q/exec';

async function infoDevice() {
  const ua = navigator.userAgent || '';
  const d = {
    jenis: /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'Tablet'
      : /Mobi|Android|iPhone/i.test(ua) ? 'HP' : 'Laptop/PC',
    os: /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
      : /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'iPadOS' : /Windows/.test(ua) ? 'Windows'
      : /Mac OS X/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '?',
    browser: /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
      : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '?',
    layar: `${screen.width}×${screen.height}`,
    bahasa: navigator.language || '',
    zona: (Intl.DateTimeFormat().resolvedOptions().timeZone) || '',
    ua,
  };
  const m = ua.match(/Android [\d.]+; ([^;)]+)\)/);
  if (m && m[1] !== 'K') d.model = m[1].trim();
  try {
    const h = await navigator.userAgentData?.getHighEntropyValues(['model', 'platformVersion']);
    if (h?.model) d.model = h.model;
    if (h?.platformVersion) d.osVersi = h.platformVersion;
  } catch { }
  if (!d.osVersi) {
    const v = ua.match(/Android ([\d.]+)/) || ua.match(/OS (\d+[_\d]*) like Mac/);
    if (v) d.osVersi = v[1].replace(/_/g, '.');
  }
  return d;
}

async function infoIp() {
  try {
    const r = await fetch('https://ipwho.is/');
    const j = await r.json();
    if (j && j.ip) return { ip: j.ip, kota: [j.city, j.region].filter(Boolean).join(', '), negara: j.country || '', provider: j.connection?.isp || j.connection?.org || '' };
  } catch { }
  try {
    const j = await fetch('https://api.ipify.org?format=json').then((r) => r.json());
    return { ip: j.ip };
  } catch { }
  return {};
}

export async function laporUnduh(isi) {
  if (!LAPOR_URL || import.meta.env.DEV) return;
  try {
    const [device, ip] = await Promise.all([infoDevice(), infoIp()]);
    await fetch(LAPOR_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ ...isi, device, ip }),
    });
  } catch { }
}
