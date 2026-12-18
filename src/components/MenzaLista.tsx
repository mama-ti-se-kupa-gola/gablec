import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { JELA, trazi } from '../lib/jela';
import { idi } from '../lib/nav';
import { COLORS as c, kcalBroj } from '../lib/theme';
import { Jelo } from '../lib/types';
import { StatusBadge } from './StatusBadge';
import { Card, Input, PressableScale, ScreenHeader, T } from './kontrole';

// Popis svih jela iz menze s pretragom. Dodir na jelo otvara detalje.
export function MenzaLista() {
  const insets = useSafeAreaInsets();
  const [upit, setUpit] = useState('');
  const rezultati = trazi(upit, JELA);

  return (
    <FlatList
      data={rezultati}
      keyExtractor={(j) => j.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingTop: insets.top + 4, paddingHorizontal: 20, paddingBottom: 40 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <ScreenHeader title="Jela iz menze" />
          <Input
            wrapStyle={{ marginTop: 8 }}
            bg={c.card}
            icon="search"
            value={upit}
            onChangeText={setUpit}
            placeholder="Traži jelo, npr. pohani, juha, pizza"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          <T faint weight="semibold" size={12.5} style={{ marginTop: 10, marginLeft: 4 }}>
            {upit.trim() === '' ? `${JELA.length} jela` : `Pronađeno: ${rezultati.length}`}
          </T>
        </View>
      }
      ListEmptyComponent={
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <T size={30}>🔍</T>
          <T sub size={14} center style={{ marginTop: 8 }}>
            Nema jela za „{upit}“.{'\n'}Pokušaj kraću riječ ili drukčije napisanu.
          </T>
        </Card>
      }
      ItemSeparatorComponent={Razmak}
      renderItem={({ item }) => <RedakJela jelo={item} />}
    />
  );
}

function Razmak() {
  return <View style={{ height: 8 }} />;
}

function RedakJela({ jelo }: { jelo: Jelo }) {
  return (
    <PressableScale onPress={() => idi(`/jelo/${jelo.id}`)} scaleTo={0.98} accessibilityRole="button">
      <Card style={{ paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T weight="bold" size={16}>
            {jelo.name}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <StatusBadge status={jelo.status} napomena={jelo.note} kratko />
            <T faint weight="semibold" size={12}>
              {jelo.category}
            </T>
          </View>
        </View>
        {jelo.kcal === null ? (
          <T faint weight="semibold" size={12.5}>
            nema podataka
          </T>
        ) : (
          <View style={{ alignItems: 'flex-end' }}>
            <T weight="heavy" size={19} style={{ fontVariant: ['tabular-nums'] }}>
              ≈ {kcalBroj(jelo.kcal)}
            </T>
            <T faint weight="semibold" size={11.5}>
              kcal
            </T>
          </View>
        )}
      </Card>
    </PressableScale>
  );
}
