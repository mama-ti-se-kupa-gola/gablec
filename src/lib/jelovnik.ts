import AsyncStorage from '@react-native-async-storage/async-storage';
import { danas, pomakni } from './datum';
import { MenuDan, parsirajJelovnik } from './jelovnik-parser';

export const URL_JELOVNIKA = 'https://www.scvz.unizg.hr/jelovnik-varazdin/';

const CACHE_KEY = 'menza-app:jelovnik:v1';
const ZADRZI_DANA = 21; // koliko dugo čuvamo stare jelovnike (stranica prikazuje samo danas i sutra)
const TIMEOUT_MS = 15000;

export type Jelovnik = {
  dani: MenuDan[];
  dohvaceno: number | null; // kad je zadnji put uspješno dohvaćeno (ms)
};

export type Rezultat = Jelovnik & {
  greska: string | null; // poruka ako osvježavanje nije uspjelo
  izMemorije: boolean; // true = prikazujemo spremljeno, ne svježe
};

export async function ucitajSpremljeno(): Promise<Jelovnik> {
  try {
    const json = await AsyncStorage.getItem(CACHE_KEY);
    if (!json) return { dani: [], dohvaceno: null };
    const p = JSON.parse(json);
    if (!p || !Array.isArray(p.dani)) return { dani: [], dohvaceno: null };
    return { dani: p.dani as MenuDan[], dohvaceno: typeof p.dohvaceno === 'number' ? p.dohvaceno : null };
  } catch {
    return { dani: [], dohvaceno: null };
  }
}

// Novi dani prepisuju stare s istim datumom; ostale zadržavamo (osim prestarih).
export function spoji(stari: MenuDan[], novi: MenuDan[], danasIso: string): MenuDan[] {
  const granica = pomakni(danasIso, -ZADRZI_DANA);
  const mapa = new Map<string, MenuDan>();
  for (const d of stari) mapa.set(d.datum, d);
  for (const d of novi) mapa.set(d.datum, d);
  return [...mapa.values()].filter((d) => d.datum >= granica).sort((a, b) => a.datum.localeCompare(b.datum));
}

async function dohvatiTekst(): Promise<string> {
  const kontrola = new AbortController();
  const timer = setTimeout(() => kontrola.abort(), TIMEOUT_MS);
  try {
    const odgovor = await fetch(URL_JELOVNIKA, {
      signal: kontrola.signal,
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });
    if (!odgovor.ok) throw new Error(`Stranica je vratila grešku ${odgovor.status}.`);
    return await odgovor.text();
  } finally {
    clearTimeout(timer);
  }
}

// Dohvati svježi jelovnik; ako ne uspije, vrati što imamo spremljeno uz poruku o grešci.
export async function osvjezi(): Promise<Rezultat> {
  const spremljeno = await ucitajSpremljeno();
  try {
    const tekst = await dohvatiTekst();
    const novi = parsirajJelovnik(tekst);
    if (novi.length === 0) {
      return {
        ...spremljeno,
        greska: 'Stranica je dohvaćena, ali nisam uspio pročitati jelovnik (možda su promijenili izgled).',
        izMemorije: true,
      };
    }
    const dani = spoji(spremljeno.dani, novi, danas());
    const rez: Jelovnik = { dani, dohvaceno: Date.now() };
    try {
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(rez));
    } catch {
      // spremanje nije kritično
    }
    return { ...rez, greska: null, izMemorije: false };
  } catch (e) {
    const prekid = e instanceof Error && e.name === 'AbortError';
    return {
      ...spremljeno,
      greska: prekid
        ? 'Dohvat je trajao predugo. Provjeri internet.'
        : 'Ne mogu dohvatiti jelovnik. Provjeri internet vezu.',
      izMemorije: true,
    };
  }
}
