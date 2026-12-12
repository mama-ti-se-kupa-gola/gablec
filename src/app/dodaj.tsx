import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { DodajLadica } from '../components/DodajLadica';
import { ObrazacLadica, PodaciObrasca } from '../components/ObrazacLadica';
import { StatusBadge } from '../components/StatusBadge';
import { Dugme, KlizniSegmenti, Polje, potvrdi } from '../components/kontrole';
import { JELA, trazi, uStavku } from '../lib/jela';
import { idi, nazad } from '../lib/nav';
import { useStore } from '../lib/store';
import { PAD, TIP } from '../lib/stil';
import { danas, relativniNaziv } from '../lib/datum';
import { COLORS, fmtGrama, fmtKcal, fmtKcalTocno, uObrok } from '../lib/theme';
import { CustomFood, Jelo, MealKey, Stavka } from '../lib/types';

// Ekran "Dodaj u dnevnik": pretraga jela iz menze i vlastitih jela, novo jelo, ručni unos.
// Parametri (iz adrese): meal = obrok u koji dodajemo, date = dan.

type Redak =
  | { vrsta: 'menza'; kljuc: string; name: string; aliases: string[]; jelo: Jelo }
  | { vrsta: 'custom'; kljuc: string; name: string; aliases: string[]; jelo: CustomFood };

type Filter = 'sve' | 'menza' | 'moja';

const OBROCI: MealKey[] = ['dorucak', 'rucak', 'uzina', 'vecera', 'ostalo'];

