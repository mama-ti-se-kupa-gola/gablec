import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DodajLadica } from '../components/DodajLadica';
import { ObrazacLadica, PodaciObrasca } from '../components/ObrazacLadica';
import { StatusBadge } from '../components/StatusBadge';
import {
  Button,
  Card,
  IconButton,
  Input,
  PressableScale,
  ScreenHeader,
  Segmented,
  T,
  useHaptika,
  usePotvrda,
  useToast,
} from '../components/kontrole';
import { danas, relativniNaziv } from '../lib/datum';
import { JELA, trazi, uStavku } from '../lib/jela';
import { idi, nazad } from '../lib/nav';
import { useStore } from '../lib/store';
import { COLORS as c, fmtGrama, fmtKcal, fmtKcalTocno, uObrok } from '../lib/theme';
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
  const insets = useSafeAreaInsets();
  const haptika = useHaptika();
  const toast = useToast();
  const { naoruzano, pokusaj } = usePotvrda();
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
    haptika('light');
    if (r.vrsta === 'menza') {
      setStavka(uStavku(r.jelo));
    } else {
      const j = r.jelo;
      setStavka({ name: j.name, kcal: j.kcal, protein: j.protein, carbs: j.carbs, fat: j.fat, source: 'custom', status: null });
    }
  }

  // Samo vlastita jela se mogu brisati. Postojeći unosi u dnevniku ostaju.
  function obrisi(j: CustomFood) {
    pokusaj(j.id, () => {
      obrisiVlastitoJelo(j.id);
      haptika('medium');
      toast('Jelo obrisano');
    });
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
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        data={rezultati}
        keyExtractor={(r) => r.kljuc}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 4, paddingHorizontal: 20, paddingBottom: insets.bottom + 40 }}
        ItemSeparatorComponent={Razmak}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <ScreenHeader
              title={obrok ? `Dodaj u ${uObrok(obrok)}` : 'Dodaj u dnevnik'}
              right={<IconButton name="close" size={38} onPress={nazad} label="Zatvori" />}
            />
            {datum && datum !== danas() ? (
              <T sub weight="semibold" size={14}>
                Za dan: {relativniNaziv(datum)}
              </T>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Button title="Novo jelo" icon="plus" variant="soft" small onPress={() => setObrazac('jelo')} style={{ flex: 1 }} />
              <Button title="Ručni unos" icon="pencil" variant="soft" small onPress={() => setObrazac('rucno')} style={{ flex: 1 }} />
            </View>
            <Input
              wrapStyle={{ marginTop: 14 }}
              bg={c.card}
              icon="search"
              value={upit}
              onChangeText={setUpit}
              placeholder="Traži jelo"
              autoCorrect={false}
              autoCapitalize="none"
            />
            <Segmented
              style={{ marginTop: 12 }}
              options={[
                { value: 'sve', label: 'Sva' },
                { value: 'menza', label: 'Menza' },
                { value: 'moja', label: `Moja jela (${state.customFoods.length})` },
              ]}
              value={filter}
              onChange={setFilter}
              odgodi
            />
          </View>
        }
        ListEmptyComponent={
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
            {filter === 'moja' && upit === '' ? (
              <>
                <T size={30}>🍳</T>
                <T sub size={14} center style={{ marginTop: 8 }}>
                  Još nemaš vlastitih jela.{'\n'}Dodaj jelo koje često jedeš.
                </T>
                <Button
                  title="Novo jelo"
                  small
                  variant="soft"
                  icon="plus"
                  onPress={() => setObrazac('jelo')}
                  style={{ marginTop: 14, paddingHorizontal: 18 }}
                />
              </>
            ) : (
              <>
                <T size={30}>🔍</T>
                <T sub size={14} center style={{ marginTop: 8 }}>
                  Ništa nije pronađeno.{'\n'}Pokušaj kraću riječ ili drukčije napisanu.
                </T>
              </>
            )}
          </Card>
        }
        renderItem={({ item }) => (
          <PressableScale onPress={() => dodajIzRetka(item)} scaleTo={0.98} accessibilityRole="button">
            <Card style={{ paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T weight="bold" size={16}>
                  {item.name}
                </T>
                {item.vrsta === 'menza' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                    <T faint weight="semibold" size={12}>
                      Menza
                    </T>
                    <StatusBadge status={item.jelo.status} napomena={item.jelo.note} kratko />
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                    <T weight="bold" size={12} color={c.primary}>
                      Moje jelo
                    </T>
                    <T faint weight="semibold" size={12}>
                      P {fmtGrama(item.jelo.protein)}   UH {fmtGrama(item.jelo.carbs)}   M {fmtGrama(item.jelo.fat)}
                    </T>
                  </View>
                )}
              </View>

              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <T
                  weight={item.vrsta === 'menza' && item.jelo.kcal === null ? 'semibold' : 'bold'}
                  size={item.vrsta === 'menza' && item.jelo.kcal === null ? 12.5 : 15}
                  color={item.vrsta === 'menza' && item.jelo.kcal === null ? c.faint : c.text}>
                  {item.vrsta === 'menza'
                    ? item.jelo.kcal === null
                      ? 'nema podataka'
                      : fmtKcal(item.jelo.kcal)
                    : fmtKcalTocno(item.jelo.kcal)}
                </T>
                {item.vrsta === 'menza' ? (
                  <Pressable onPress={() => idi(`/jelo/${item.jelo.id}`)} hitSlop={10} accessibilityRole="link">
                    <T weight="bold" size={13} color={c.primary}>
                      Detalji
                    </T>
                  </Pressable>
                ) : naoruzano === item.jelo.id ? (
                  <PressableScale
                    onPress={() => obrisi(item.jelo)}
                    accessibilityRole="button"
                    accessibilityLabel={`Potvrdi brisanje: ${item.name}`}
                    style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(248,113,113,0.14)', justifyContent: 'center' }}>
                    <T weight="bold" size={13} color={c.danger}>
                      Obriši?
                    </T>
                  </PressableScale>
                ) : (
                  <IconButton name="trash" size={30} bg={c.card2} color={c.faint} onPress={() => obrisi(item.jelo)} label={`Obriši ${item.name}`} />
                )}
              </View>
            </Card>
          </PressableScale>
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

function Razmak() {
  return <View style={{ height: 8 }} />;
}
