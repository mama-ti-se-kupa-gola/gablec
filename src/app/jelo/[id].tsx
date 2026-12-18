import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DodajLadica } from '../../components/DodajLadica';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { Button, Card, Divider, FadeIn, IconButton, MiniStat, Screen, SectionTitle, T } from '../../components/kontrole';
import { nadjiJeloPoId, uStavku } from '../../lib/jela';
import { nazad } from '../../lib/nav';
import { useStore } from '../../lib/store';
import { COLORS as c, STATUS, fmtGrama, kcalBroj } from '../../lib/theme';

// Detalji jednog jela iz menze.
export default function Detalji() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jelo = nadjiJeloPoId(id);
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const [ladica, setLadica] = useState(false);
  const [dodano, setDodano] = useState(false);

  const natrag = <IconButton name="close" size={38} onPress={nazad} label="Zatvori" />;

  if (!jelo) {
    return (
      <Screen title="Jelo" right={natrag}>
        <Card style={{ alignItems: 'center', paddingVertical: 28, marginTop: 8 }}>
          <T size={30}>🔍</T>
          <T weight="bold" size={17} style={{ marginTop: 8 }}>
            Jelo nije pronađeno
          </T>
          <T sub size={14} center style={{ marginTop: 4 }}>
            Vrati se na popis i odaberi ga ponovno.
          </T>
        </Card>
      </Screen>
    );
  }

  const nemaPodataka = jelo.kcal === null;
  const meta = STATUS[jelo.status];
  // Za nepotpuna jela i procjene objašnjenje već sadrži napomenu; za ostala napomenu pokazujemo zasebno.
  const dodatnaNapomena = (jelo.status === 'calculated' || jelo.status === 'manual') && jelo.note !== '' ? jelo.note : '';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen title={jelo.name} right={natrag} contentStyle={{ paddingBottom: insets.bottom + 40 }}>
        <T sub weight="semibold" size={14}>
          {jelo.category}
        </T>

        <FadeIn>
          <Card style={{ alignItems: 'center', marginTop: 16, paddingVertical: 22 }}>
            {nemaPodataka ? (
              <>
                <T size={30}>🤷</T>
                <T weight="heavy" size={26} style={{ marginTop: 6 }}>
                  Nema podataka
                </T>
              </>
            ) : (
              <>
                <T sub weight="semibold">
                  Jedna porcija
                </T>
                <T weight="heavy" size={44} style={{ marginTop: 2, fontVariant: ['tabular-nums'] }}>
                  ≈ {kcalBroj(jelo.kcal ?? 0)}
                </T>
                <T sub weight="semibold" size={14}>
                  kcal
                </T>
              </>
            )}
            <View style={{ marginTop: 12 }}>
              <StatusBadge status={jelo.status} napomena={jelo.note} />
            </View>
          </Card>
        </FadeIn>

        {!nemaPodataka ? (
          <FadeIn delay={60}>
            <Card style={{ marginTop: 12, flexDirection: 'row' }}>
              <MiniStat label="Proteini" value={fmtGrama(jelo.protein)} />
              <MiniStat label="Ugljikohidrati" value={fmtGrama(jelo.carbs)} />
              <MiniStat label="Masti" value={fmtGrama(jelo.fat)} />
            </Card>
          </FadeIn>
        ) : null}

        <FadeIn delay={120}>
          <Card style={{ marginTop: 12, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: meta.tint,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="info" size={18} color={meta.color} />
            </View>
            <View style={{ flex: 1 }}>
              <T weight="bold" size={15}>
                {meta.title}
              </T>
              <T sub size={14} style={{ marginTop: 4, lineHeight: 20 }}>
                {meta.text(jelo.note)}
              </T>
              {dodatnaNapomena !== '' ? (
                <T sub size={14} style={{ marginTop: 8, lineHeight: 20 }}>
                  {dodatnaNapomena}
                </T>
              ) : null}
            </View>
          </Card>
        </FadeIn>

        {state.mode === 'dnevnik' ? (
          <FadeIn delay={160}>
            <Button
              title={dodano ? 'Dodano. Dodaj opet' : 'Dodaj u dnevnik'}
              icon={dodano ? 'check' : 'plus'}
              onPress={() => setLadica(true)}
              style={{ marginTop: 18 }}
            />
          </FadeIn>
        ) : null}

        {jelo.ingredients.length > 0 ? (
          <>
            <SectionTitle title="Sastojci po porciji" icon="layers" />
            <T faint size={12.5} style={{ marginTop: -6, marginBottom: 10 }}>
              Neto količine iz normativa menze.
            </T>
            <Card style={{ paddingVertical: 4 }}>
              {jelo.ingredients.map((sast, i) => (
                <View key={i}>
                  {i > 0 ? <Divider /> : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 }}>
                    <T weight="semibold" size={15} color={sast.alt ? c.sub : c.text} style={{ flex: 1 }}>
                      {sast.alt ? 'ili ' : ''}
                      {sast.name}
                    </T>
                    <T weight="bold" size={14}>
                      {String(sast.amount).replace('.', ',')} {sast.unit}
                    </T>
                  </View>
                </View>
              ))}
            </Card>
            {jelo.ingredients.some((x) => x.alt) ? (
              <T faint size={12.5} style={{ marginTop: 10 }}>
                Gdje stoji „ili“, menza navodi alternativu pa se u izračunu računa samo jedna od ponuđenih namirnica.
              </T>
            ) : null}
          </>
        ) : null}

        <T faint size={12} style={{ marginTop: 28 }}>
          Vrijednosti nisu službene: izračunate su iz normativa menze i prosječnih nutritivnih vrijednosti namirnica. Nisu
          medicinski savjet.
        </T>
      </Screen>

      <DodajLadica
        visible={ladica}
        stavke={[uStavku(jelo)]}
        onClose={() => setLadica(false)}
        onDodano={() => setDodano(true)}
      />
    </View>
  );
}
