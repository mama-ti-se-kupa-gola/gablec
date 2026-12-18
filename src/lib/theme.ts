import { MealKey, Status } from './types';

// Izgled je preuzet iz aplikacije Post (tema "True Black" s plavo-ljubičastim naglaskom).
// Aplikacija je samo tamna. Zelena / žuta / crvena / siva koriste se samo za pouzdanost
// podataka o jelu.
export const COLORS = {
  bg: '#000000',
  card: '#111114', // kartice
  card2: '#1A1A20', // polja, gumbi i blokovi unutar kartica
  border: '#22222A', // tanke crte
  text: '#F5F6FA',
  sub: '#9A9CA8', // sporedni tekst
  faint: '#5D5F6B', // najslabiji tekst, oznake
  track: '#1B1B22', // podloga traka i prstena
  primary: '#4F8CFF', // glavna boja radnji
  onPrimary: '#FFFFFF',
  primarySoft: 'rgba(79,140,255,0.16)',
  gradient: ['#3D7BFF', '#8B5CF6', '#D946EF'] as [string, string, string],
  // Kad je dnevni cilj premašen, prsten prelazi u ove boje
  gradientIznad: ['#FBBF24', '#F97316', '#EF4444'] as [string, string, string],
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  overlay: 'rgba(0,0,0,0.72)',
};

export const FONTS = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

export type FontWeightKey = keyof typeof FONTS;

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Boja na gradijentu s tri točke, t od 0 do 1. */
export function gradientAt(stops: [string, string, string], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [a, b] = clamped < 0.5 ? [stops[0], stops[1]] : [stops[1], stops[2]];
  const local = clamped < 0.5 ? clamped / 0.5 : (clamped - 0.5) / 0.5;
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * local));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

type StatusMeta = {
  label: string; // puni naziv značke
  short: string; // kratki naziv za popis
  color: string; // boja točkice i teksta
  tint: string; // blaga podloga značke
  title: string; // naslov popupa
  text: (napomena: string) => string; // tekst popupa
};

export const STATUS: Record<Status, StatusMeta> = {
  calculated: {
    label: 'Izračunato iz normativa',
    short: 'Normativ',
    color: '#34D399',
    tint: 'rgba(52,211,153,0.16)',
    title: 'Izračunato iz normativa',
    text: () =>
      'Vrijednosti su izračunate iz normativa menze (sastojci i gramaže), a ne laboratorijski izmjerene. Stvarna vrijednost ovisi o pripremi i veličini porcije i može malo odstupati.',
  },
  incomplete: {
    label: 'Nepotpun normativ',
    short: 'Nepotpun',
    color: '#FBBF24',
    tint: 'rgba(251,191,36,0.16)',
    title: 'Nepotpun normativ',
    text: (napomena) =>
      [
        'Normativ ovog jela je nepotpun.',
        napomena.trim(),
        'Vrijednost je zato manje pouzdana i može znatno odstupati od stvarne.',
      ]
        .filter((d) => d !== '')
        .join(' '),
  },
  estimate: {
    label: 'Gruba procjena',
    short: 'Procjena',
    color: '#F87171',
    tint: 'rgba(248,113,113,0.16)',
    title: 'Gruba procjena',
    text: (napomena) =>
      [
        'Menza za ovo jelo nema normativ (sastojke i gramaže). Prikazana kalorijska vrijednost je gruba procjena i može znatno odstupati.',
        napomena.trim(),
      ]
        .filter((d) => d !== '')
        .join(' '),
  },
  manual: {
    label: 'Upiši ručno',
    short: 'Ručno',
    color: '#9A9CA8',
    tint: 'rgba(154,156,168,0.16)',
    title: 'Nema podataka',
    text: () =>
      'Za ovo jelo nemamo podatke jer se često mijenja ili ih menza ne navodi. Vrijednosti (npr. s ambalaže) možeš upisati ručno kad ga dodaješ u dnevnik.',
  },
};

// Od najpouzdanijeg do najmanje pouzdanog (za zbroj obroka)
export const STATUS_REDOSLIJED: Status[] = ['calculated', 'incomplete', 'estimate', 'manual'];

export const MEALS: { key: MealKey; label: string; u: string; emoji: string }[] = [
  { key: 'dorucak', label: 'Doručak', u: 'doručak', emoji: '🌅' },
  { key: 'rucak', label: 'Ručak', u: 'ručak', emoji: '🍲' },
  { key: 'uzina', label: 'Užina', u: 'užinu', emoji: '🍎' },
  { key: 'vecera', label: 'Večera', u: 'večeru', emoji: '🌙' },
  { key: 'ostalo', label: 'Ostalo', u: 'ostalo', emoji: '🍪' },
];

export const nazivObroka = (key: MealKey): string =>
  MEALS.find((m) => m.key === key)?.label ?? key;

// Za rečenice "Dodaj u ručak", "Dodaj u užinu"
export const uObrok = (key: MealKey): string =>
  MEALS.find((m) => m.key === key)?.u ?? key;

// Koji obrok je najvjerojatniji s obzirom na doba dana
export function zadaniObrok(sada: Date = new Date()): MealKey {
  const sat = sada.getHours() + sada.getMinutes() / 60;
  if (sat < 10.5) return 'dorucak';
  if (sat < 15) return 'rucak';
  if (sat < 17.5) return 'uzina';
  if (sat < 21) return 'vecera';
  return 'ostalo';
}

// Menza: zaokruženo na 10 kcal sa znakom ≈ (ne obećavamo preciznost koje nema)
export const fmtKcal = (k: number | null): string =>
  k == null ? '—' : `≈ ${Math.round(k / 10) * 10} kcal`;

// Samo broj (zaokružen na 10), za velike prikaze gdje je "kcal" posebno
export const kcalBroj = (k: number): string => String(Math.round(k / 10) * 10);

// Vlastiti unosi: točna vrijednost koju je korisnik upisao
export const fmtKcalTocno = (k: number): string => `${Math.round(k)} kcal`;

export const fmtGrama = (g: number | null): string =>
  g == null ? '—' : `${Math.round(g)} g`;
