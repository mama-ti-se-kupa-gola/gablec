import { MealKey, Status } from './types';

// Aplikacija je samo tamna: neutralno siva podloga, bijeli tekst i jedna svijetla
// lavanda-plava boja za glavne radnje (gumbi, aktivni tab, traka napretka).
// Zelena / žuta / crvena / siva koriste se samo za pouzdanost podataka o jelu.
export const COLORS = {
  bg: '#28282D', // podloga ekrana
  surface: '#34343A', // blokovi (kartice), ladice, polja za unos
  surface2: '#404047', // pritisnuto stanje, gumbi na kartici
  line: '#45454D', // tanke crte između redaka
  text: '#F5F5F7',
  sub: '#A8A8B2', // sporedni tekst
  hint: '#7E7E88', // placeholderi
  accent: '#D6DEFF', // glavna boja radnji
  onAccent: '#1A1A20', // tekst na glavnoj boji
  danger: '#FF7B72',
};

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
    color: '#7FD69E',
    tint: 'rgba(127,214,158,0.16)',
    title: 'Izračunato iz normativa',
    text: () =>
      'Vrijednosti su izračunate iz normativa menze (sastojci i gramaže), a ne laboratorijski izmjerene. Stvarna vrijednost ovisi o pripremi i veličini porcije i može malo odstupati.',
  },
  incomplete: {
    label: 'Nepotpun normativ',
    short: 'Nepotpun',
    color: '#F4C752',
    tint: 'rgba(244,199,82,0.16)',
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
    color: '#FF7B72',
    tint: 'rgba(255,123,114,0.16)',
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
    color: '#B0B0BA',
    tint: 'rgba(176,176,186,0.16)',
    title: 'Nema podataka',
    text: () =>
      'Za ovo jelo nemamo podatke jer se često mijenja ili ih menza ne navodi. Vrijednosti (npr. s ambalaže) možeš upisati ručno kad ga dodaješ u dnevnik.',
  },
};

// Od najpouzdanijeg do najmanje pouzdanog (za zbroj obroka)
export const STATUS_REDOSLIJED: Status[] = ['calculated', 'incomplete', 'estimate', 'manual'];

export const MEALS: { key: MealKey; label: string; u: string }[] = [
  { key: 'dorucak', label: 'Doručak', u: 'doručak' },
  { key: 'rucak', label: 'Ručak', u: 'ručak' },
  { key: 'uzina', label: 'Užina', u: 'užinu' },
  { key: 'vecera', label: 'Večera', u: 'večeru' },
  { key: 'ostalo', label: 'Ostalo', u: 'ostalo' },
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
