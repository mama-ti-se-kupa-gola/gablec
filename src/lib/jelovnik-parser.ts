// Čitanje jelovnika sa https://www.scvz.unizg.hr/jelovnik-varazdin/
// Ovaj je modul "čist" (ne dira mrežu ni memoriju), pa se lako testira.
//
// Pretpostavljeni izgled stranice (tekst nakon uklanjanja HTML-a):
//
//   Studentski jelovnik 14.11.2026.
//   Odaberi jelovnik po danima: 14.11.2026. 15.11.2026.
//   Ručak
//   1.
//   Juha od kostiju
//   ...
//   Vege
//   ...
//   Jela na narudžbu
//   ...
//   Večera
//   ...
//   (sljedeći dan: opet Ručak, Večera...)
//   Svaki meni sadrži kruh.
//
// Parser je namjerno tolerantan: ako stranica izgleda malo drukčije, bolje je
// vratiti manje podataka nego pasti. Ekran tada nudi "Otvori web stranicu".

export type VrstaOpcije = 'meni' | 'vege' | 'narudzba';

export type MenuOpcija = {
  oznaka: string; // "1.", "2.", "Vege", "Jela na narudžbu"
  vrsta: VrstaOpcije;
  stavke: string[]; // nazivi jela kako piše na webu
};

export type MenuObrokKey = 'dorucak' | 'rucak' | 'vecera';

export type MenuObrok = {
  obrok: MenuObrokKey;
  opcije: MenuOpcija[];
};

export type MenuDan = {
  datum: string; // 'YYYY-MM-DD'
  obroci: MenuObrok[];
};

// ---------- HTML u običan tekst ----------

const IMENOVANI: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  scaron: 'š',
  Scaron: 'Š',
  ccaron: 'č',
  Ccaron: 'Č',
  cacute: 'ć',
  Cacute: 'Ć',
  dstrok: 'đ',
  Dstrok: 'Đ',
  zcaron: 'ž',
  Zcaron: 'Ž',
  ndash: '–',
  mdash: '—',
  hellip: '…',
};

function dekodirajEntitete(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (cijeli, kod: string) => {
    if (kod[0] === '#') {
      const broj = kod[1] === 'x' || kod[1] === 'X' ? parseInt(kod.slice(2), 16) : parseInt(kod.slice(1), 10);
      return Number.isFinite(broj) && broj > 0 && broj < 0x110000 ? String.fromCodePoint(broj) : cijeli;
    }
    return IMENOVANI[kod] ?? cijeli;
  });
}

const BLOK_TAGOVI = new Set([
  'p', 'div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside', 'tr', 'table',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'hr', 'dl', 'dt', 'dd', 'figure',
]);

export function htmlUTekst(ulaz: string): string {
  // Ako je već običan tekst (npr. markdown), samo ga očisti.
  if (!/<[a-zA-Z!\/]/.test(ulaz)) return dekodirajEntitete(ulaz).replace(/\r/g, '');

  // Makni skripte, stilove i komentare
  const html = ulaz
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|head|svg)\b[\s\S]*?<\/\1\s*>/gi, '');

  const stog: { tip: 'ol' | 'ul'; n: number }[] = [];
  let out = '';
  for (const t of html.split(/(<[^>]+>)/)) {
    if (!t.startsWith('<')) {
      out += t.replace(/\s+/g, ' ');
      continue;
    }
    const m = /^<\s*(\/?)\s*([a-zA-Z0-9]+)/.exec(t);
    if (!m) continue;
    const zatvara = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (tag === 'br') {
      out += '\n';
    } else if (tag === 'ol' || tag === 'ul') {
      if (zatvara) stog.pop();
      else {
        const start = tag === 'ol' ? /\bstart\s*=\s*["']?(\d+)/i.exec(t) : null;
        stog.push({ tip: tag, n: start ? parseInt(start[1], 10) - 1 : 0 });
      }
      out += '\n';
    } else if (tag === 'li') {
      out += '\n';
      const vrh = stog[stog.length - 1];
      if (!zatvara && vrh) {
        vrh.n++;
        if (vrh.tip === 'ol') out += `${vrh.n}. `;
      }
    } else if (BLOK_TAGOVI.has(tag)) {
      out += '\n';
    }
  }
  return dekodirajEntitete(out).replace(/\r/g, '');
}

// ---------- Prepoznavanje redaka ----------

const norm = (s: string): string =>
  s
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9. ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const RANG: Record<MenuObrokKey, number> = { dorucak: 0, rucak: 1, vecera: 2 };

function prepoznajObrok(redak: string): MenuObrokKey | null {
  const n = norm(redak).replace(/[.:]+$/, '').trim();
  if (n === 'dorucak') return 'dorucak';
  if (n === 'rucak') return 'rucak';
  if (n === 'vecera') return 'vecera';
  return null;
}

function datumIzTeksta(redak: string): string[] {
  const rez: string[] = [];
  for (const m of redak.matchAll(/(\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{4})/g)) {
    const d = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    if (!rez.includes(d)) rez.push(d);
  }
  return rez;
}