export default function Dodaj() {
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const obrok = OBROCI.includes(params.meal as MealKey) ? (params.meal as MealKey) : undefined;
  const datum = typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : undefined;

  const { state, dodajVlastitoJelo, obrisiVlastitoJelo } = useStore();
  const [upit, setUpit] = useState('');
  const [filter, setFilter] = useState<Filter>('sve');
  const [stavka, setStavka] = useState<Stavka | null>(null);
  const [obrazac, setObrazac] = useState<'jelo' | 'rucno' | null>(null);

  // Spoji jela iz menze i vlastita u jedan popis
  const sva: Redak[] = [
    ...(filter !== 'menza'
      ? state.customFoods.map((j): Redak => ({ vrsta: 'custom', kljuc: `c-${j.id}`, name: j.name, aliases: [], jelo: j }))
      : []),
    ...(filter !== 'moja'
      ? JELA.map((j): Redak => ({ vrsta: 'menza', kljuc: `m-${j.id}`, name: j.name, aliases: j.aliases, jelo: j }))
      : []),
  ];
  const rezultati = trazi(upit, sva);

  function dodajIzRetka(r: Redak) {
    if (r.vrsta === 'menza') {
      setStavka(uStavku(r.jelo));
    } else {
      const j = r.jelo;
      setStavka({ name: j.name, kcal: j.kcal, protein: j.protein, carbs: j.carbs, fat: j.fat, source: 'custom', status: null });
    }
  }

  async function obrisi(j: CustomFood) {
    if (await potvrdi('Obrisati jelo?', `„${j.name}“ će biti uklonjeno iz tvojih jela. Postojeći unosi u dnevniku ostaju.`)) {
      obrisiVlastitoJelo(j.id);
    }
  }

  function spremiObrazac(p: PodaciObrasca) {
    if (obrazac === 'jelo') {
      const novo = dodajVlastitoJelo({ name: p.name, kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat });
      setStavka({ name: novo.name, kcal: novo.kcal, protein: novo.protein, carbs: novo.carbs, fat: novo.fat, source: 'custom', status: null });
    } else {
      setStavka({ name: p.name, kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat, source: 'manual', status: null });
    }
    setObrazac(null);
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: obrok ? `Dodaj u ${uObrok(obrok)}` : 'Dodaj u dnevnik' }} />
      <FlatList
        data={rezultati}
        keyExtractor={(r) => r.kljuc}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.popis}
        ListHeaderComponent={
          <View style={{ marginBottom: 6 }}>
            {datum && datum !== danas() && (
              <Text style={[TIP.sub, { marginBottom: 12 }]}>Dodaješ za dan: {relativniNaziv(datum)}.</Text>
            )}
            <View style={s.gumbi}>
              <Dugme naslov="Novo jelo" varijanta="sekundarno" onPress={() => setObrazac('jelo')} style={{ flex: 1 }} />
              <Dugme naslov="Ručni unos" varijanta="sekundarno" onPress={() => setObrazac('rucno')} style={{ flex: 1 }} />
            </View>
            <Polje
              razmak={{ marginTop: 16 }}
              value={upit}
              onChangeText={setUpit}
              placeholder="Traži jelo"
              autoCorrect={false}
              autoCapitalize="none"
            />
            <View style={{ marginTop: 12 }}>
              <KlizniSegmenti
                stavke={[
                  { kljuc: 'sve', naslov: 'Sva' },
                  { kljuc: 'menza', naslov: 'Menza' },
                  { kljuc: 'moja', naslov: `Moja jela (${state.customFoods.length})` },
                ]}
                aktivan={filter}
                onOdabir={setFilter}
                promjenaNakonAnimacije
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ marginTop: 28 }}>
            {filter === 'moja' && upit === '' ? (
              <>
                <Text style={TIP.tekst}>Još nemaš vlastitih jela.</Text>
                <Text style={[TIP.sub, { marginTop: 4 }]}>Gumbom „Novo jelo“ dodaj jelo koje često jedeš.</Text>
              </>
            ) : (
              <>
                <Text style={TIP.tekst}>Ništa nije pronađeno.</Text>
                <Text style={[TIP.sub, { marginTop: 4 }]}>Pokušaj kraću riječ ili drukčije napisanu.</Text>
              </>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => dodajIzRetka(item)} style={({ pressed }) => [s.redak, pressed && { opacity: 0.6 }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={TIP.jelo}>{item.name}</Text>

              {item.vrsta === 'menza' ? (
                <View style={s.oznake}>
                  <Text style={TIP.mali}>Menza</Text>
                  <StatusBadge status={item.jelo.status} napomena={item.jelo.note} kratko />
                </View>
              ) : (
                <View style={s.oznake}>
                  <Text style={[TIP.mali, { color: COLORS.text }]}>Moje jelo</Text>
                  <Text style={TIP.mali}>
                    P {fmtGrama(item.jelo.protein)}   UH {fmtGrama(item.jelo.carbs)}   M {fmtGrama(item.jelo.fat)}
                  </Text>
                </View>
              )}
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={item.vrsta === 'menza' && item.jelo.kcal === null ? TIP.mali : TIP.broj}>
                {item.vrsta === 'menza'
                  ? item.jelo.kcal === null
                    ? 'nema podataka'
                    : fmtKcal(item.jelo.kcal)
                  : fmtKcalTocno(item.jelo.kcal)}
              </Text>
              {item.vrsta === 'menza' ? (
                <Pressable onPress={() => idi(`/jelo/${item.jelo.id}`)} hitSlop={10}>
                  <Text style={s.manjaPoveznica}>Detalji</Text>
                </Pressable>
              ) : (
                // Samo vlastita jela se mogu brisati; jela iz menze nemaju gumb za brisanje.
                <Pressable onPress={() => obrisi(item.jelo)} hitSlop={10}>
                  <Text style={s.manjaPoveznica}>Obriši</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        )}
      />

      <ObrazacLadica visible={obrazac !== null} vrsta={obrazac ?? 'jelo'} onClose={() => setObrazac(null)} onSpremi={spremiObrazac} />
      <DodajLadica
        visible={stavka !== null}
        stavke={stavka ? [stavka] : []}
        pocetniObrok={obrok}
        pocetniDatum={datum}
        onClose={() => setStavka(null)}
        onDodano={nazad}
      />
    </View>
  );
}

const s = StyleSheet.create({
  popis: { paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 80 },
  gumbi: { flexDirection: 'row', gap: 12 },
  redak: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  oznake: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' },
  manjaPoveznica: { ...TIP.mali, color: COLORS.accent, fontWeight: '600', marginTop: 8 },
});
