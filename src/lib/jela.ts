import raw from '../data/jela.json';
import { Jelo, Stavka } from './types';

// Sva jela iz menze (126). Ovo je samo za čitanje, nikad se ne mijenja ni briše.
export const JELA = raw as unknown as Jelo[];

export function nadjiJeloPoId(id: string | undefined): Jelo | undefined {
  if (!id) return undefined;
  return JELA.find((j) => j.id === id);
}

// "Šalša" -> "salsa", "Đuveč" -> "duvec": pretraga ne ovisi o kvačicama
export function bezKvacica(tekst: string): string {
  return tekst
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

// Traži po nazivu (i po alternativnim nazivima s web stranice menze).
// Sve upisane riječi moraju se pojaviti negdje u nazivu.
export function trazi<T extends { name: string; aliases?: string[] }>(
  upit: string,
  lista: T[]
): T[] {
  const rijeci = bezKvacica(upit).split(/\s+/).filter(Boolean);
  if (rijeci.length === 0) return lista;
  return lista.filter((j) => {
    const tekst = bezKvacica([j.name, ...(j.aliases ?? [])].join(' '));
    return rijeci.every((r) => tekst.includes(r));
  });
}

// Pretvara jelo iz menze u stavku koja se može dodati u dnevnik.
export function uStavku(j: Jelo): Stavka {
  return {
    name: j.name,
    kcal: j.kcal,
    protein: j.protein,
    carbs: j.carbs,
    fat: j.fat,
    source: 'menza',
    status: j.status,
    napomena: j.note,
    slug: j.id,
  };
}
