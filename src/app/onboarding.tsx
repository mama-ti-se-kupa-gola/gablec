import React, { useEffect, useState } from 'react';
import { BackHandler, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { Ring } from '../components/Ring';
import { Button, FadeIn, PressableScale, T, useHaptika } from '../components/kontrole';
import { zamijeni } from '../lib/nav';
import { useStore } from '../lib/store';
import { COLORS as c } from '../lib/theme';
import { Mode } from '../lib/types';

// Prvo pokretanje, kao u Postu: dobrodošlica, pa odabir načina rada
// (može se kasnije promijeniti u Postavkama).

const NACINI: { v: Mode; e: string; t: string; d: string }[] = [
  {
    v: 'menza',
    e: '🍽️',
    t: 'Samo menza',
    d: 'Pretraži jela i vidi kalorije, proteine, ugljikohidrate i masti. Ništa se ne bilježi.',
  },
  {
    v: 'dnevnik',
    e: '📒',
    t: 'Menza + kalorijski dnevnik',
    d: 'Uz pretragu jela bilježi što jedeš kroz dan (doručak, ručak, užina, večera) i prati dnevni cilj.',
  },
];

export default function Onboarding() {
  const { postaviMod } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const haptika = useHaptika();
  const [korak, setKorak] = useState(0);
  const [nacin, setNacin] = useState<Mode | null>(null);

  // Tipka "natrag" na drugom koraku vraća na prvi
  useEffect(() => {
    if (korak === 0) return;
    const pretplata = BackHandler.addEventListener('hardwareBackPress', () => {
      setKorak(0);
      return true;
    });
    return () => pretplata.remove();
  }, [korak]);

  function zavrsi() {
    if (!nacin) return;
    postaviMod(nacin);
    haptika('success');
    zamijeni('/');
  }

  const tockice = (
    <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 18 }}>
      {[0, 1].map((i) => (
        <View
          key={i}
          style={{ width: i === korak ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: i <= korak ? c.primary : c.card2 }}
        />
      ))}
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 16, paddingHorizontal: 24, paddingBottom: insets.bottom + 24 }}>
      {korak > 0 ? tockice : null}

      {korak === 0 ? (
        <FadeIn key="k0" style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ alignItems: 'center', marginTop: 10 }}>
            <Ring size={Math.min(width - 80, 240)} progress={0.68}>
              <T size={28}>🍲</T>
              <T sub weight="semibold" size={13}>
                Danas pojedeno
              </T>
              <T weight="heavy" size={30}>
                ≈ 1480
              </T>
            </Ring>
          </View>
          <View style={{ alignItems: 'center', marginTop: 32 }}>
            <Logo size={34} />
          </View>
          <T weight="heavy" size={24} center style={{ marginTop: 8 }}>
            Kalorije iz menze.
          </T>
          <T sub size={15.5} center style={{ marginTop: 10, lineHeight: 22 }}>
            Kalorije i makronutrijenti jela iz Studentskog restorana Varaždin. Menza ih ne objavljuje, pa ih računamo iz
            njezinih normativa.
          </T>
          <View style={{ flex: 1 }} />
          <Button
            title="Kreni"
            onPress={() => {
              haptika('select');
              setKorak(1);
            }}
            style={{ marginTop: 32 }}
          />
          <T faint size={12} center style={{ marginTop: 12 }}>
            Neslužbena aplikacija, nije povezana sa Studentskim centrom.
          </T>
        </FadeIn>
      ) : (
        <FadeIn key="k1" style={{ flex: 1 }}>
          <T weight="heavy" size={28}>
            Što ti treba?
          </T>
          <T sub size={15} style={{ marginTop: 6, marginBottom: 22 }}>
            Odabir možeš bilo kada promijeniti u Postavkama.
          </T>
          <View style={{ gap: 10 }}>
            {NACINI.map((n) => {
              const odabran = nacin === n.v;
              return (
                <PressableScale
                  key={n.v}
                  scaleTo={0.98}
                  onPress={() => {
                    setNacin(n.v);
                    haptika('select');
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: odabran }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 14,
                      padding: 16,
                      borderRadius: 20,
                      backgroundColor: odabran ? c.primarySoft : c.card,
                      borderWidth: 2,
                      borderColor: odabran ? c.primary : 'transparent',
                    }}>
                    <T size={28}>{n.e}</T>
                    <View style={{ flex: 1 }}>
                      <T weight="bold" size={17}>
                        {n.t}
                      </T>
                      <T sub size={13} style={{ marginTop: 2, lineHeight: 18 }}>
                        {n.d}
                      </T>
                    </View>
                    {odabran ? <Icon name="check" size={20} color={c.primary} strokeWidth={3} /> : null}
                  </View>
                </PressableScale>
              );
            })}
          </View>
          <View style={{ flex: 1 }} />
          <Button title="Kreni" onPress={zavrsi} disabled={!nacin} style={{ marginTop: 28 }} />
        </FadeIn>
      )}
    </ScrollView>
  );
}
