import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DodajLadica } from './DodajLadica';
import { StatusBadge } from './StatusBadge';
import { Dugme, Kartica, OkruglaTipka, Segmenti } from './kontrole';
import { danas, formatDatum, relativniNaziv } from '../lib/datum';
import { uStavku } from '../lib/jela';
import { Jelovnik, URL_JELOVNIKA, osvjezi, ucitajSpremljeno } from '../lib/jelovnik';
import { MenuDan, MenuObrokKey, MenuOpcija } from '../lib/jelovnik-parser';
import { StavkaMenija, nadjiJelo, zbrojiOpciju } from '../lib/mapiranje';
import { idi } from '../lib/nav';
import { useStore } from '../lib/store';
import { PAD, RADIUS, TIP } from '../lib/stil';
import { COLORS, STATUS, fmtGrama, fmtKcal, nazivObroka, uObrok } from '../lib/theme';
import { MealKey, Stavka } from '../lib/types';

// Jelovnik menze (danas i sutra) s izračunatim kalorijama za svaki meni.

const OBROK_KEYS: Record<MenuObrokKey, MealKey> = { dorucak: 'dorucak', rucak: 'rucak', vecera: 'vecera' };

function zadaniDan(dani: MenuDan[]): string | null {
  if (dani.length === 0) return null;
  const t = danas();
  const danasnji = dani.find((d) => d.datum === t);
  if (danasnji) return danasnji.datum;
  const buduci = dani.find((d) => d.datum > t);
  return (buduci ?? dani[dani.length - 1]).datum;
}

function nazivOpcije(o: MenuOpcija): string {
  if (o.vrsta === 'meni') return `Obrok ${o.oznaka.replace('.', '')}`;
  if (o.vrsta === 'vege') return 'Vege obrok';
  return 'Jela na narudžbu';
}

