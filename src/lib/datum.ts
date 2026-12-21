// Datumi se u cijeloj aplikaciji spremaju kao tekst 'YYYY-MM-DD' (lokalno vrijeme).

const DANI = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const p2 = (n: number) => String(n).padStart(2, '0');

export function uIso(d: Date): string {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

export function danas(): string {
  return uIso(new Date());
}

// 12:00 da pomak ljetnog/zimskog vremena nikad ne promijeni dan
export function izIso(iso: string): Date {
  const [g, m, d] = iso.split('-').map(Number);
  return new Date(g, m - 1, d, 12, 0, 0);
}

export function pomakni(iso: string, dana: number): string {
  const d = izIso(iso);
  d.setDate(d.getDate() + dana);
  return uIso(d);
}

export function formatDatum(iso: string): string {
  const d = izIso(iso);
  return `${DANI[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}.`;
}

export function relativniNaziv(iso: string): string {
  const t = danas();
  if (iso === t) return 'Danas';
  if (iso === pomakni(t, -1)) return 'Jučer';
  if (iso === pomakni(t, 1)) return 'Sutra';
  return formatDatum(iso);
}

const PUNI_DANI = ['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'];

// "Srijeda"
export function puniNazivDana(iso: string): string {
  return PUNI_DANI[izIso(iso).getDay()];
}

// "23.12.2026."
export function samoDatum(iso: string): string {
  const d = izIso(iso);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}.`;
}
