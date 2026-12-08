export const NAMA_TEMA = {
  advent: 'Advent', natal: 'Natal', sengsara: 'Sengsara', paskah: 'Paskah', pentakosta: 'Pentakosta',
  taonbaru: 'Taon Baru', pujian: 'Pujian', duka: 'Penghiburan', nikah: 'Pernikahan',
};

const RENTANG = [
  [1, 18, 'pujian'], [40, 49, 'advent'], [50, 63, 'natal'], [64, 70, 'taonbaru'], [71, 75, 'natal'],
  [76, 90, 'sengsara'], [91, 101, 'paskah'], [102, 107, 'pentakosta'], [108, 113, 'pujian'],
  [584, 588, 'pujian'], [589, 596, 'advent'], [597, 617, 'natal'], [618, 623, 'sengsara'],
  [624, 640, 'paskah'], [641, 646, 'pentakosta'], [647, 650, 'pujian'],
];

const KATA = {
  natal: [/\bnatal/g, /betlehem/g, /hatutubu/g, /\btubu\b/g, /posoposo/g, /panggagatan/g, /borngin na badia/g],
  advent: [/\badvent/g, /\bsion\b/g, /ro ma ho immanuel/g, /haroro ni tuhan/g, /hosian+a/g],
  sengsara: [/golgo?ta/g, /silang/g, /hasengsaraan/g, /\bduri\b/g, /mudarna/g, /mabugang/g],
  paskah: [/paska/g, /\bhehe\b/g, /mangolu muse/g, /talu hamatean/g, /monang.{0,20}hamatean/g],
  pentakosta: [/tondi po?a?rbadia/g, /tondi na badia/g, /pentakosta/g],
  taonbaru: [/taon na? ?imbaru/g, /taon baru/g, /sataon/g],
  nikah: [/saripe/g, /marbagas/g, /sabagas/g, /parbagason/g, /rumatangga/g, /\bripe\b/g],
  duka: [/marujung ngolu/g, /pangapul/g, /\bapul/g, /\bilu\b/g, /tangis/g, /hamatean/g, /\bmate\b/g, /tanoman/g, /sitaonon/g],
  pujian: [/puji/g, /olopolop/g, /pasangap/g, /haleluya/g, /las ni roha/g, /mauliate/g, /endehon/g, /\bsangap/g],
};
const UMUM = new Set(['pujian', 'duka']);
const URUT = Object.keys(KATA);

export const angkaNo = no => parseInt(String(no), 10) || 0;

export function temaSatuLagu(l) {
  const n = angkaNo(l.no);
  const r = RENTANG.find(([a, b]) => a <= n && n <= b);
  if (r) return r[2];
  const judul = String(l.judul || '').toLowerCase();
  const lirik = (l.isi || []).flatMap(b => b.lirik || []).join(' ').toLowerCase();
  let best = null, nilaiBest = 0;
  for (const k of URUT) {
    const s = KATA[k].reduce((jml, re) => jml + 3 * (judul.match(re) || []).length + (lirik.match(re) || []).length, 0);
    if (s < (UMUM.has(k) ? 3 : 2)) continue;
    const v = UMUM.has(k) ? s / 2 : s;
    if (v > nilaiBest) { best = k; nilaiBest = v; }
  }
  return best;
}

export const buatPetaTema = be => new Map((be || []).map(l => [String(l.no), temaSatuLagu(l)]));

export const PALET_TEMA = {
  advent: [['2A1B4A', '3F2A6B', 'C9B6F2', 'F3EEFF'], ['24183D', '3A2560', 'B89CEB', 'FFFFFF'], ['2E2347', '463566', 'D4C2F0', 'F5F0FF']],
  natal: [['5A1420', '7A1E2C', 'F2D38A', 'FFF6E6'], ['143D2A', '1E5A3D', 'F4C76A', 'FFFFFF'], ['3B1015', '5C1A22', 'E8B4B4', 'FFFFFF']],
  sengsara: [['2B2030', '45334C', 'D8BFD8', 'F5EEF5'], ['30222D', '4C3446', 'E3C1D6', 'FFFFFF'], ['252334', '3C3852', 'C9C3E6', 'FFFFFF']],
  paskah: [['1F3A2B', '2E5A40', 'F2DE8C', 'FFFFFF'], ['2A3B1A', '3F5A26', 'E8E2A0', 'FFFFF5'], ['16352F', '215047', 'F5E6A8', 'FFFFFF']],
  pentakosta: [['5A1E0E', '8A3214', 'FFC49A', 'FFFFFF'], ['4F1414', '7A2020', 'FFB08A', 'FFF4EE'], ['5C2A10', '8C4418', 'FFD2A8', 'FFFFFF']],
  taonbaru: [['10304A', '1B4B6E', '9FD8F5', 'FFFFFF'], ['0F3B36', '1A5A52', 'A6E8DC', 'FFFFFF'], ['172A55', '23407D', 'B7CCF5', 'FFFFFF']],
  pujian: [['4A2E0A', '6B4512', 'FFD77A', 'FFFFFF'], ['3D2410', '5E3A1A', 'F5C978', 'FFF8EC'], ['5A3A08', '7A5410', 'FFE299', 'FFFFFF']],
  duka: [['1E2A36', '2F4050', 'B9CCDD', 'F2F6FA'], ['232E38', '374655', 'C3D2DF', 'FFFFFF'], ['262B33', '3A424D', 'C8D0DA', 'FFFFFF']],
  nikah: [['4A1A2C', '6E2843', 'F7BCCD', 'FFFFFF'], ['3F1726', '612440', 'F0A9BF', 'FFF5F8'], ['512033', '7A3150', 'FFC9D8', 'FFFFFF']],
};
