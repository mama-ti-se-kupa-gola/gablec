import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { danas, pomakni, relativniNaziv } from '../lib/datum';
import { parseBroj, skaliraj } from '../lib/racun';
import { useStore } from '../lib/store';
import { COLORS as c, MEALS, fmtKcal, fmtKcalTocno, uObrok, zadaniObrok } from '../lib/theme';
import { MealKey, NoviUnos, Stavka } from '../lib/types';
import { StatusBadge } from './StatusBadge';
import { Button, Chip, Divider, IconButton, Input, Sheet, T, useHaptika, useToast } from './kontrole';

// Ladica "Dodaj u dnevnik": obrok, broj porcija i dan.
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

export function DodajLadica({ visible, stavke, naslov, pocetniDatum, pocetniObrok, onClose, onDodano }: Props) {
  const { dodajUnose } = useStore();
  const haptika = useHaptika();
  const toast = useToast();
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
    haptika('success');
    toast(`Dodano u ${uObrok(obrok)}`);
    onClose();
    onDodano?.();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={naslov ?? (jedna ? stavke[0].name : 'Dodaj u dnevnik')}>
      {jedna && stavke[0].status ? (
        <View style={{ marginBottom: 4 }}>
          <StatusBadge status={stavke[0].status} napomena={stavke[0].napomena} />
        </View>
      ) : null}

      {!jedna ? (
        <View style={{ backgroundColor: c.card2, borderRadius: 16, paddingHorizontal: 14 }}>
          {izracun.map(({ st, v }, i) => (
            <View key={i}>
              {i > 0 ? <Divider /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 }}>
                <T weight="semibold" size={15} color={v ? c.text : c.sub} style={{ flex: 1 }}>
                  {st.name}
                </T>
                <T weight={v ? 'bold' : 'semibold'} size={v ? 14 : 12.5} color={v ? c.text : c.faint}>
                  {v ? fmtKcal(v.kcal) : 'bez podataka'}
                </T>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {trebaKcal ? (
        <Input
          wrapStyle={{ marginTop: 14 }}
          label="Kalorije za jednu porciju (upiši ručno)"
          value={kcalTekst}
          onChangeText={setKcalTekst}
          keyboardType="decimal-pad"
          placeholder="npr. 650"
        />
      ) : null}

      <T sub weight="semibold" size={13} style={{ marginTop: 18, marginBottom: 10 }}>
        Obrok
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MEALS.map((m) => (
          <Chip
            key={m.key}
            label={`${m.emoji} ${m.label}`}
            active={obrok === m.key}
            onPress={() => {
              setObrok(m.key);
              haptika('select');
            }}
          />
        ))}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}>
        <T weight="semibold" style={{ flex: 1 }}>
          Porcije
        </T>
        <IconButton
          name="minus"
          size={34}
          bg={c.card2}
          label="Manje porcija"
          onPress={() => setPorcije((p) => Math.max(0.5, p - 0.5))}
        />
        <T weight="heavy" size={16} center style={{ width: 70 }}>
          {fmtPorcije(porcije)}
        </T>
        <IconButton
          name="plus"
          size={34}
          bg={c.card2}
          label="Više porcija"
          onPress={() => setPorcije((p) => Math.min(20, p + 0.5))}
        />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
        <T weight="semibold" style={{ flex: 1 }}>
          Dan
        </T>
        <IconButton
          name="chevronLeft"
          size={34}
          bg={c.card2}
          label="Prethodni dan"
          onPress={() => setDatum((d) => pomakni(d, -1))}
        />
        <T weight="heavy" size={16} center numberOfLines={1} style={{ width: 96 }}>
          {relativniNaziv(datum)}
        </T>
        <IconButton
          name="chevronRight"
          size={34}
          bg={c.card2}
          label="Sljedeći dan"
          onPress={() => setDatum((d) => pomakni(d, 1))}
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.card2,
          borderRadius: 16,
          padding: 14,
          marginTop: 18,
        }}>
        <T weight="semibold" style={{ flex: 1 }}>
          Ukupno
        </T>
        <T weight="heavy" size={20}>
          {valjane.length === 0 ? '—' : priblizno ? fmtKcal(zbroj) : fmtKcalTocno(zbroj)}
        </T>
      </View>
      {preskoceno.length > 0 && !trebaKcal ? (
        <T faint size={12.5} style={{ marginTop: 8 }}>
          Bez podataka, neće se dodati: {preskoceno.join(', ')}.
        </T>
      ) : null}

      <Button
        title={valjane.length > 1 ? `Dodaj ${valjane.length} jela u ${uObrok(obrok)}` : `Dodaj u ${uObrok(obrok)}`}
        icon="plus"
        onPress={dodaj}
        disabled={valjane.length === 0}
        style={{ marginTop: 20 }}
      />
    </Sheet>
  );
}