function jeSamoDatumi(redak: string): boolean {
  return /^[\d.\s,;/|-]+$/.test(redak) && datumIzTeksta(redak).length > 0;
}

type Zaglavlje = { oznaka: string; vrsta: VrstaOpcije; prvaStavka: string | null };

function prepoznajOpciju(redak: string): Zaglavlje | null {
  // "1." ili "2. Juha ..." (broj, točka)
  let m = /^([1-9])\s*\.\s*(.*)$/.exec(redak);
  if (m && !/^\d/.test(m[2])) {
    return { oznaka: `${m[1]}.`, vrsta: 'meni', prvaStavka: m[2].trim() || null };
  }
  // "Meni 1" / "Obrok 2"
  m = /^(?:meni|obrok)\s*([1-9])\s*\.?\s*:?\s*$/i.exec(norm(redak));
  if (m) return { oznaka: `${m[1]}.`, vrsta: 'meni', prvaStavka: null };

  const n = norm(redak).replace(/[.:]+$/, '').trim();
  if (n === 'vege' || n === 'vegetarijanski' || n === 'vegetarijanski meni' || n === 'vegi') {
    return { oznaka: 'Vege', vrsta: 'vege', prvaStavka: null };
  }
  if (/^jela (na|po) narud/.test(n)) {
    return { oznaka: 'Jela na narudžbu', vrsta: 'narudzba', prvaStavka: null };
  }
  return null;
}

function ocistiStavku(redak: string): string {
  return redak
    .replace(/^[\s•·*\-–—]+/, '')
    .replace(/[\\*_`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const KRAJ = /svaki meni sadr[zž]i kruh|info linkovi|korisni linkovi/i;

// ---------- Glavna funkcija ----------

export function parsirajJelovnik(izvor: string): MenuDan[] {
  const tekst = htmlUTekst(izvor);
  const redci = tekst
    .split('\n')
    .map((r) => r.replace(/\s+/g, ' ').trim())
    .filter((r) => r.length > 0);

  // 1) Gdje počinje jelovnik i koji su dani dostupni?
  let pocetak = 0;
  const datumi: string[] = [];
  const iDani = redci.findIndex((r) => /odaberi jelovnik po danima/i.test(r));
  if (iDani >= 0) {
    pocetak = iDani + 1;
    for (const d of datumIzTeksta(redci[iDani])) if (!datumi.includes(d)) datumi.push(d);
    // datumi mogu biti u sljedećim recima (svaki link u svom retku)
    while (pocetak < redci.length && jeSamoDatumi(redci[pocetak])) {
      for (const d of datumIzTeksta(redci[pocetak])) if (!datumi.includes(d)) datumi.push(d);
      pocetak++;
    }
  }
  const iNaslov = redci.findIndex((r) => /studentski jelovnik/i.test(r) && datumIzTeksta(r).length > 0);
  if (iNaslov >= 0) {
    const d = datumIzTeksta(redci[iNaslov])[0];
    if (!datumi.includes(d)) datumi.unshift(d);
    if (iDani < 0) pocetak = iNaslov + 1;
  }
  if (datumi.length === 0) return [];
  datumi.sort();

  // 2) Prođi redak po redak
  const dani: MenuDan[] = [];
  let indeksDana = -1;
  let prethodniRang = 99;
  let obrok: MenuObrok | null = null;
  let opcija: MenuOpcija | null = null;

  for (let i = pocetak; i < redci.length; i++) {
    const redak = redci[i];
    if (KRAJ.test(redak)) break;

    const o = prepoznajObrok(redak);
    if (o) {
      // Isti ili raniji obrok nego prije = počeo je sljedeći dan
      if (RANG[o] <= prethodniRang) indeksDana++;
      prethodniRang = RANG[o];
      const datum = datumi[Math.min(indeksDana, datumi.length - 1)];
      if (indeksDana >= datumi.length) {
        // više blokova nego datuma: ne izmišljamo dane
        obrok = null;
        opcija = null;
        continue;
      }
      let dan = dani.find((d) => d.datum === datum);
      if (!dan) {
        dan = { datum, obroci: [] };
        dani.push(dan);
      }
      obrok = { obrok: o, opcije: [] };
      dan.obroci.push(obrok);
      opcija = null;
      continue;
    }

    if (!obrok) continue;

    const z = prepoznajOpciju(redak);
    if (z) {
      opcija = { oznaka: z.oznaka, vrsta: z.vrsta, stavke: [] };
      obrok.opcije.push(opcija);
      if (z.prvaStavka) {
        const s = ocistiStavku(z.prvaStavka);
        if (s) opcija.stavke.push(s);
      }
      continue;
    }

    if (opcija) {
      const s = ocistiStavku(redak);
      if (s && !jeSamoDatumi(s)) opcija.stavke.push(s);
    }
  }

  // 3) Makni prazne opcije i obroke
  for (const dan of dani) {
    for (const ob of dan.obroci) ob.opcije = ob.opcije.filter((x) => x.stavke.length > 0);
    dan.obroci = dan.obroci.filter((ob) => ob.opcije.length > 0);
  }
  return dani.filter((d) => d.obroci.length > 0);
}