function fmtVrijeme(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getDate()}.${d.getMonth() + 1}. u ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function JelovnikEkran() {
  const { state } = useStore();
  const imaDnevnik = state.mode === 'dnevnik';

  const [jelovnik, setJelovnik] = useState<Jelovnik>({ dani: [], dohvaceno: null });
  const [greska, setGreska] = useState<string | null>(null);
  const [ucitava, setUcitava] = useState(true);
  const [odabraniDan, setOdabraniDan] = useState<string | null>(null);
  const [odabraniObrok, setOdabraniObrok] = useState<MenuObrokKey | null>(null);
  const [ladica, setLadica] = useState<{ naslov: string; stavke: Stavka[] } | null>(null);

  const osvjeziSve = useCallback(async () => {
    setUcitava(true);
    const r = await osvjezi();
    setJelovnik({ dani: r.dani, dohvaceno: r.dohvaceno });
    setGreska(r.greska);
    setUcitava(false);
  }, []);

  // Prvo odmah prikaži spremljeno (radi i bez interneta), pa osvježi s weba
  useEffect(() => {
    let aktivno = true;
    (async () => {
      const spremljeno = await ucitajSpremljeno();
      if (aktivno) setJelovnik(spremljeno);
      await osvjeziSve();
    })();
    return () => {
      aktivno = false;
    };
  }, [osvjeziSve]);

  // Koji dan i obrok se prikazuje
  const datum = odabraniDan && jelovnik.dani.some((d) => d.datum === odabraniDan) ? odabraniDan : zadaniDan(jelovnik.dani);
  const dan = jelovnik.dani.find((d) => d.datum === datum) ?? null;
  const dostupniObroci = dan ? dan.obroci : [];
  const poVremenu: MenuObrokKey = new Date().getHours() < 15 ? 'rucak' : 'vecera';
  const obrokKey =
    dostupniObroci.find((o) => o.obrok === odabraniObrok)?.obrok ??
    dostupniObroci.find((o) => o.obrok === poVremenu)?.obrok ??
    dostupniObroci[0]?.obrok ??
    null;
  const obrok = dostupniObroci.find((o) => o.obrok === obrokKey) ?? null;

  function otvoriDodavanje(naslov: string, stavke: Stavka[]) {
    setLadica({ naslov, stavke });
  }

  function stavkaZaDodati(st: StavkaMenija): Stavka {
    if (st.jelo) return uStavku(st.jelo);
    // Nepoznato jelo: korisnik ga može dodati i upisati kalorije ručno
    return { name: st.naziv, kcal: null, protein: null, carbs: null, fat: null, source: 'menza', status: 'manual' };
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.sadrzaj}
        refreshControl={
          <RefreshControl
            refreshing={ucitava}
            onRefresh={osvjeziSve}
            colors={[COLORS.onAccent]}
            progressBackgroundColor={COLORS.accent}
            tintColor={COLORS.accent}
          />
        }>
        <Text style={TIP.naslov}>Jelovnik</Text>

        {greska !== null && (
          <View style={s.greska}>
            <Text style={TIP.tekst}>{greska}</Text>
            {jelovnik.dohvaceno !== null && (
              <Text style={[TIP.sub, { marginTop: 4 }]}>
                Prikazujem spremljeni jelovnik od {fmtVrijeme(jelovnik.dohvaceno)}.
              </Text>
            )}
          </View>
        )}

        {dan === null ? (
          <Kartica style={{ marginTop: 16 }}>
            <Text style={TIP.sekcija}>{ucitava ? 'Učitavam jelovnik…' : 'Jelovnik nije dostupan'}</Text>
            {!ucitava && (
              <Text style={[TIP.sub, { marginTop: 8 }]}>
                Povuci prema dolje za ponovni pokušaj ili otvori web stranicu menze. Jelovnik obično objave za današnji i
                sutrašnji dan.
              </Text>
            )}
          </Kartica>
        ) : (
          <>
            <Segmenti
              style={{ marginTop: 14 }}
              stavke={jelovnik.dani.map((d) => ({ kljuc: d.datum, naslov: relativniNaziv(d.datum) }))}
              aktivan={datum}
              onOdabir={setOdabraniDan}
            />
            <Text style={[TIP.sub, { marginTop: 8, marginLeft: 4 }]}>{formatDatum(dan.datum)}</Text>

            <Segmenti
              style={{ marginTop: 12 }}
              stavke={dostupniObroci.map((o) => ({ kljuc: o.obrok, naslov: nazivObroka(OBROK_KEYS[o.obrok]) }))}
              aktivan={obrokKey}
              onOdabir={setOdabraniObrok}
            />

            {obrok?.opcije.map((opcija) => {
              const stavke: StavkaMenija[] = opcija.stavke.map((naziv) => ({ naziv, jelo: nadjiJelo(naziv) }));
              const jeNarudzba = opcija.vrsta === 'narudzba';
              const zbroj = zbrojiOpciju(stavke);
              const imaZbroj = !jeNarudzba && zbroj.brojUracunatih > 0;
              return (
                <Kartica key={opcija.oznaka} style={{ marginTop: 16 }}>
                  <View style={s.opcijaZaglavlje}>
                    <Text style={TIP.sekcija}>{nazivOpcije(opcija)}</Text>
                    {imaZbroj && <Text style={TIP.srednji}>{fmtKcal(zbroj.kcal)}</Text>}
                  </View>

                  {imaZbroj && (
                    <>
                      <View style={{ marginTop: 8 }}>
                        <StatusBadge status={zbroj.status} />
                      </View>
                      <View style={s.makroi}>
                        <Makro naziv="Proteini" v={fmtGrama(zbroj.protein)} />
                        <Makro naziv="Ugljikohidrati" v={fmtGrama(zbroj.carbs)} />
                        <Makro naziv="Masti" v={fmtGrama(zbroj.fat)} />
                      </View>
                    </>
                  )}

                  <View style={s.stavke}>
                    {stavke.map((st, i) => {
                      const meta = st.jelo ? STATUS[st.jelo.status] : STATUS.manual;
                      const kcal = st.jelo?.kcal ?? null;
                      return (
                        <View key={i} style={[s.stavka, i > 0 && s.stavkaCrta]}>
                          <Pressable
                            onPress={() => st.jelo && idi(`/jelo/${st.jelo.id}`)}
                            disabled={!st.jelo}
                            accessibilityRole={st.jelo ? 'link' : undefined}
                            style={({ pressed }) => [s.stavkaGlavno, pressed && { opacity: 0.6 }]}>
                            <View style={[s.tocka, { backgroundColor: meta.color }]} />
                            <Text style={[TIP.tekst, { flex: 1, paddingRight: 10 }]}>{st.naziv}</Text>
                            <Text style={kcal === null ? TIP.mali : TIP.broj}>
                              {kcal === null ? 'nema podataka' : fmtKcal(kcal)}
                            </Text>
                          </Pressable>
                          {imaDnevnik && (
                            <View style={{ marginLeft: 12 }}>
                              <OkruglaTipka
                                znak="+"
                                velicina={32}
                                oznaka={`Dodaj ${st.naziv} u dnevnik`}
                                onPress={() => otvoriDodavanje(st.naziv, [stavkaZaDodati(st)])}
                              />
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>

                  {!jeNarudzba && zbroj.neuracunato.length > 0 && (
                    <Text style={[TIP.mali, { marginTop: 10 }]}>
                      Nije uračunato (nema podataka): {zbroj.neuracunato.join(', ')}.
                    </Text>
                  )}
                  {jeNarudzba && (
                    <Text style={[TIP.mali, { marginTop: 10 }]}>Svako jelo se naručuje zasebno, pa zbroja nema.</Text>
                  )}

                  {imaDnevnik && imaZbroj && (
                    <Dugme
                      naslov={obrokKey ? `Dodaj cijeli obrok u ${uObrok(OBROK_KEYS[obrokKey])}` : 'Dodaj cijeli obrok'}
                      onPress={() => otvoriDodavanje(nazivOpcije(opcija), stavke.map(stavkaZaDodati))}
                      style={{ marginTop: 16 }}
                    />
                  )}
                </Kartica>
              );
            })}
          </>
        )}

        <Text style={[TIP.mali, { marginTop: 24 }]}>Svaki meni sadrži kruh. Njegove kalorije nisu uračunate.</Text>
        {jelovnik.dohvaceno !== null && greska === null && (
          <Text style={[TIP.mali, { marginTop: 4 }]}>Osvježeno {fmtVrijeme(jelovnik.dohvaceno)}.</Text>
        )}
        <Dugme
          naslov="Otvori web stranicu menze"
          varijanta="sekundarno"
          onPress={() => Linking.openURL(URL_JELOVNIKA)}
          style={{ marginTop: 16 }}
        />
        <Text style={[TIP.mali, { marginTop: 12 }]}>
          Jela prepoznajemo po nazivu s web stranice. Ako je nešto krivo prepoznato ili nedostaje, vjeruj stranici menze.
        </Text>
      </ScrollView>

      <DodajLadica
        visible={ladica !== null}
        stavke={ladica?.stavke ?? []}
        naslov={ladica?.naslov}
        pocetniDatum={datum ?? undefined}
        pocetniObrok={obrokKey ? OBROK_KEYS[obrokKey] : undefined}
        onClose={() => setLadica(null)}
      />
    </View>
  );
}

function Makro({ naziv, v }: { naziv: string; v: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[TIP.vrijednost, { fontSize: 18, lineHeight: 24 }]}>{v}</Text>
      <Text style={TIP.mali}>{naziv}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sadrzaj: { paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 32 },
  greska: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.polje,
    borderLeftWidth: 4,
    borderLeftColor: STATUS.incomplete.color,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  opcijaZaglavlje: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  makroi: { flexDirection: 'row', marginTop: 14 },
  stavke: { marginTop: 14, backgroundColor: COLORS.surface2, borderRadius: 16, paddingHorizontal: 12 },
  stavka: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  stavkaCrta: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
  stavkaGlavno: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  tocka: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
});
