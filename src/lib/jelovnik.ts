import AsyncStorage from '@react-native-async-storage/async-storage';
import { danas } from './datum';
import { MenuDan, parsirajJelovnik } from './jelovnik-parser';

export const URL_JELOVNIKA = 'https://www.scvz.unizg.hr/jelovnik-varazdin/';

// Jelovnik se ne skuplja kroz vrijeme: prikazuje se samo ono što je na stranici menze
// u trenutku dohvata. Sprema se jedino zadnja dohvaćena stranica, i to samo zato da
// aplikacija bez interneta može pokazati današnji i sutrašnji jelovnik (prošli dani se nikad ne prikazuju).
const CACHE_KEY = 'menza-app:jelovnik:v2';
const STARI_CACHE_KEY = 'menza-app:jelovnik:v1'; // stara verzija koja je čuvala povijest, briše se
const TIMEOUT_MS = 15000;

export type Jelovnik = {
  dani: MenuDan[];
  dohvaceno: number | null; // kad je stranica zadnji put uspješno dohvaćena (ms)
};

export type Rezultat = Jelovnik & {
  greska: string | null; // poruka ako dohvat nije uspio
  izMemorije: boolean; // true = prikazujemo zadnju spremljenu stranicu, ne svježu
};

// Dani s jedne stranice, poredani po datumu (isti datum samo jednom)
export function samoStranica(dani: MenuDan[]): MenuDan[] {
  const mapa = new Map<string, MenuDan>();
  for (const d of dani) mapa.set(d.datum, d);
  return [...mapa.values()].sort((a, b) => a.datum.localeCompare(b.datum));
}

// Zadnja spremljena stranica, bez dana koji su već prošli
export async function ucitajSpremljeno(): Promise<Jelovnik> {
  try {
    const json = await AsyncStorage.getItem(CACHE_KEY);
    if (!json) return { dani: [], dohvaceno: null };
    const p = JSON.parse(json);
    if (!p || !Array.isArray(p.dani)) return { dani: [], dohvaceno: null };
    const t = danas();
    return {
      dani: samoStranica(p.dani as MenuDan[]).filter((d) => d.datum >= t),
      dohvaceno: typeof p.dohvaceno === 'number' ? p.dohvaceno : null,
    };
  } catch {
    return { dani: [], dohvaceno: null };
  }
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

// Dohvati stranicu menze i vrati točno ono što je na njoj.
// Ako dohvat ne uspije, vrati zadnju spremljenu stranicu (samo današnji i budući dani) uz poruku o grešci.
export async function osvjezi(): Promise<Rezultat> {
  AsyncStorage.removeItem(STARI_CACHE_KEY).catch(() => {});
  try {
    const tekst = await dohvatiTekst();
    const dani = samoStranica(parsirajJelovnik(tekst));
    if (dani.length === 0) {
      return {
        ...(await ucitajSpremljeno()),
        greska: 'Stranica je dohvaćena, ali nisam uspio pročitati jelovnik (možda su promijenili izgled).',
        izMemorije: true,
      };
    }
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
      ...(await ucitajSpremljeno()),
      greska: prekid
        ? 'Dohvat je trajao predugo. Provjeri internet.'
        : 'Ne mogu dohvatiti jelovnik. Provjeri internet vezu.',
      izMemorije: true,
    };
  }
}
