import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { parseBroj } from '../lib/racun';
import { useStore } from '../lib/store';
import { COLORS as c } from '../lib/theme';
import { Mode } from '../lib/types';
import { Logo } from './Logo';
import { Icon } from './Icon';
import { Button, Card, Input, Row, Screen, SectionTitle, T, Toggle, useHaptika, usePotvrda, useToast } from './kontrole';

const URL_KALKULATORA = 'https://www.calculator.net/calorie-calculator.html';

// Postavke, složene kao u Postu: kartica na vrhu, odjeljci s ikonom i retci u karticama.
export function PostavkeEkran() {
  const { state, postaviMod, postaviCilj, postaviVibraciju, obrisiSveUnose } = useStore();
  const haptika = useHaptika();
  const toast = useToast();
  const { naoruzano, pokusaj } = usePotvrda();
  const [cilj, setCilj] = useState(state.goal !== null ? String(Math.round(state.goal)) : '');
  const verzija = Constants.expoConfig?.version ?? '1.0.0';

  function promijeniMod(mode: Mode) {
    if (state.mode === mode) return;
    postaviMod(mode);
    haptika('select');
  }

  function spremiCilj() {
    if (cilj.trim() === '') {
      postaviCilj(null);
      toast('Cilj uklonjen');
      return;
    }
    const n = parseBroj(cilj);
    if (n === null || n < 500 || n > 10000) {
      toast('Upiši broj između 500 i 10000, npr. 2200');
      return;
    }
    postaviCilj(Math.round(n));
    setCilj(String(Math.round(n)));
    haptika('success');
    toast(`Cilj spremljen: ${Math.round(n)} kcal`);
  }

  function obrisiDnevnik() {
    if (state.entries.length === 0) {
      toast('Dnevnik je već prazan');
      return;
    }
    pokusaj('dnevnik', () => {
      obrisiSveUnose();
      haptika('medium');
      toast('Dnevnik obrisan');
    });
  }

  return (
    <Screen title="Postavke">
      <Card style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <LinearGradient
          colors={c.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sparkle" size={22} color="#FFFFFF" fill />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T weight="heavy" size={16}>
            Sve je besplatno
          </T>
          <T sub size={13}>
            Bez reklama i bez računa. Podaci ostaju na ovom mobitelu.
          </T>
        </View>
      </Card>

      {/* Način rada */}
      <SectionTitle title="Način rada" icon="layers" />
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row
          emoji="🍽️"
          title="Samo menza"
          subtitle="Pretraga jela i jelovnik, bez dnevnika"
          selected={state.mode === 'menza'}
          onPress={() => promijeniMod('menza')}
          right={<Kvacica aktivna={state.mode === 'menza'} />}
        />
        <Row
          emoji="📒"
          title="Menza + kalorijski dnevnik"
          subtitle="Uz menzu bilježi obroke i prati dnevni cilj"
          selected={state.mode === 'dnevnik'}
          onPress={() => promijeniMod('dnevnik')}
          right={<Kvacica aktivna={state.mode === 'dnevnik'} />}
          last
        />
      </Card>
      {state.mode === 'menza' && state.entries.length > 0 ? (
        <T faint size={12} style={{ marginTop: 8 }}>
          Tvoji unosi u dnevniku ostaju spremljeni i vratit će se kad opet uključiš dnevnik.
        </T>
      ) : null}

      {/* Dnevni cilj */}
      <SectionTitle title="Dnevni cilj kalorija" icon="flag" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Input
            wrapStyle={{ flex: 1 }}
            value={cilj}
            onChangeText={setCilj}
            keyboardType="number-pad"
            placeholder="npr. 2200"
            accessibilityLabel="Dnevni cilj kalorija"
          />
          <T sub weight="bold" size={16}>
            kcal
          </T>
        </View>
        <Button title="Spremi cilj" onPress={spremiCilj} style={{ marginTop: 14 }} />
        <Pressable
          onPress={() => Linking.openURL(URL_KALKULATORA)}
          hitSlop={8}
          accessibilityRole="link"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16 }}>
          <T weight="semibold" size={14} color={c.primary} style={{ flexShrink: 1 }}>
            Ne znaš koliko ti treba? Izračunaj na calculator.net
          </T>
          <Icon name="external" size={14} color={c.primary} />
        </Pressable>
        <T faint size={12} style={{ marginTop: 6 }}>
          Kalkulator otvara vanjsku stranicu. Njegove procjene su okvirne.
        </T>
      </Card>

      {/* Osjećaj */}
      <SectionTitle title="Izgled i osjećaj" icon="palette" />
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Row
          icon="sparkle"
          title="Vibracija pri dodiru"
          subtitle="Lagane vibracije. Gablec nikad ne pušta zvukove."
          right={
            <Toggle
              value={state.haptics}
              onChange={(v) => {
                postaviVibraciju(v);
                if (v) haptika('select');
              }}
            />
          }
          last
        />
      </Card>

      {/* Podaci */}
      {state.mode === 'dnevnik' ? (
        <>
          <SectionTitle title="Tvoji podaci" icon="download" />
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <Row
              icon="calendar"
              title="Unosa u dnevniku"
              right={
                <T weight="heavy" size={16}>
                  {state.entries.length}
                </T>
              }
            />
            <Row
              icon="fork"
              title="Vlastitih jela"
              right={
                <T weight="heavy" size={16}>
                  {state.customFoods.length}
                </T>
              }
            />
            <Row
              icon="trash"
              tint={c.danger}
              title={naoruzano === 'dnevnik' ? 'Sigurno? Dodirni opet' : 'Obriši cijeli dnevnik'}
              subtitle="Svi unosi iz dnevnika. Vlastita jela ostaju."
              onPress={obrisiDnevnik}
              last
            />
          </Card>
          <T faint size={12} style={{ marginTop: 8 }}>
            Sve se sprema samo na ovom uređaju. Nigdje se ne šalje.
          </T>
        </>
      ) : null}

      {/* O aplikaciji */}
      <SectionTitle title="O aplikaciji" icon="info" />
      <Card>
        <T sub size={14} style={{ lineHeight: 20 }}>
          Studentski restoran Varaždin ne objavljuje nutritivne vrijednosti, pa ih ova aplikacija izračunava iz normativa
          jela (sastojci i gramaže) i prosječnih vrijednosti namirnica.
        </T>
        <T sub size={14} style={{ marginTop: 10, lineHeight: 20 }}>
          Normativi jela (sastojci i gramaže) izvučeni su iz menzinog AI asistenta „Jelica“.
        </T>
        <T sub size={14} style={{ marginTop: 10, lineHeight: 20 }}>
          Brojevi su procjene, ne mjerenja: stvarna vrijednost ovisi o pripremi i veličini porcije. Jela označena žuto ili
          crveno imaju nepotpune podatke ili grubu procjenu. Aplikacija nije medicinski savjet.
        </T>
        <T sub size={14} style={{ marginTop: 10, lineHeight: 20 }}>
          Neslužbena aplikacija: nije povezana sa Studentskim centrom, a jelovnik se čita s njihove javne web stranice.
        </T>
      </Card>

      <View style={{ alignItems: 'center', marginTop: 28 }}>
        <Logo size={18} />
        <T faint size={12} center style={{ marginTop: 6 }}>
          Verzija {verzija} · Besplatno{'\n'}Neslužbena aplikacija. Nije medicinski savjet.
        </T>
      </View>
    </Screen>
  );
}

function Kvacica({ aktivna }: { aktivna: boolean }) {
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: aktivna ? c.primary : 'transparent',
        borderWidth: aktivna ? 0 : 2,
        borderColor: c.faint,
      }}>
      {aktivna ? <Icon name="check" size={14} color={c.onPrimary} strokeWidth={3} /> : null}
    </View>
  );
}
