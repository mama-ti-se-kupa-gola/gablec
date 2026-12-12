import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { danas, pomakni, relativniNaziv } from '../lib/datum';
import { parseBroj, skaliraj } from '../lib/racun';
import { useStore } from '../lib/store';
import { PAD, TIP } from '../lib/stil';
import { COLORS, MEALS, fmtKcal, fmtKcalTocno, uObrok, zadaniObrok } from '../lib/theme';
import { MealKey, NoviUnos, Stavka } from '../lib/types';
import { StatusBadge } from './StatusBadge';
import { Dugme, Ladica, Polje, Segmenti } from './kontrole';

// Ladica "Dodaj u dnevnik": broj porcija, obrok i dan.
// Prima jednu stavku (jedno jelo) ili više njih (cijeli meni iz jelovnika).

type Props = {
  visible: boolean;
  stavke: Stavka[];
  naslov?: string;
  pocetniDatum?: string;
  pocetniObrok?: MealKey;
  onClose: () => void;
  onDodano?: () => void;
};

const fmtPorcije = (p: number) => String(p).replace('.', ',');

export function DodajLadica({
  visible,
  stavke,
  naslov,
  pocetniDatum,
  pocetniObrok,
  onClose,
  onDodano,
}: Props) {
  const { dodajUnose } = useStore();
  const [porcije, setPorcije] = useState(1);
  const [obrok, setObrok] = useState<MealKey>('rucak');
  const [datum, setDatum] = useState(danas());
  const [kcalTekst, setKcalTekst] = useState('');

  // Svaki put kad se ladica otvori, vrati početne vrijednosti
  useEffect(() => {
    if (visible) {
      setPorcije(1);
      setObrok(pocetniObrok ?? zadaniObrok());
      setDatum(pocetniDatum ?? danas());
      setKcalTekst('');
    }
  }, [visible, pocetniObrok, pocetniDatum]);

  const jedna = stavke.length === 1;
  const trebaKcal = jedna && stavke[0].kcal === null;
  const kcalRucno = parseBroj(kcalTekst);

  const izracun = stavke.map((st) => ({ st, v: skaliraj(st, porcije, jedna ? kcalRucno : null) }));
  const valjane = izracun.filter((x) => x.v !== null);
  const preskoceno = izracun.filter((x) => x.v === null).map((x) => x.st.name);
  const zbroj = valjane.reduce((a, x) => a + (x.v ? x.v.kcal : 0), 0);
  const priblizno = valjane.some((x) => x.st.source === 'menza' && x.st.kcal !== null);

  function dodaj() {
    const unosi: NoviUnos[] = [];
    for (const { st, v } of valjane) {
      if (!v) continue;
      unosi.push({
        date: datum,
        meal: obrok,
        name: st.name,
        source: st.source,
        status: st.status,
        portions: porcije,
        kcal: v.kcal,
        protein: v.protein,
        carbs: v.carbs,
        fat: v.fat,
      });
    }
    if (unosi.length === 0) return;
    dodajUnose(unosi);
    onClose();
    onDodano?.();
  }

  return (
    <Ladica visible={visible} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.sadrzaj}>
        <Text style={TIP.sekcija}>{naslov ?? (jedna ? stavke[0].name : 'Dodaj u dnevnik')}</Text>

        {jedna && stavke[0].status && (
          <View style={{ marginTop: 10 }}>
            <StatusBadge status={stavke[0].status} napomena={stavke[0].napomena} />
          </View>
        )}

        {!jedna && (
          <View style={s.popis}>
            {izracun.map(({ st, v }, i) => (
              <View key={i} style={[s.redak, i > 0 && s.redakCrta]}>
                <Text style={[TIP.tekst, { flex: 1, paddingRight: 12 }, !v && { color: COLORS.sub }]}>{st.name}</Text>
                <Text style={v ? TIP.broj : TIP.mali}>{v ? fmtKcal(v.kcal) : 'bez podataka'}</Text>
              </View>
            ))}
          </View>
        )}

        {trebaKcal && (
          <Polje
            razmak={{ marginTop: 18 }}
            oznaka="Kalorije za jednu porciju (upiši ručno)"
            value={kcalTekst}
            onChangeText={setKcalTekst}
            keyboardType="decimal-pad"
            placeholder="npr. 650"
          />
        )}

        <Text style={s.oznaka}>Obrok</Text>
        <Segmenti
          stavke={MEALS.map((m) => ({ kljuc: m.key, naslov: m.label }))}
          aktivan={obrok}
          onOdabir={setObrok}
        />

        <View style={s.dvaStupca}>
          <View style={{ flex: 1 }}>
            <Text style={s.oznaka}>Porcije</Text>
            <View style={s.stepper}>
              <Korak znak="−" oznaka="Manje porcija" onPress={() => setPorcije((p) => Math.max(0.5, p - 0.5))} />
              <Text style={[TIP.vrijednost, s.stepVrijednost]}>{fmtPorcije(porcije)}</Text>
              <Korak znak="+" oznaka="Više porcija" onPress={() => setPorcije((p) => Math.min(20, p + 0.5))} />
            </View>
          </View>
          <View style={{ flex: 1.3 }}>
            <Text style={s.oznaka}>Dan</Text>
            <View style={s.stepper}>
              <Korak znak="‹" oznaka="Prethodni dan" onPress={() => setDatum((d) => pomakni(d, -1))} />
              <Text style={[TIP.jelo, s.stepVrijednost, { flex: 1 }]} numberOfLines={1}>
                {relativniNaziv(datum)}
              </Text>
              <Korak znak="›" oznaka="Sljedeći dan" onPress={() => setDatum((d) => pomakni(d, 1))} />
            </View>
          </View>
        </View>

        <View style={s.zbroj}>
          <Text style={TIP.sub}>Ukupno</Text>
          <Text style={TIP.srednji}>
            {valjane.length === 0 ? '—' : priblizno ? fmtKcal(zbroj) : fmtKcalTocno(zbroj)}
          </Text>
        </View>
        {preskoceno.length > 0 && !trebaKcal && (
          <Text style={[TIP.mali, { marginTop: 6 }]}>Bez podataka, neće se dodati: {preskoceno.join(', ')}.</Text>
        )}

        <Dugme
          naslov={
            valjane.length > 1
              ? `Dodaj ${valjane.length} jela u ${uObrok(obrok)}`
              : `Dodaj u ${uObrok(obrok)}`
          }
          onPress={dodaj}
          disabled={valjane.length === 0}
          style={{ marginTop: 18 }}
        />
        <Dugme naslov="Odustani" onPress={onClose} varijanta="tekst" style={{ marginTop: 4 }} />
      </ScrollView>
    </Ladica>
  );
}

function Korak({ znak, oznaka, onPress }: { znak: string; oznaka: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={oznaka}
      style={({ pressed }) => [s.korak, pressed && { opacity: 0.6 }]}>
      <Text style={s.korakTekst}>{znak}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  sadrzaj: { paddingHorizontal: PAD, paddingTop: 14, paddingBottom: 20 },
  popis: { marginTop: 12, backgroundColor: COLORS.surface2, borderRadius: 16, paddingHorizontal: 14 },
  redak: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  redakCrta: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
  oznaka: { ...TIP.mali, marginTop: 18, marginBottom: 8 },
  dvaStupca: { flexDirection: 'row', gap: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  korak: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  korakTekst: { fontSize: 24, lineHeight: 28, fontWeight: '600', color: COLORS.text },
  stepVrijednost: { minWidth: 48, textAlign: 'center' },
  zbroj: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 22,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
});
