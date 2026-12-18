import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, RefreshControl, View } from 'react-native';

import { DodajLadica } from './DodajLadica';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';
import { Button, Card, Divider, FadeIn, IconButton, MiniStat, Screen, Segmented, T, useHaptika } from './kontrole';
import { danas, formatDatum, relativniNaziv } from '../lib/datum';
import { uStavku } from '../lib/jela';
import { Jelovnik, URL_JELOVNIKA, osvjezi, ucitajSpremljeno } from '../lib/jelovnik';
import { MenuDan, MenuObrokKey, MenuOpcija } from '../lib/jelovnik-parser';
import { StavkaMenija, nadjiJelo, zbrojiOpciju } from '../lib/mapiranje';
import { idi } from '../lib/nav';
import { useStore } from '../lib/store';
import { COLORS as c, STATUS, fmtGrama, fmtKcal, nazivObroka, uObrok } from '../lib/theme';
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
  const haptika = useHaptika();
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
    haptika('light');
    setLadica({ naslov, stavke });
  }

  function stavkaZaDodati(st: StavkaMenija): Stavka {
    if (st.jelo) return uStavku(st.jelo);
    // Nepoznato jelo: korisnik ga može dodati i upisati kalorije ručno
    return { name: st.naziv, kcal: null, protein: null, carbs: null, fat: null, source: 'menza', status: 'manual' };
  }

  return (
    <View style={{ flex: 1 }}>
      <Screen
        title="Jelovnik"
        right={
          <IconButton
            name="external"
            size={38}
            color={c.sub}
            onPress={() => Linking.openURL(URL_JELOVNIKA)}
            label="Otvori web stranicu menze"
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={ucitava}
            onRefresh={osvjeziSve}
            colors={[c.onPrimary]}
            progressBackgroundColor={c.primary}
            tintColor={c.primary}
          />
        }>
        {greska !== null ? (
          <Card style={{ marginTop: 8, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: STATUS.incomplete.tint,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="info" size={18} color={c.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <T weight="semibold" size={14.5}>
                {greska}
              </T>
              {jelovnik.dohvaceno !== null ? (
                <T sub size={13} style={{ marginTop: 4 }}>
                  Prikazujem spremljeni jelovnik od {fmtVrijeme(jelovnik.dohvaceno)}.
                </T>
              ) : null}
            </View>
          </Card>
        ) : null}

        {dan === null ? (
          <Card style={{ marginTop: 12, alignItems: 'center', paddingVertical: 28 }}>
            {ucitava ? (
              <>
                <ActivityIndicator color={c.primary} />
                <T sub size={14} style={{ marginTop: 12 }}>
                  Učitavam jelovnik…
                </T>
              </>
            ) : (
              <>
                <T size={30}>🗓️</T>
                <T weight="bold" size={17} style={{ marginTop: 8 }}>
                  Jelovnik nije dostupan
                </T>
                <T sub size={14} center style={{ marginTop: 6 }}>
                  Povuci prema dolje za ponovni pokušaj ili otvori web stranicu menze. Jelovnik obično objave za današnji
                  i sutrašnji dan.
                </T>
              </>
            )}
          </Card>
        ) : (
          <>
            <Segmented
              style={{ marginTop: 8 }}
              options={jelovnik.dani.map((d) => ({ value: d.datum, label: relativniNaziv(d.datum) }))}
              value={dan.datum}
              onChange={setOdabraniDan}
              odgodi
            />
            <T faint weight="semibold" size={12.5} style={{ marginTop: 8, marginLeft: 4 }}>
              {formatDatum(dan.datum)}
            </T>

            {obrokKey !== null ? (
              <Segmented
                style={{ marginTop: 10 }}
                options={dostupniObroci.map((o) => ({ value: o.obrok, label: nazivObroka(OBROK_KEYS[o.obrok]) }))}
                value={obrokKey}
                onChange={setOdabraniObrok}
                odgodi
              />
            ) : null}

            {obrok?.opcije.map((opcija, oi) => {
              const stavke: StavkaMenija[] = opcija.stavke.map((naziv) => ({ naziv, jelo: nadjiJelo(naziv) }));
              const jeNarudzba = opcija.vrsta === 'narudzba';
              const zbroj = zbrojiOpciju(stavke);
              const imaZbroj = !jeNarudzba && zbroj.brojUracunatih > 0;
              return (
                <FadeIn key={`${dan.datum}-${obrokKey}-${opcija.oznaka}`} delay={Math.min(oi, 6) * 50}>
                  <Card style={{ marginTop: 14 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <T weight="heavy" size={19} style={{ flex: 1 }}>
                        {nazivOpcije(opcija)}
                      </T>
                      {imaZbroj ? (
                        <T weight="heavy" size={19} style={{ fontVariant: ['tabular-nums'] }}>
                          {fmtKcal(zbroj.kcal)}
                        </T>
                      ) : null}
                    </View>

                    {imaZbroj ? (
                      <>
                        <View style={{ marginTop: 8 }}>
                          <StatusBadge status={zbroj.status} />
                        </View>
                        <View
                          style={{
                            flexDirection: 'row',
                            marginTop: 12,
                            paddingTop: 12,
                            borderTopWidth: 1,
                            borderTopColor: c.border,
                          }}>
                          <MiniStat label="Proteini" value={fmtGrama(zbroj.protein)} />
                          <MiniStat label="Ugljikohidrati" value={fmtGrama(zbroj.carbs)} />
                          <MiniStat label="Masti" value={fmtGrama(zbroj.fat)} />
                        </View>
                      </>
                    ) : null}

                    <View style={{ marginTop: 12, backgroundColor: c.card2, borderRadius: 16, paddingHorizontal: 12 }}>
                      {stavke.map((st, i) => {
                        const meta = st.jelo ? STATUS[st.jelo.status] : STATUS.manual;
                        const kcal = st.jelo?.kcal ?? null;
                        return (
                          <View key={i}>
                            {i > 0 ? <Divider /> : null}
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <Pressable
                                onPress={() => st.jelo && idi(`/jelo/${st.jelo.id}`)}
                                disabled={!st.jelo}
                                accessibilityRole={st.jelo ? 'link' : undefined}
                                style={({ pressed }) => [
                                  { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
                                  pressed && { opacity: 0.6 },
                                ]}>
                                <View style={{ width: 8, height: 8, borderRadius: 4, marginRight: 10, backgroundColor: meta.color }} />
                                <T weight="semibold" size={14.5} style={{ flex: 1, paddingRight: 10 }}>
                                  {st.naziv}
                                </T>
                                <T weight={kcal === null ? 'semibold' : 'bold'} size={kcal === null ? 12 : 14} color={kcal === null ? c.faint : c.text}>
                                  {kcal === null ? 'nema podataka' : fmtKcal(kcal)}
                                </T>
                              </Pressable>
                              {imaDnevnik ? (
                                <View style={{ marginLeft: 10 }}>
                                  <IconButton
                                    name="plus"
                                    size={30}
                                    bg={c.primarySoft}
                                    color={c.primary}
                                    label={`Dodaj ${st.naziv} u dnevnik`}
                                    onPress={() => otvoriDodavanje(st.naziv, [stavkaZaDodati(st)])}
                                  />
                                </View>
                              ) : null}
                            </View>
                          </View>
                        );
                      })}
                    </View>

                    {!jeNarudzba && zbroj.neuracunato.length > 0 ? (
                      <T faint size={12.5} style={{ marginTop: 10 }}>
                        Nije uračunato (nema podataka): {zbroj.neuracunato.join(', ')}.
                      </T>
                    ) : null}
                    {jeNarudzba ? (
                      <T faint size={12.5} style={{ marginTop: 10 }}>
                        Svako jelo se naručuje zasebno, pa zbroja nema.
                      </T>
                    ) : null}

                    {imaDnevnik && imaZbroj ? (
                      <Button
                        title={obrokKey ? `Dodaj cijeli obrok u ${uObrok(OBROK_KEYS[obrokKey])}` : 'Dodaj cijeli obrok'}
                        icon="plus"
                        variant="soft"
                        onPress={() => otvoriDodavanje(nazivOpcije(opcija), stavke.map(stavkaZaDodati))}
                        style={{ marginTop: 14 }}
                      />
                    ) : null}
                  </Card>
                </FadeIn>
              );
            })}
          </>
        )}

        <T faint size={12.5} style={{ marginTop: 22 }}>
          Svaki meni sadrži kruh. Njegove kalorije nisu uračunate.
        </T>
        {jelovnik.dohvaceno !== null && greska === null ? (
          <T faint size={12.5} style={{ marginTop: 4 }}>
            Osvježeno {fmtVrijeme(jelovnik.dohvaceno)}.
          </T>
        ) : null}
        <Button
          title="Otvori web stranicu menze"
          icon="external"
          variant="soft"
          small
          onPress={() => Linking.openURL(URL_JELOVNIKA)}
          style={{ marginTop: 16 }}
        />
        <T faint size={12} style={{ marginTop: 12 }}>
          Jela prepoznajemo po nazivu s web stranice. Ako je nešto krivo prepoznato ili nedostaje, vjeruj stranici menze.
        </T>
      </Screen>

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
