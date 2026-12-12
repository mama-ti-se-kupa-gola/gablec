import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseBroj } from '../lib/racun';
import { useStore } from '../lib/store';
import { PAD, TIP } from '../lib/stil';
import { COLORS } from '../lib/theme';
import { Mode } from '../lib/types';
import { Dugme, Kartica, Polje, obavijesti, potvrdi } from './kontrole';

const URL_KALKULATORA = 'https://www.calculator.net/calorie-calculator.html';

export function PostavkeEkran() {
  const { state, postaviMod, postaviCilj, obrisiSveUnose } = useStore();
  const [cilj, setCilj] = useState(state.goal !== null ? String(Math.round(state.goal)) : '');

  function spremiCilj() {
    if (cilj.trim() === '') {
      postaviCilj(null);
      obavijesti('Cilj uklonjen');
      return;
    }
    const n = parseBroj(cilj);
    if (n === null || n < 500 || n > 10000) {
      obavijesti('Neispravan cilj', 'Upiši broj kalorija između 500 i 10000, npr. 2200.');
      return;
    }
    postaviCilj(Math.round(n));
    obavijesti('Cilj spremljen', `Dnevni cilj: ${Math.round(n)} kcal.`);
  }

  async function obrisiDnevnik() {
    const n = state.entries.length;
    if (n === 0) {
      obavijesti('Dnevnik je već prazan');
      return;
    }
    if (await potvrdi('Obrisati cijeli dnevnik?', `Uklonit će se svih ${n} unosa. Ovo se ne može poništiti.`, 'Obriši sve')) {
      obrisiSveUnose();
    }
  }

  return (
    <ScrollView contentContainerStyle={s.sadrzaj} keyboardShouldPersistTaps="handled">
      <Text style={TIP.naslov}>Postavke</Text>

      <Text style={s.odjeljak}>Način rada</Text>
      <Kartica style={{ paddingVertical: 4 }}>
        <Opcija
          naslov="Samo menza"
          opis="Pretraga jela i jelovnik, bez dnevnika."
          aktivna={state.mode === 'menza'}
          onPress={() => postaviMod('menza' as Mode)}
        />
        <View style={s.crta} />
        <Opcija
          naslov="Menza + kalorijski dnevnik"
          opis="Uz menzu možeš bilježiti obroke i pratiti dnevni cilj."
          aktivna={state.mode === 'dnevnik'}
          onPress={() => postaviMod('dnevnik' as Mode)}
        />
      </Kartica>
      {state.mode === 'menza' && state.entries.length > 0 && (
        <Text style={[TIP.mali, { marginTop: 10 }]}>
          Tvoji unosi u dnevniku ostaju spremljeni i vratit će se kad opet uključiš dnevnik.
        </Text>
      )}

      <Text style={s.odjeljak}>Dnevni cilj kalorija</Text>
      <Kartica>
        <Polje value={cilj} onChangeText={setCilj} keyboardType="number-pad" placeholder="npr. 2200" />
        <Dugme naslov="Spremi cilj" onPress={spremiCilj} style={{ marginTop: 14 }} />
        <Pressable
          onPress={() => Linking.openURL(URL_KALKULATORA)}
          hitSlop={8}
          style={{ marginTop: 16, alignSelf: 'flex-start' }}>
          <Text style={s.poveznica}>Ne znaš koliko ti treba? Izračunaj na calculator.net</Text>
        </Pressable>
        <Text style={[TIP.mali, { marginTop: 6 }]}>Kalkulator otvara vanjsku stranicu. Njegove procjene su okvirne.</Text>
      </Kartica>

      {state.mode === 'dnevnik' && (
        <>
          <Text style={s.odjeljak}>Podaci</Text>
          <Kartica>
            <View style={s.podatak}>
              <Text style={TIP.tekst}>Unosa u dnevniku</Text>
              <Text style={TIP.broj}>{state.entries.length}</Text>
            </View>
            <View style={s.podatak}>
              <Text style={TIP.tekst}>Vlastitih jela</Text>
              <Text style={TIP.broj}>{state.customFoods.length}</Text>
            </View>
            <Text style={[TIP.mali, { marginTop: 8 }]}>Sve se sprema samo na ovom uređaju. Nigdje se ne šalje.</Text>
            <Dugme naslov="Obriši cijeli dnevnik" varijanta="opasnost" onPress={obrisiDnevnik} style={{ marginTop: 14 }} />
          </Kartica>
        </>
      )}

      <Text style={s.odjeljak}>O aplikaciji</Text>
      <Kartica>
        <Text style={TIP.tekst}>
          Studentski restoran Varaždin ne objavljuje nutritivne vrijednosti, pa ih ova aplikacija izračunava iz normativa
          jela (sastojci i gramaže) i prosječnih vrijednosti namirnica.
        </Text>
        <Text style={[TIP.tekst, { marginTop: 10 }]}>
          Normativi jela (sastojci i gramaže) izvučeni su iz menzinog AI asistenta „Jelica“.
        </Text>
        <Text style={[TIP.tekst, { marginTop: 10 }]}>
          Brojevi su procjene, ne mjerenja: stvarna vrijednost ovisi o pripremi i veličini porcije. Jela označena žuto ili
          crveno imaju nepotpune podatke ili grubu procjenu. Aplikacija nije medicinski savjet.
        </Text>
        <Text style={[TIP.tekst, { marginTop: 10 }]}>
          Neslužbena aplikacija: nije povezana sa Studentskim centrom, a jelovnik se čita s njihove javne web stranice.
        </Text>
      </Kartica>
    </ScrollView>
  );
}

function Opcija({
  naslov,
  opis,
  aktivna,
  onPress,
}: {
  naslov: string;
  opis: string;
  aktivna: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: aktivna }}
      style={({ pressed }) => [s.opcija, pressed && { opacity: 0.6 }]}>
      <View style={[s.radio, aktivna && { borderColor: COLORS.accent }]}>{aktivna && <View style={s.radioTocka} />}</View>
      <View style={{ flex: 1 }}>
        <Text style={[TIP.tekst, { fontWeight: '600' }]}>{naslov}</Text>
        <Text style={[TIP.sub, { marginTop: 2 }]}>{opis}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  sadrzaj: { paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 32 },
  odjeljak: { ...TIP.sekcija, marginTop: 26, marginBottom: 10 },
  crta: { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.line },
  opcija: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.hint,
    marginRight: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioTocka: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.accent },
  poveznica: { ...TIP.tekst, color: COLORS.accent, fontWeight: '600' },
  podatak: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
});
