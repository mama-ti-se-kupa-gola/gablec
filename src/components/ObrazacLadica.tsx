import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { parseBroj } from '../lib/racun';
import { Button, Input, Sheet, T, useToast } from './kontrole';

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
  const toast = useToast();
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
      toast('Upiši naziv jela');
      return;
    }
    if (k === null) {
      toast('Upiši broj kalorija, npr. 450');
      return;
    }
    // Makronutrijenti su neobavezni: prazno polje = nepoznato (ne nula)
    const mak = (t: string) => (t.trim() === '' ? null : parseBroj(t));
    const p = mak(protein);
    const u = mak(carbs);
    const m = mak(fat);
    if ((protein.trim() !== '' && p === null) || (carbs.trim() !== '' && u === null) || (fat.trim() !== '' && m === null)) {
      toast('Makronutrijenti moraju biti brojevi');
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
    <Sheet visible={visible} onClose={onClose} title={vrsta === 'jelo' ? 'Novo vlastito jelo' : 'Ručni unos'}>
      <T sub size={14} style={{ lineHeight: 20 }}>
        {vrsta === 'jelo'
          ? 'Vrijednosti upiši za jednu porciju. Jelo ostaje spremljeno pa ga možeš opet dodavati, a možeš ga i obrisati.'
          : 'Jednokratni unos koji se ne sprema u popis jela.'}
      </T>

      <Input
        wrapStyle={{ marginTop: 18 }}
        label={vrsta === 'jelo' ? 'Naziv' : 'Naziv (neobavezno)'}
        value={naziv}
        onChangeText={setNaziv}
        placeholder="npr. Zobene pahuljice s mlijekom"
      />
      <Input
        wrapStyle={{ marginTop: 14 }}
        label="Kalorije (kcal) za jednu porciju"
        value={kcal}
        onChangeText={setKcal}
        keyboardType="decimal-pad"
        placeholder="npr. 350"
      />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <Input
          wrapStyle={{ flex: 1 }}
          label="Proteini (g)"
          value={protein}
          onChangeText={setProtein}
          keyboardType="decimal-pad"
          placeholder="—"
        />
        <Input
          wrapStyle={{ flex: 1 }}
          label="Ugljikoh. (g)"
          value={carbs}
          onChangeText={setCarbs}
          keyboardType="decimal-pad"
          placeholder="—"
        />
        <Input
          wrapStyle={{ flex: 1 }}
          label="Masti (g)"
          value={fat}
          onChangeText={setFat}
          keyboardType="decimal-pad"
          placeholder="—"
        />
      </View>
      <T faint size={12} style={{ marginTop: 8 }}>
        Makronutrijenti su neobavezni.
      </T>

      <Button title={vrsta === 'jelo' ? 'Spremi jelo' : 'Nastavi'} onPress={spremi} style={{ marginTop: 20 }} />
    </Sheet>
  );
}
