import { Href, Redirect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dnevnik } from '../components/Dnevnik';
import { JelovnikEkran } from '../components/JelovnikEkran';
import { MenzaLista } from '../components/MenzaLista';
import { PostavkeEkran } from '../components/PostavkeEkran';
import { KlizniSegmenti, LadicaKontekst } from '../components/kontrole';
import { useStore } from '../lib/store';
import { COLORS } from '../lib/theme';

// Početni ekran s donjom trakom za tabove (dolje su pod palcem).
//  - "Samo menza": Jela, Jelovnik, Postavke
//  - "Menza + dnevnik": Dnevnik, Jela, Jelovnik, Postavke

type Tab = 'dnevnik' | 'jela' | 'jelovnik' | 'postavke';

const NAZIVI: Record<Tab, string> = { dnevnik: 'Dnevnik', jela: 'Jela', jelovnik: 'Jelovnik', postavke: 'Postavke' };

export default function Pocetna() {
  const { ucitano, state } = useStore();
  const insets = useSafeAreaInsets();
  const [odabrani, setOdabrani] = useState<Tab | null>(null);
  const [otvoreneLadice, setOtvoreneLadice] = useState(0);
  const javiLadicu = useCallback((promjena: number) => setOtvoreneLadice((n) => Math.max(0, n + promjena)), []);

  const tabovi = useMemo<Tab[]>(
    () => (state.mode === 'dnevnik' ? ['dnevnik', 'jela', 'jelovnik', 'postavke'] : ['jela', 'jelovnik', 'postavke']),
    [state.mode]
  );
  const tab: Tab = odabrani && tabovi.includes(odabrani) ? odabrani : tabovi[0];

  // Ekrani tabova ostaju učitani i nakon što odeš s njih, pa prebacivanje ne mora ponovno
  // crtati cijeli ekran (to je usred animacije mjehurića izazivalo zapinjanje).
  // Kratko nakon pokretanja učitamo i ostale tabove, dok korisnik još ništa ne dira.
  const [posjeceni, setPosjeceni] = useState<Tab[]>([]);
  const [sviUcitani, setSviUcitani] = useState(false);
  useEffect(() => {
    setPosjeceni((p) => (p.includes(tab) ? p : [...p, tab]));
  }, [tab]);
  useEffect(() => {
    if (!ucitano || state.mode === null) return;
    const t = setTimeout(() => setSviUcitani(true), 400);
    return () => clearTimeout(t);
  }, [ucitano, state.mode]);
  const ucitaniTabovi = tabovi.filter((t) => sviUcitani || t === tab || posjeceni.includes(t));

  const promijeniTab = useCallback((t: Tab) => {
    Keyboard.dismiss(); // tipkovnica s tražilice ne smije ostati otvorena na drugom tabu
    setOdabrani(t);
  }, []);

  // Tipka "natrag" na Androidu s drugog taba vraća na prvi, tek onda izlazi iz aplikacije
  useEffect(() => {
    if (tab === tabovi[0]) return;
    const pretplata = BackHandler.addEventListener('hardwareBackPress', () => {
      promijeniTab(tabovi[0]);
      return true;
    });
    return () => pretplata.remove();
  }, [tab, tabovi, promijeniTab]);

  if (!ucitano) {
    return (
      <View style={s.centar}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  // Prvo pokretanje: korisnik još nije odabrao način
  if (state.mode === null) {
    return <Redirect href={'/onboarding' as Href} />;
  }

  function ekran(t: Tab) {
    switch (t) {
      case 'dnevnik':
        return <Dnevnik onPostaviCilj={() => promijeniTab('postavke')} />;
      case 'jela':
        return <MenzaLista />;
      case 'jelovnik':
        return <JelovnikEkran />;
      case 'postavke':
        return <PostavkeEkran />;
    }
  }

  return (
    <LadicaKontekst.Provider value={javiLadicu}>
      <View style={[s.ekran, { paddingTop: insets.top + 8 }]}>
        <View style={{ flex: 1 }}>
          {ucitaniTabovi.map((t) => (
            <TabEkran key={t} vidljiv={t === tab}>
              {ekran(t)}
            </TabEkran>
          ))}
        </View>

        {/* Dok je ladica otvorena, traka se sakrije da ladica pokrije cijeli donji dio */}
        {otvoreneLadice === 0 && (
          <DonjaTraka tabovi={tabovi} aktivan={tab} onOdabir={promijeniTab} donjiRub={insets.bottom} />
        )}
      </View>
    </LadicaKontekst.Provider>
  );
}

// Jedan tab. Skriveni tab ostaje učitan, samo je pomaknut daleko izvan ekrana i ne prima dodire
// (isti način koristi i React Navigation za svoje tabove). U web pregledniku se samo sakrije.
const DALEKO = 30000;

function TabEkran({ vidljiv, children }: { vidljiv: boolean; children: React.ReactNode }) {
  if (Platform.OS === 'web') {
    return (
      <View style={[s.tabEkran, { display: vidljiv ? 'flex' : 'none' }]} pointerEvents={vidljiv ? 'auto' : 'none'}>
        {children}
      </View>
    );
  }
  return (
    <View
      style={s.tabEkran}
      pointerEvents={vidljiv ? 'auto' : 'none'}
      importantForAccessibility={vidljiv ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!vidljiv}>
      <View
        collapsable={false}
        removeClippedSubviews={Platform.OS === 'ios' ? !vidljiv : true}
        pointerEvents={vidljiv ? 'auto' : 'none'}
        style={vidljiv ? s.prikvacen : s.odmaknut}>
        {children}
      </View>
    </View>
  );
}

// Donja traka s tabovima. Plavi "mjehurić" iza aktivnog taba klizne do novog taba.
function DonjaTraka({
  tabovi,
  aktivan,
  onOdabir,
  donjiRub,
}: {
  tabovi: Tab[];
  aktivan: Tab;
  onOdabir: (t: Tab) => void;
  donjiRub: number;
}) {
  return (
    <View style={[s.traka, { paddingBottom: donjiRub + 10 }]}>
      <KlizniSegmenti
        stavke={tabovi.map((t) => ({ kljuc: t, naslov: NAZIVI[t] }))}
        aktivan={aktivan}
        onOdabir={onOdabir}
        visina={48}
      />
    </View>
  );
}

const s = StyleSheet.create({
  centar: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg },
  ekran: { flex: 1, backgroundColor: COLORS.bg },
  tabEkran: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  prikvacen: { flex: 1 },
  odmaknut: { flex: 1, top: DALEKO },
  traka: {
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: COLORS.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
});
