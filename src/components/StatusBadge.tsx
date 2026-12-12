import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { TIP } from '../lib/stil';
import { COLORS, STATUS } from '../lib/theme';
import { Status } from '../lib/types';
import { Dugme } from './kontrole';

// Oznaka koja pokazuje koliko je podatak pouzdan (točkica + naziv u boji statusa).
// Dodir na oznaku otvara objašnjenje.
type Props = {
  status: Status;
  napomena?: string;
  kratko?: boolean; // kratki naziv (za tijesne popise)
};

export function StatusBadge({ status, napomena = '', kratko = false }: Props) {
  const [otvoren, setOtvoren] = useState(false);
  const [prikaz] = useState(() => new Animated.Value(0)); // 0 = skriveno, 1 = prikazano
  const meta = STATUS[status];

  // Brzo pojavljivanje (140 ms) umjesto zadane, sporije animacije prozora
  useEffect(() => {
    if (!otvoren) return;
    prikaz.setValue(0);
    Animated.timing(prikaz, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [otvoren, prikaz]);

  function zatvori() {
    Animated.timing(prikaz, { toValue: 0, duration: 100, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(
      () => setOtvoren(false)
    );
  }

  return (
    <>
      <Pressable
        onPress={() => setOtvoren(true)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${meta.label}. Dodirni za objašnjenje.`}
        style={({ pressed }) => [s.oznaka, { backgroundColor: meta.tint, opacity: pressed ? 0.7 : 1 }]}>
        <View style={[s.tocka, { backgroundColor: meta.color }]} />
        <Text style={[TIP.znacka, { color: meta.color }]}>{kratko ? meta.short : meta.label}</Text>
      </Pressable>

      <Modal
        visible={otvoren}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={zatvori}>
        <Animated.View style={[s.pozadina, { opacity: prikaz }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={zatvori} accessibilityLabel="Zatvori" />
          {/* Dodir unutar kartice ne zatvara popup */}
          <Animated.View
            style={[
              s.kartica,
              { transform: [{ scale: prikaz.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] },
            ]}>
            <View style={s.naslovRedak}>
              <View style={[s.tocka, { backgroundColor: meta.color, width: 10, height: 10, borderRadius: 5 }]} />
              <Text style={[TIP.sekcija, { flex: 1 }]}>{meta.title}</Text>
            </View>
            <Text style={[TIP.tekst, { marginTop: 10 }]}>{meta.text(napomena)}</Text>
            <Dugme naslov="Razumijem" onPress={zatvori} style={{ marginTop: 20 }} />
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  oznaka: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tocka: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  pozadina: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 24,
  },
  kartica: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 22,
  },
  naslovRedak: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
