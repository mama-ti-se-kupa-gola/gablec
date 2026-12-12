import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { danas, formatDatum, pomakni, relativniNaziv } from '../lib/datum';
import { idi } from '../lib/nav';
import { ukupno } from '../lib/racun';
import { useStore } from '../lib/store';
import { PAD, RADIUS, TIP } from '../lib/stil';
import { COLORS, MEALS, fmtGrama, fmtKcal, fmtKcalTocno, kcalBroj, uObrok } from '../lib/theme';
import { Entry } from '../lib/types';
import { StatusBadge } from './StatusBadge';
import { Kartica, OkruglaTipka, potvrdi } from './kontrole';

const fmtPorcije = (p: number) => String(p).replace('.', ',');

// Kalorije jednog unosa: iz menze (osim ručno upisanih) su približne, ostalo je točno.
const kcalUnosa = (e: Entry) =>
  e.source === 'menza' && e.status !== 'manual' ? fmtKcal(e.kcal) : fmtKcalTocno(e.kcal);

// Zbroj više unosa: "≈" i zaokruživanje samo ako među njima ima približnih vrijednosti iz menze.
const kcalZbroja = (unosi: Entry[]) => {
  const k = unosi.reduce((a, e) => a + e.kcal, 0);
  return unosi.some((e) => e.source === 'menza' && e.status !== 'manual') ? fmtKcal(k) : fmtKcalTocno(k);
};

const NAZIV_IZVORA = { menza: 'Menza', custom: 'Moje jelo', manual: 'Ručni unos' } as const;

