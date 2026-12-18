// Svi tipovi na jednom mjestu.

// Koliko je pouzdana vrijednost jela iz menze:
// calculated = izračunato iz normativa (zeleno)
// incomplete = nepotpun normativ (žuto)
// estimate   = gruba procjena bez normativa (crveno)
// manual     = nema podataka, korisnik upisuje ručno (sivo)
export type Status = 'calculated' | 'incomplete' | 'estimate' | 'manual';

// "menza" = samo pretraga jela, "dnevnik" = menza + kalorijski dnevnik
export type Mode = 'menza' | 'dnevnik';

export type MealKey = 'dorucak' | 'rucak' | 'uzina' | 'vecera' | 'ostalo';

export type Sastojak = {
  name: string;
  amount: number;
  unit: 'g' | 'kom';
  alt: boolean;
};

// Jelo iz menze (čita se iz data/jela.json, ne može se brisati)
export type Jelo = {
  id: string;
  name: string;
  category: string;
  status: Status;
  note: string;
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  ingredients: Sastojak[];
  aliases: string[];
};

// Vlastito jelo korisnika (vrijednosti su za jednu porciju, može se brisati)
export type CustomFood = {
  id: string;
  name: string;
  kcal: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

export type EntrySource = 'menza' | 'custom' | 'manual';

// Jedan unos u dnevniku. Vrijednosti su UKUPNE (već pomnožene s porcijama),
// a spremaju se u trenutku dodavanja, pa kasnije promjene jela ne mijenjaju povijest.
export type Entry = {
  id: string;
  date: string; // 'YYYY-MM-DD'
  meal: MealKey;
  name: string;
  source: EntrySource;
  status: Status | null; // samo za jela iz menze
  portions: number;
  kcal: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

export type NoviUnos = Omit<Entry, 'id'>;

export type AppState = {
  mode: Mode | null; // null = korisnik još nije odabrao (prvo pokretanje)
  goal: number | null; // dnevni cilj kcal
  customFoods: CustomFood[];
  entries: Entry[];
  haptics: boolean; // lagana vibracija pri dodiru
};

// Jedna stavka koju možemo dodati u dnevnik (iz menze ili vlastita)
export type Stavka = {
  name: string;
  kcal: number | null; // null = korisnik mora upisati
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  source: EntrySource;
  status: Status | null;
  napomena?: string; // objašnjenje uz status (prikazuje se u popupu)
  slug?: string; // id jela iz menze (za otvaranje detalja)
};
