import React, { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { danas, formatDatum, pomakni, relativniNaziv } from '../lib/datum';
import { idi } from '../lib/nav';
import { ukupno } from '../lib/racun';
import { useStore } from '../lib/store';
import { COLORS as c, MEALS, fmtGrama, fmtKcal, fmtKcalTocno, kcalBroj, uObrok } from '../lib/theme';
import { Entry } from '../lib/types';
import { Ring } from './Ring';
import { StatusBadge } from './StatusBadge';
import { Card, Divider, FadeIn, IconButton, MiniStat, PressableScale, T, useHaptika, usePotvrda, useToast } from './kontrole';
import { Icon } from './Icon';
import { Logo } from './Logo';

const fmtPorcije = (p: number) => String(p).replace('.', ',');

// Kalorije jednog unosa: iz menze (osim ručno upisanih) su približne, ostalo je točno.
const kcalUnosa = (e: Entry) => (e.source === 'menza' && e.status !== 'manual' ? fmtKcal(e.kcal) : fmtKcalTocno(e.kcal));

// Zbroj više unosa: "≈" i zaokruživanje samo ako među njima ima približnih vrijednosti iz menze.
const kcalZbroja = (unosi: Entry[]) => {
  const k = unosi.reduce((a, e) => a + e.kcal, 0);
  return unosi.some((e) => e.source === 'menza' && e.status !== 'manual') ? fmtKcal(k) : fmtKcalTocno(k);
};

const NAZIV_IZVORA = { menza: 'Menza', custom: 'Moje jelo', manual: 'Ručni unos' } as const;

// Glavni ekran dnevnika, složen kao Postov početni ekran: logo, prsten napretka i kartice ispod.
export function Dnevnik({ onPostaviCilj }: { onPostaviCilj: () => void }) {
  const { state, obrisiUnos } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const haptika = useHaptika();
  const toast = useToast();
  const { naoruzano, pokusaj } = usePotvrda();
  const [datum, setDatum] = useState(danas());

  const unosiDana = state.entries.filter((e) => e.date === datum);
  const zbroj = ukupno(unosiDana);
  const cilj = state.goal;
  const iznad = cilj !== null && zbroj.kcal > cilj;
  const udio = cilj && cilj > 0 ? zbroj.kcal / cilj : 0;
  const jeDanas = datum === danas();
  const ringSize = Math.min(width - 40, 290);

  function promijeniDan(pomak: number) {
    setDatum((d) => pomakni(d, pomak));
    haptika('select');
  }

  function obrisi(e: Entry) {
    pokusaj(e.id, () => {
      obrisiUnos(e.id);
      haptika('medium');
      toast('Unos obrisan');
    });
  }

  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: insets.top + 6, paddingHorizontal: 20, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}>
      {/* Zaglavlje: logo u sredini, strelice za dan */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
        <IconButton
          name="chevronLeft"
          onPress={() => promijeniDan(-1)}
          size={40}
          bg={c.card}
          color={c.sub}
          label="Prethodni dan"
        />
        <Logo />
        <IconButton
          name="chevronRight"
          onPress={() => promijeniDan(1)}
          size={40}
          bg={c.card}
          color={c.sub}
          label="Sljedeći dan"
        />
      </View>

      <View style={{ alignItems: 'center', marginTop: 12 }}>
        <T weight="heavy" size={18}>
          {relativniNaziv(datum)}
        </T>
        <T sub weight="semibold" size={13} style={{ marginTop: 1 }}>
          {formatDatum(datum)}
        </T>
        {!jeDanas ? (
          <PressableScale
            onPress={() => {
              setDatum(danas());
              haptika('select');
            }}
            style={{ marginTop: 8, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, backgroundColor: c.primarySoft }}>
            <T weight="bold" size={14} color={c.primary}>
              Natrag na danas
            </T>
          </PressableScale>
        ) : null}
      </View>

      {/* Prsten: koliko je dnevnog cilja pojedeno */}
      <FadeIn style={{ alignItems: 'center', marginTop: 14 }}>
        <Ring size={ringSize} progress={iznad ? 1 : udio} colors={iznad ? c.gradientIznad : undefined}>
          <T size={28} style={{ marginBottom: 4 }}>
            🍽️
          </T>
          <T sub weight="semibold" size={14}>
            {jeDanas ? 'Danas pojedeno' : 'Pojedeno'}
          </T>
          <T weight="heavy" size={ringSize * 0.14} style={{ marginTop: 2, fontVariant: ['tabular-nums'] }}>
            {zbroj.imaMenzu ? `≈ ${kcalBroj(zbroj.kcal)}` : Math.round(zbroj.kcal)}
          </T>
          <T faint weight="semibold" size={13} style={{ marginTop: 6 }} center>
            {cilj !== null ? `kcal od ${Math.round(cilj)} · ${Math.round(udio * 100)} %` : 'kcal'}
          </T>
        </Ring>
      </FadeIn>

      {/* Do cilja / dnevni cilj */}
      <FadeIn delay={80}>
        <View style={{ flexDirection: 'row', marginTop: 16, paddingHorizontal: 4 }}>
          <View style={{ flex: 1 }}>
            <T faint weight="semibold" size={12}>
              {cilj === null ? 'UNOSA' : iznad ? 'IZNAD CILJA' : 'DO CILJA'}
            </T>
            <T weight="bold" size={15} color={iznad ? c.danger : c.text} style={{ marginTop: 3 }}>
              {cilj === null
                ? String(unosiDana.length)
                : `${Math.round(Math.abs(cilj - zbroj.kcal))} kcal`}
            </T>
          </View>
          <Pressable onPress={onPostaviCilj} hitSlop={6} style={{ flex: 1, alignItems: 'flex-end' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <T faint weight="semibold" size={12}>
                DNEVNI CILJ
              </T>
              <Icon name="pencil" size={11} color={c.faint} />
            </View>
            <T weight="bold" size={15} color={cilj === null ? c.primary : c.text} style={{ marginTop: 3 }}>
              {cilj === null ? 'Postavi dnevni cilj' : `${Math.round(cilj)} kcal`}
            </T>
          </Pressable>
        </View>
      </FadeIn>

      {/* Makronutrijenti */}
      <FadeIn delay={140}>
        <Card style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row' }}>
            <MiniStat label="Proteini" value={fmtGrama(zbroj.protein)} />
            <MiniStat label="Ugljikohidrati" value={fmtGrama(zbroj.carbs)} />
            <MiniStat label="Masti" value={fmtGrama(zbroj.fat)} />
          </View>
          {zbroj.nepotpuniMakroi ? (
            <T faint size={12} center style={{ marginTop: 10 }}>
              Djelomično: neki unosi (gruba procjena ili ručni unos) nemaju makronutrijente.
            </T>
          ) : null}
        </Card>
      </FadeIn>

      {/* Obroci */}
      {MEALS.map((m, mi) => {
        const unosi = unosiDana.filter((e) => e.meal === m.key);
        const dodaj = () => {
          haptika('light');
          idi(`/dodaj?meal=${m.key}&date=${datum}`);
        };
        return (
          <FadeIn key={m.key} delay={180 + mi * 40}>
            <Card style={{ marginTop: 12, paddingVertical: 12 }}>
              <PressableScale onPress={dodaj} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`Dodaj u ${uObrok(m.key)}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      backgroundColor: c.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <T size={20}>{m.emoji}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T weight="bold" size={17}>
                      {m.label}
                    </T>
                    <T sub size={13} style={{ marginTop: 1 }}>
                      {unosi.length > 0 ? kcalZbroja(unosi) : 'Još ništa'}
                    </T>
                  </View>
                  <IconButton name="plus" size={36} bg={c.primarySoft} color={c.primary} onPress={dodaj} label={`Dodaj u ${uObrok(m.key)}`} />
                </View>
              </PressableScale>

              {unosi.map((e) => {
                const pita = naoruzano === e.id;
                return (
                  <View key={e.id}>
                    <Divider style={{ marginTop: 12 }} />
                    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 12, gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <T weight="semibold" size={15}>
                          {e.portions !== 1 ? `${fmtPorcije(e.portions)} × ` : ''}
                          {e.name}
                        </T>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5, flexWrap: 'wrap' }}>
                          <T faint weight="semibold" size={12}>
                            {NAZIV_IZVORA[e.source]}
                          </T>
                          {e.status ? <StatusBadge status={e.status} kratko /> : null}
                        </View>
                      </View>
                      <T weight="bold" size={15}>
                        {kcalUnosa(e)}
                      </T>
                      {pita ? (
                        <PressableScale
                          onPress={() => obrisi(e)}
                          accessibilityRole="button"
                          accessibilityLabel={`Potvrdi brisanje: ${e.name}`}
                          style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(248,113,113,0.14)', justifyContent: 'center' }}>
                          <T weight="bold" size={13} color={c.danger}>
                            Obriši?
                          </T>
                        </PressableScale>
                      ) : (
                        <IconButton name="trash" size={32} bg={c.card2} color={c.faint} onPress={() => obrisi(e)} label={`Obriši ${e.name}`} />
                      )}
                    </View>
                  </View>
                );
              })}
            </Card>
          </FadeIn>
        );
      })}
    </ScrollView>
  );
}
