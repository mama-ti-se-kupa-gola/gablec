import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { JELA, trazi } from '../lib/jela';
import { idi } from '../lib/nav';
import { PAD, TIP } from '../lib/stil';
import { COLORS, kcalBroj } from '../lib/theme';
import { StatusBadge } from './StatusBadge';
import { Polje } from './kontrole';

// Popis svih jela iz menze s pretragom. Dodir na jelo otvara detalje.
export function MenzaLista() {
  const [upit, setUpit] = useState('');
  const rezultati = trazi(upit, JELA);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.vrh}>
        <Text style={TIP.naslov}>Jela iz menze</Text>
        <Polje
          razmak={{ marginTop: 14 }}
          value={upit}
          onChangeText={setUpit}
          placeholder="Traži jelo, npr. pohani, juha, pizza"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>
      <FlatList
        data={rezultati}
        keyExtractor={(j) => j.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.popis}
        ListEmptyComponent={
          <View style={{ marginTop: 28 }}>
            <Text style={TIP.tekst}>Nema jela za „{upit}“.</Text>
            <Text style={[TIP.sub, { marginTop: 4 }]}>Pokušaj kraću riječ ili drukčije napisanu.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => idi(`/jelo/${item.id}`)}
            style={({ pressed }) => [s.redak, pressed && { opacity: 0.6 }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={TIP.jelo}>{item.name}</Text>
              <View style={s.oznake}>
                <StatusBadge status={item.status} napomena={item.note} kratko />
                <Text style={TIP.mali}>{item.category}</Text>
              </View>
            </View>
            {item.kcal === null ? (
              <Text style={TIP.mali}>nema podataka</Text>
            ) : (
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={TIP.vrijednost}>≈ {kcalBroj(item.kcal)}</Text>
                <Text style={TIP.mali}>kcal</Text>
              </View>
            )}
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  vrh: { paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 6 },
  popis: { paddingHorizontal: PAD, paddingBottom: 32 },
  redak: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  oznake: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' },
});
