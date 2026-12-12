import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { DodajLadica } from '../../components/DodajLadica';
import { StatusBadge } from '../../components/StatusBadge';
import { Dugme, Kartica } from '../../components/kontrole';
import { nadjiJeloPoId, uStavku } from '../../lib/jela';
import { useStore } from '../../lib/store';
import { PAD, TIP } from '../../lib/stil';
import { COLORS, STATUS, fmtGrama, kcalBroj } from '../../lib/theme';

// Detalji jednog jela iz menze.
export default function Detalji() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jelo = nadjiJeloPoId(id);
  const { state } = useStore();
  const [ladica, setLadica] = useState(false);
  const [dodano, setDodano] = useState(false);

  if (!jelo) {
    return (
      <View style={s.prazno}>
        <Text style={TIP.tekst}>Jelo nije pronađeno.</Text>
        <Text style={[TIP.sub, { marginTop: 4 }]}>Vrati se na popis i odaberi ga ponovno.</Text>
      </View>
    );
  }

  const nemaPodataka = jelo.kcal === null;
  // Za nepotpuna jela i procjene objašnjenje već sadrži napomenu; za ostala napomenu pokazujemo zasebno.
  const dodatnaNapomena = (jelo.status === 'calculated' || jelo.status === 'manual') && jelo.note !== '' ? jelo.note : '';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.sadrzaj}>
        <Text style={TIP.naslov}>{jelo.name}</Text>
        <Text style={[TIP.sub, { marginTop: 2 }]}>{jelo.category}</Text>

        {nemaPodataka ? (
          <Text style={[TIP.veliki, { fontSize: 36, lineHeight: 42, marginTop: 28 }]}>Nema podataka</Text>
        ) : (
          <View style={s.brojRedak}>
            <Text style={TIP.veliki}>
              ≈ {kcalBroj(jelo.kcal ?? 0)}
            </Text>
            <Text style={[TIP.sub, { marginLeft: 8 }]}>kcal za jednu porciju</Text>
          </View>
        )}

        {!nemaPodataka && (
          <Kartica style={s.makroi}>
            <Makro naziv="Proteini" v={fmtGrama(jelo.protein)} />
            <Makro naziv="Ugljikohidrati" v={fmtGrama(jelo.carbs)} />
            <Makro naziv="Masti" v={fmtGrama(jelo.fat)} />
          </Kartica>
        )}

        <Kartica style={s.status}>
          <StatusBadge status={jelo.status} napomena={jelo.note} />
          <Text style={[TIP.tekst, { marginTop: 10, color: COLORS.sub }]}>{STATUS[jelo.status].text(jelo.note)}</Text>
          {dodatnaNapomena !== '' && (
            <Text style={[TIP.tekst, { marginTop: 8, color: COLORS.sub }]}>{dodatnaNapomena}</Text>
          )}
        </Kartica>

        {state.mode === 'dnevnik' && (
          <Dugme
            naslov={dodano ? 'Dodano. Dodaj opet' : 'Dodaj u dnevnik'}
            onPress={() => setLadica(true)}
            style={{ marginTop: 20 }}
          />
        )}

        {jelo.ingredients.length > 0 && (
          <View style={{ marginTop: 28 }}>
            <Text style={TIP.sekcija}>Sastojci po porciji</Text>
            <Text style={[TIP.mali, { marginTop: 2, marginBottom: 10 }]}>Neto količine iz normativa menze.</Text>
            <Kartica style={{ paddingVertical: 6 }}>
            {jelo.ingredients.map((sast, i) => (
              <View key={i} style={[s.sastojak, i > 0 && s.sastojakCrta]}>
                <Text style={[TIP.tekst, { flex: 1, paddingRight: 12 }, sast.alt && { color: COLORS.sub }]}>
                  {sast.alt ? 'ili ' : ''}
                  {sast.name}
                </Text>
                <Text style={[TIP.broj, { fontWeight: '600' }]}>
                  {String(sast.amount).replace('.', ',')} {sast.unit}
                </Text>
              </View>
            ))}
            </Kartica>
            {jelo.ingredients.some((x) => x.alt) && (
              <Text style={[TIP.mali, { marginTop: 12 }]}>
                Gdje stoji „ili“, menza navodi alternativu pa se u izračunu računa samo jedna od ponuđenih namirnica.
              </Text>
            )}
          </View>
        )}

        <Text style={[TIP.mali, { marginTop: 32 }]}>
          Vrijednosti nisu službene: izračunate su iz normativa menze i prosječnih nutritivnih vrijednosti namirnica. Nisu
          medicinski savjet.
        </Text>
      </ScrollView>

      <DodajLadica
        visible={ladica}
        stavke={[uStavku(jelo)]}
        onClose={() => setLadica(false)}
        onDodano={() => setDodano(true)}
      />
    </View>
  );
}

function Makro({ naziv, v }: { naziv: string; v: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={TIP.vrijednost}>{v}</Text>
      <Text style={TIP.mali}>{naziv}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sadrzaj: { paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 80 },
  prazno: { flex: 1, paddingHorizontal: PAD, paddingTop: 40, backgroundColor: COLORS.bg },
  brojRedak: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', marginTop: 28 },
  makroi: { flexDirection: 'row', marginTop: 20 },
  status: { marginTop: 12 },
  sastojak: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  sastojakCrta: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.line },
});
