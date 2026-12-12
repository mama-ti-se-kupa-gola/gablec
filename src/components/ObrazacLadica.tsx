import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseBroj } from '../lib/racun';
import { PAD, TIP } from '../lib/stil';
import { Dugme, Ladica, Polje, obavijesti } from './kontrole';

// Obrazac za upis vlastitog jela ili jednokratnog ručnog unosa.
export type PodaciObrasca = {
  name: string;
  kcal: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

type Props = {
  visible: boolean;
  vrsta: 'jelo' | 'rucno';
  onClose: () => void;
  onSpremi: (podaci: PodaciObrasca) => void;
};

export function ObrazacLadica({ visible, vrsta, onClose, onSpremi }: Props) {
  const [naziv, setNaziv] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  useEffect(() => {
    if (visible) {
      setNaziv('');
      setKcal('');
      setProtein('');
      setCarbs('');
      setFat('');
    }
  }, [visible]);

  function spremi() {
    const k = parseBroj(kcal);
    if (vrsta === 'jelo' && naziv.trim() === '') {
      obavijesti('Fali naziv', 'Upiši naziv jela.');
      return;
    }
    if (k === null) {
      obavijesti('Fale kalorije', 'Upiši broj kalorija (npr. 450).');
      return;
    }
    // Makronutrijenti su neobavezni: prazno polje = nepoznato (ne nula)
    const mak = (t: string) => (t.trim() === '' ? null : parseBroj(t));
    const p = mak(protein);
    const u = mak(carbs);
    const m = mak(fat);
    if ((protein.trim() !== '' && p === null) || (carbs.trim() !== '' && u === null) || (fat.trim() !== '' && m === null)) {
      obavijesti('Neispravan broj', 'Makronutrijenti moraju biti brojevi (ili ih ostavi prazne).');
      return;
    }
    onSpremi({
      name: naziv.trim() || 'Ručni unos',
      kcal: k,
      protein: p,
      carbs: u,
      fat: m,
    });
  }

  return (
    <Ladica visible={visible} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.sadrzaj}>
        <Text style={TIP.sekcija}>{vrsta === 'jelo' ? 'Novo vlastito jelo' : 'Ručni unos'}</Text>
        <Text style={[TIP.sub, { marginTop: 6 }]}>
          {vrsta === 'jelo'
            ? 'Vrijednosti upiši za jednu porciju. Jelo ostaje spremljeno pa ga možeš opet dodavati, a možeš ga i obrisati.'
            : 'Jednokratni unos koji se ne sprema u popis jela.'}
        </Text>

        <Polje
          razmak={{ marginTop: 18 }}
          oznaka={vrsta === 'jelo' ? 'Naziv' : 'Naziv (neobavezno)'}
          value={naziv}
          onChangeText={setNaziv}
          placeholder="npr. Zobene pahuljice s mlijekom"
        />
        <Polje
          razmak={{ marginTop: 14 }}
          oznaka="Kalorije (kcal) za jednu porciju"
          value={kcal}
          onChangeText={setKcal}
          keyboardType="decimal-pad"
          placeholder="npr. 350"
        />
        <View style={s.makroi}>
          <Polje razmak={{ flex: 1 }} oznaka="Proteini (g)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" placeholder="neobavezno" />
          <Polje razmak={{ flex: 1 }} oznaka="Ugljikoh. (g)" value={carbs} onChangeText={setCarbs} keyboardType="decimal-pad" placeholder="neobavezno" />
          <Polje razmak={{ flex: 1 }} oznaka="Masti (g)" value={fat} onChangeText={setFat} keyboardType="decimal-pad" placeholder="neobavezno" />
        </View>

        <Dugme naslov={vrsta === 'jelo' ? 'Spremi jelo' : 'Nastavi'} onPress={spremi} style={{ marginTop: 22 }} />
        <Dugme naslov="Odustani" onPress={onClose} varijanta="tekst" style={{ marginTop: 4 }} />
      </ScrollView>
    </Ladica>
  );
}

const s = StyleSheet.create({
  sadrzaj: { paddingHorizontal: PAD, paddingTop: 22, paddingBottom: 32 },
  makroi: { flexDirection: 'row', gap: 14, marginTop: 14 },
});
