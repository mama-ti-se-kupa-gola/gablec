import { Entry, Stavka } from './types';

// Zbroj dnevnika. Makroi se zbrajaju samo tamo gdje postoje; ako neki unos
// nema makroe (npr. gruba procjena ili ručni unos samo s kalorijama), to se javlja.
export type Ukupno = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  nepotpuniMakroi: boolean;
  imaMenzu: boolean; // ima li približnih unosa iz menze (za prikaz "≈")
};

export function ukupno(unosi: Entry[]): Ukupno {
  const u: Ukupno = { kcal: 0, protein: 0, carbs: 0, fat: 0, nepotpuniMakroi: false, imaMenzu: false };
  for (const e of unosi) {
    u.kcal += e.kcal;
    if (e.protein === null || e.carbs === null || e.fat === null) u.nepotpuniMakroi = true;
    u.protein += e.protein ?? 0;
    u.carbs += e.carbs ?? 0;
    u.fat += e.fat ?? 0;
    if (e.source === 'menza' && e.status !== 'manual') u.imaMenzu = true;
  }
  return u;
}

// Vrijednosti stavke pomnožene brojem porcija. kcalRucno vrijedi samo kad stavka nema kalorije.
export function skaliraj(
  stavka: Stavka,
  porcije: number,
  kcalRucno: number | null = null
): { kcal: number; protein: number | null; carbs: number | null; fat: number | null } | null {
  const kcal = stavka.kcal ?? kcalRucno;
  if (kcal === null) return null;
  const k = (v: number | null) => (v === null ? null : Math.round(v * porcije * 10) / 10);
  return {
    kcal: Math.round(kcal * porcije * 10) / 10,
    protein: k(stavka.protein),
    carbs: k(stavka.carbs),
    fat: k(stavka.fat),
  };
}

// Pretvara tekst iz polja ("12,5" ili "12.5") u broj; prazno ili neispravno daje null.
export function parseBroj(tekst: string): number | null {
  const t = tekst.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