export function Dnevnik({ onPostaviCilj }: { onPostaviCilj: () => void }) {
  const { state, obrisiUnos } = useStore();
  const [datum, setDatum] = useState(danas());

  const unosiDana = state.entries.filter((e) => e.date === datum);
  const zbroj = ukupno(unosiDana);
  const cilj = state.goal;
  const udio = cilj && cilj > 0 ? Math.min(1, zbroj.kcal / cilj) : 0;
  const iznad = cilj !== null && zbroj.kcal > cilj;
  const jeDanas = datum === danas();

  async function obrisi(e: Entry) {
    if (await potvrdi('Obrisati unos?', `„${e.name}“ će biti uklonjen iz dnevnika.`)) obrisiUnos(e.id);
  }

  return (
    <ScrollView contentContainerStyle={s.sadrzaj}>
      {/* Dan */}
      <View style={s.dan}>
        <View style={{ flex: 1 }}>
          <Text style={TIP.naslov}>{relativniNaziv(datum)}</Text>
          <Text style={[TIP.sub, { marginTop: 2 }]}>{formatDatum(datum)}</Text>
        </View>
        <View style={s.strelice}>
          <OkruglaTipka znak="‹" oznaka="Prethodni dan" onPress={() => setDatum((d) => pomakni(d, -1))} />
          <OkruglaTipka znak="›" oznaka="Sljedeći dan" onPress={() => setDatum((d) => pomakni(d, 1))} />
        </View>
      </View>
      {!jeDanas && (
        <Pressable onPress={() => setDatum(danas())} hitSlop={8} style={{ marginTop: 8, alignSelf: 'flex-start' }}>
          <Text style={s.poveznica}>Natrag na danas</Text>
        </Pressable>
      )}

      {/* Sažetak dana */}
      <Kartica style={{ marginTop: 20 }}>
        <Text style={TIP.sub}>Ukupno</Text>
        <View style={s.brojRedak}>
          <Text style={TIP.veliki}>
            {zbroj.imaMenzu ? '≈ ' : ''}
            {zbroj.imaMenzu ? kcalBroj(zbroj.kcal) : Math.round(zbroj.kcal)}
          </Text>
          <Text style={[TIP.tekst, { marginLeft: 6, color: COLORS.sub }]}>
            kcal{cilj !== null ? ` od ${Math.round(cilj)}` : ''}
          </Text>
        </View>

        {cilj !== null ? (
          <>
            <View style={s.traka}>
              <View
                style={[s.trakaPuna, { width: `${udio * 100}%`, backgroundColor: iznad ? COLORS.danger : COLORS.accent }]}
              />
            </View>
            <Text style={[TIP.sub, { marginTop: 8 }, iznad && { color: COLORS.danger }]}>
              {iznad
                ? `Iznad cilja za ${Math.round(zbroj.kcal - cilj)} kcal`
                : `Do cilja još ${Math.round(cilj - zbroj.kcal)} kcal`}
            </Text>
          </>
        ) : (
          <Pressable onPress={onPostaviCilj} hitSlop={8} style={{ marginTop: 6, alignSelf: 'flex-start' }}>
            <Text style={s.poveznica}>Postavi dnevni cilj</Text>
          </Pressable>
        )}

        <View style={s.makroi}>
          <Makro naziv="Proteini" vrijednost={fmtGrama(zbroj.protein)} />
          <Makro naziv="Ugljikohidrati" vrijednost={fmtGrama(zbroj.carbs)} />
          <Makro naziv="Masti" vrijednost={fmtGrama(zbroj.fat)} />
        </View>
        {zbroj.nepotpuniMakroi && (
          <Text style={[TIP.mali, { marginTop: 10 }]}>
            Makronutrijenti su djelomični: neki unosi (gruba procjena ili ručni unos) nemaju te podatke.
          </Text>
        )}
      </Kartica>

      {/* Obroci: zaglavlje je ujedno i gumb za dodavanje u taj obrok */}
      {MEALS.map((m) => {
        const unosi = unosiDana.filter((e) => e.meal === m.key);
        const dodaj = () => idi(`/dodaj?meal=${m.key}&date=${datum}`);
        return (
          <View key={m.key} style={s.obrok}>
            <Pressable
              onPress={dodaj}
              accessibilityRole="button"
              accessibilityLabel={`Dodaj u ${uObrok(m.key)}`}
              style={({ pressed }) => [
                s.obrokZaglavlje,
                unosi.length > 0 && s.obrokZaglavljeOtvoreno,
                pressed && { opacity: 0.85 },
              ]}>
              <Text style={s.obrokNaziv}>{m.label}</Text>
              <Text style={s.obrokKcal}>{unosi.length > 0 ? kcalZbroja(unosi) : ''}</Text>
              <OkruglaTipka znak="+" oznaka={`Dodaj u ${uObrok(m.key)}`} onPress={dodaj} velicina={34} tamna />
            </Pressable>

            {unosi.length > 0 && (
              <View style={s.obrokTijelo}>
                {unosi.map((e, i) => (
                  <View key={e.id} style={[s.unos, i > 0 && s.unosCrta]}>
                    <View style={{ flex: 1, paddingRight: 12 }}>
                      <Text style={TIP.tekst}>
                        {e.portions !== 1 ? `${fmtPorcije(e.portions)} × ` : ''}
                        {e.name}
                      </Text>
                      <View style={s.unosOznake}>
                        <Text style={TIP.mali}>{NAZIV_IZVORA[e.source]}</Text>
                        {e.status && <StatusBadge status={e.status} kratko />}
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={TIP.broj}>{kcalUnosa(e)}</Text>
                      <Pressable onPress={() => obrisi(e)} hitSlop={10} accessibilityLabel={`Obriši ${e.name}`}>
                        <Text style={s.obrisi}>Obriši</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

function Makro({ naziv, vrijednost }: { naziv: string; vrijednost: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={TIP.vrijednost}>{vrijednost}</Text>
      <Text style={TIP.mali}>{naziv}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sadrzaj: { paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 32 },
  dan: { flexDirection: 'row', alignItems: 'center' },
  strelice: { flexDirection: 'row', gap: 12 },
  poveznica: { ...TIP.tekst, color: COLORS.accent, fontWeight: '600' },
  brojRedak: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', marginTop: 2 },
  traka: { height: 10, borderRadius: 5, backgroundColor: COLORS.surface2, marginTop: 14, overflow: 'hidden' },
  trakaPuna: { height: 10, borderRadius: 5 },
  makroi: {
    flexDirection: 'row',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  obrok: { marginTop: 14 },
  obrokZaglavlje: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.kartica,
    paddingLeft: 20,
    paddingRight: 10,
    paddingVertical: 10,
    minHeight: 56,
  },
  obrokZaglavljeOtvoreno: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  obrokNaziv: { fontSize: 18, fontWeight: '700', color: COLORS.onAccent },
  obrokKcal: { flex: 1, fontSize: 16, fontWeight: '500', color: COLORS.onAccent, marginLeft: 10 },
  obrokTijelo: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: RADIUS.kartica,
    borderBottomRightRadius: RADIUS.kartica,
    paddingHorizontal: 18,
  },
  unos: { flexDirection: 'row', paddingVertical: 14 },
  unosCrta: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
  unosOznake: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' },
  obrisi: { ...TIP.mali, textDecorationLine: 'underline', marginTop: 8 },
});
