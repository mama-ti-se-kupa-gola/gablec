import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { zamijeni } from '../lib/nav';
import { useStore } from '../lib/store';
import { PAD, RADIUS, TIP } from '../lib/stil';
import { COLORS } from '../lib/theme';
import { Mode } from '../lib/types';

// Prvo pokretanje: odabir načina rada (može se kasnije promijeniti u Postavkama).
export default function Onboarding() {
  const { postaviMod } = useStore();
  const insets = useSafeAreaInsets();

  function odaberi(mode: Mode) {
    postaviMod(mode);
    zamijeni('/');
  }

  return (
    <ScrollView
      style={{ backgroundColor: COLORS.bg }}
      contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: insets.top + 56, paddingBottom: insets.bottom + 32 }}>
      <Text style={s.naslov}>M-cal</Text>
      <Text style={[TIP.tekst, { color: COLORS.sub, marginTop: 14 }]}>
        Kalorije i makronutrijenti jela iz Studentskog restorana Varaždin. Menza ih ne objavljuje, pa ih računamo iz
        njezinih normativa.
      </Text>

      <Text style={[TIP.sekcija, { marginTop: 48, marginBottom: 14 }]}>Što ti treba?</Text>

      <View style={s.opcije}>
        <Opcija
          naslov="Samo menza"
          opis="Pretraži jela i vidi kalorije, proteine, ugljikohidrate i masti. Ništa se ne bilježi."
          onPress={() => odaberi('menza')}
        />
        <Opcija
          naslov="Menza + kalorijski dnevnik"
          opis="Uz pretragu jela bilježi što jedeš kroz dan (doručak, ručak, užina, večera) i prati dnevni cilj."
          onPress={() => odaberi('dnevnik')}
        />
      </View>

      <Text style={[TIP.mali, { marginTop: 22 }]}>Odabir možeš bilo kada promijeniti u Postavkama.</Text>
      <Text style={[TIP.mali, { marginTop: 4 }]}>Neslužbena aplikacija, nije povezana sa Studentskim centrom.</Text>
    </ScrollView>
  );
}

function Opcija({ naslov, opis, onPress }: { naslov: string; opis: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.opcija, pressed && { opacity: 0.75 }]}>
      <Text style={TIP.sekcija}>{naslov}</Text>
      <Text style={[TIP.sub, { marginTop: 6 }]}>{opis}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  naslov: { fontSize: 44, lineHeight: 50, fontWeight: '700', color: COLORS.text },
  opcije: { gap: 12 },
  opcija: { backgroundColor: COLORS.surface, borderRadius: RADIUS.kartica, padding: 20 },
});
