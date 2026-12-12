import { JELA, bezKvacica } from './jela';
import { STATUS_REDOSLIJED } from './theme';
import { Jelo, Status } from './types';

// Ime jela na web stranici menze često se malo razlikuje od naziva u našoj bazi
// (npr. "Pekarski krumpir" / "Krumpir pekarski"). Ovdje ih povezujemo.

// Ujednačen oblik naziva: mala slova, bez kvačica i interpunkcije, jedan razmak.
export function normNaziv(s: string): string {
  return bezKvacica(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Ručno poznate zamjene (ključ je normiran naziv s weba, vrijednost je naziv u bazi).
const RUCNI_ALIASI: Record<string, string> = {
  'juha od kostiju': 'Juha od kosti',
  'juha od rajcica': 'Juha od rajčice',
  'bistra juha': 'Juha bistra',
  'pileci file sa zara': 'Pileći file na žaru',
  'pekarski krumpir': 'Krumpir pekarski',
  'kisela cikla': 'Salata od kis.cikle',
  'kiseli krastavci': 'Salata od kis. krastavaca',
  'salata od kupusa': 'Salata od svj. kupusa',
  'grasak u umaku s krumpirom': 'Grašak u umaku s restanim krumpirom',
  'pohana tikvica': 'Pohane tikvice',
  'cordon bleu': 'Punjeni panirani pileći file-Cordon Blue',
  'cordon blue': 'Punjeni panirani pileći file-Cordon Blue',
  'pileci becki odrezak': 'Panirani pileći file',
  'struca od fasiranog mesa': 'Kosana štruca',
  'lignje na zaru': 'Lignje na žaru ili pržene',
};

// Namjerno bez podataka (mijenjaju se ili ih nema na računu): ne pogađamo ih "približnim" podudaranjem.
const BEZ_PODATAKA = ['kruh', 'jabuka', 'naranca', 'jogurt', 'vocni jogurt', 'puding', 'kolac'];

function bigrami(s: string): string[] {
  const t = ` ${s} `;
  const r: string[] = [];
  for (let i = 0; i < t.length - 1; i++) r.push(t.slice(i, i + 2));
  return r;
}

// Dice koeficijent slicnosti dvaju tekstova, 0 do 1
export function slicnost(a: string, b: string): number {
  if (a === b) return 1;
  const A = bigrami(a);
  const B = bigrami(b);
  if (A.length === 0 || B.length === 0) return 0;
  const brojac = new Map<string, number>();
  for (const x of A) brojac.set(x, (brojac.get(x) ?? 0) + 1);
  let zajednicko = 0;
  for (const x of B) {
    const n = brojac.get(x) ?? 0;
    if (n > 0) {
      zajednicko++;
      brojac.set(x, n - 1);
    }
  }
  return (2 * zajednicko) / (A.length + B.length);
}

const PO_NAZIVU = new Map<string, Jelo>();
for (const j of JELA) {
  PO_NAZIVU.set(normNaziv(j.name), j);
  for (const a of j.aliases) PO_NAZIVU.set(normNaziv(a), j);
}

export const PRAG_SLICNOSTI = 0.9;

// Pronađi jelo u bazi za naziv s weba. Vraća null ako nema pouzdanog podudaranja.
export function nadjiJelo(nazivSWeba: string): Jelo | null {
  const n = normNaziv(nazivSWeba);
  if (!n) return null;
  if (BEZ_PODATAKA.some((b) => n === b || n.startsWith(b + ' '))) return null;

  const rucni = RUCNI_ALIASI[n];
  if (rucni) {
    const j = JELA.find((x) => x.name === rucni);
    if (j) return j;
  }

  const tocno = PO_NAZIVU.get(n);
  if (tocno) return tocno;

  let najbolje: Jelo | null = null;
  let najboljaSlicnost = 0;
  for (const [kljuc, jelo] of PO_NAZIVU) {
    const s = slicnost(n, kljuc);
    if (s > najboljaSlicnost) {
      najboljaSlicnost = s;
      najbolje = jelo;
    }
  }
  return najboljaSlicnost >= PRAG_SLICNOSTI ? najbolje : null;
}

// ---- Zbroj jedne opcije menija (npr. "1." = juha + glavno jelo + prilog + salata) ----

export type StavkaMenija = {
  naziv: string; // kako piše na webu
  jelo: Jelo | null; // pronađeno jelo ili null
};

export type ZbrojOpcije = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  status: Status; // najslabiji status među uračunatim stavkama
  neuracunato: string[]; // nazivi bez podataka
  brojUracunatih: number;
};

const SLABIJI = (a: Status, b: Status): Status =>
  STATUS_REDOSLIJED.indexOf(a) >= STATUS_REDOSLIJED.indexOf(b) ? a : b;

export function zbrojiOpciju(stavke: StavkaMenija[]): ZbrojOpcije {
  const z: ZbrojOpcije = {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    status: 'calculated',
    neuracunato: [],
    brojUracunatih: 0,
  };
  for (const s of stavke) {
    if (!s.jelo || s.jelo.kcal === null) {
      z.neuracunato.push(s.naziv);
      continue;
    }
    z.kcal += s.jelo.kcal;
    z.protein += s.jelo.protein ?? 0;
    z.carbs += s.jelo.carbs ?? 0;
    z.fat += s.jelo.fat ?? 0;
    z.status = SLABIJI(z.status, s.jelo.status);
    z.brojUracunatih++;
  }
  // Ako išta nedostaje, rezultat je najviše "nepotpun"
  if (z.neuracunato.length > 0) z.status = SLABIJI(z.status, 'incomplete');
  return z;
}
