import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';

import { COLORS as c, STATUS } from '../lib/theme';
import { Status } from '../lib/types';
import { Button, T } from './kontrole';

// Oznaka koja pokazuje koliko je podatak pouzdan (točkica i naziv u boji statusa).
// Dodir na oznaku otvara kratko objašnjenje.
type Props = {
  status: Status;
  napomena?: string;
  kratko?: boolean; // kratki naziv (za tijesne popise)
};

export function StatusBadge({ status, napomena = '', kratko = false }: Props) {
  const [otvoren, setOtvoren] = useState(false);
  const [prikaz] = useState(() => new Animated.Value(0)); // 0 = skriveno, 1 = prikazano
  const meta = STATUS[status];
  const skala = useMemo(() => prikaz.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }), [prikaz]);

  // Brzo pojavljivanje (140 ms) umjesto zadane, sporije animacije prozora
  useEffect(() => {
    if (!otvoren) return;
    prikaz.setValue(0);
    Animated.timing(prikaz, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [otvoren, prikaz]);

  function zatvori() {
    Animated.timing(prikaz, { toValue: 0, duration: 100, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() =>
      setOtvoren(false)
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
        <T weight="bold" size={11.5} color={meta.color}>
          {kratko ? meta.short : meta.label}
        </T>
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
          <Animated.View style={[s.kartica, { transform: [{ scale: skala }] }]}>
            <View style={s.naslovRedak}>
              <View style={[s.krug, { backgroundColor: meta.tint }]}>
                <View style={[s.tocka, { backgroundColor: meta.color, width: 12, height: 12, borderRadius: 6, marginRight: 0 }]} />
              </View>
              <T weight="heavy" size={20} style={{ flex: 1 }}>
                {meta.title}
              </T>
            </View>
            <T sub size={15} style={{ marginTop: 14, lineHeight: 22 }}>
              {meta.text(napomena)}
            </T>
            <Button title="Razumijem" onPress={zatvori} style={{ marginTop: 22 }} />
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
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tocka: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  pozadina: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    padding: 24,
  },
  kartica: {
    backgroundColor: c.card,
    borderRadius: 24,
    padding: 22,
  },
  naslovRedak: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  krug: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
