import { Href, Redirect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, Easing, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dnevnik } from '../components/Dnevnik';
import { Icon, IconName } from '../components/Icon';
import { JelovnikEkran } from '../components/JelovnikEkran';
import { MenzaLista } from '../components/MenzaLista';
import { PostavkeEkran } from '../components/PostavkeEkran';
import { LadicaKontekst, T, useHaptika } from '../components/kontrole';
import { useStore } from '../lib/store';
import { COLORS as c } from '../lib/theme';

// Početni ekran s donjom trakom za tabove (kao u Postu: ikona i natpis, a iza aktivne ikone
// mjehurić koji klizne do odabranog taba).
//  - "Samo menza": Jela, Jelovnik, Postavke
//  - "Menza + dnevnik": Dnevnik, Jela, Jelovnik, Postavke

type Tab = 'dnevnik' | 'jela' | 'jelovnik' | 'postavke';

const META: Record<Tab, { label: string; icon: IconName }> = {
  dnevnik: { label: 'Dnevnik', icon: 'calendar' },
  jela: { label: 'Jela', icon: 'fork' },
  jelovnik: { label: 'Jelovnik', icon: 'menu' },
  postavke: { label: 'Postavke', icon: 'gear' },
};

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
  // crtati cijeli ekran (to bi usred animacije mjehurića izazivalo zapinjanje).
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
        <ActivityIndicator size="large" color={c.primary} />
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
      <View style={s.ekran}>
        <View style={{ flex: 1 }}>
          {ucitaniTabovi.map((t) => (
            <TabEkran key={t} vidljiv={t === tab}>
              {ekran(t)}
            </TabEkran>
          ))}
        </View>

        {/* Dok je ladica otvorena, traka se sakrije da ladica pokrije cijeli donji dio */}
        {otvoreneLadice === 0 ? (
          <TabBar tabovi={tabovi} aktivan={tab} onOdabir={promijeniTab} donjiRub={insets.bottom} />
        ) : null}
      </View>
    </LadicaKontekst.Provider>
  );
}

// Jedan tab. Skriveni tab ostaje učitan, samo je pomaknut daleko izvan ekrana i ne prima dodire
// (isti način koristi i React Navigation za svoje tabove). U web pregledniku se samo sakrije.
// Kad tab postane vidljiv, kratko se pretopi (kao u Postu).
const DALEKO = 30000;

function TabEkran({ vidljiv, children }: { vidljiv: boolean; children: React.ReactNode }) {
  const [prozirnost] = useState(() => new Animated.Value(1));
  const prije = useRef(vidljiv);

  useEffect(() => {
    if (vidljiv && !prije.current) {
      prozirnost.setValue(0);
      Animated.timing(prozirnost, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
    prije.current = vidljiv;
  }, [vidljiv, prozirnost]);

  if (Platform.OS === 'web') {
    return (
      <Animated.View
        style={[s.tabEkran, { display: vidljiv ? 'flex' : 'none', opacity: prozirnost }]}
        pointerEvents={vidljiv ? 'auto' : 'none'}>
        {children}
      </Animated.View>
    );
  }
  return (
    <View
      style={s.tabEkran}
      pointerEvents={vidljiv ? 'auto' : 'none'}
      importantForAccessibility={vidljiv ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!vidljiv}>
      <Animated.View
        collapsable={false}
        removeClippedSubviews={Platform.OS === 'ios' ? !vidljiv : true}
        pointerEvents={vidljiv ? 'auto' : 'none'}
        style={[vidljiv ? s.prikvacen : s.odmaknut, { opacity: prozirnost }]}>
        {children}
      </Animated.View>
    </View>
  );
}

// Donja traka kao u Postu. Da klizanje ne zapinje: mjehurić kreće odmah na dodir (na native
// driveru), a novi ekran se prikaže tek kadar kasnije.
const SIRINA_MJEHURICA = 56;

function TabBar({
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
  const haptika = useHaptika();
  const [sirina, setSirina] = useState(0);
  const n = tabovi.length;
  const indeks = Math.max(0, tabovi.indexOf(aktivan));
  const [polozaj] = useState(() => new Animated.Value(indeks));
  const [oznaceni, setOznaceni] = useState(indeks); // boja ikone i natpisa mijenja se odmah na dodir
  // Kad se tab promijeni izvana, boja ga prati (React preporučuje ovo umjesto efekta)
  const [prosliIndeks, setProsliIndeks] = useState(indeks);
  if (indeks !== prosliIndeks) {
    setProsliIndeks(indeks);
    setOznaceni(indeks);
  }
  const cilj = useRef(indeks);
  const prosliBroj = useRef(n);

  const animiraj = useCallback(
    (i: number) => {
      cilj.current = i;
      Animated.spring(polozaj, { toValue: i, useNativeDriver: true, speed: 16, bounciness: 7 }).start();
    },
    [polozaj]
  );

  // Tab promijenjen izvana (tipka natrag, gumb "Postavi dnevni cilj") ili promijenjen broj tabova
  useEffect(() => {
    if (prosliBroj.current !== n) {
      prosliBroj.current = n;
      cilj.current = indeks;
      polozaj.setValue(indeks);
      return;
    }
    if (indeks !== cilj.current) animiraj(indeks);
  }, [indeks, n, polozaj, animiraj]);

  function odaberi(i: number, t: Tab) {
    if (i === cilj.current) return;
    setOznaceni(i);
    animiraj(i);
    haptika('select');
    requestAnimationFrame(() => onOdabir(t));
  }

  const slot = sirina / Math.max(1, n);
  const zadnji = Math.max(1, n - 1);
  const pomak = useMemo(
    () => polozaj.interpolate({ inputRange: [0, zadnji], outputRange: [0, slot * zadnji] }),
    [polozaj, zadnji, slot]
  );

  return (
    <View
      onLayout={(e) => {
        const nova = e.nativeEvent.layout.width;
        setSirina((stara) => (Math.abs(stara - nova) < 0.5 ? stara : nova));
      }}
      style={[s.traka, { paddingBottom: Math.max(donjiRub, 10) }]}>
      {sirina > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[s.mjehuric, { left: slot / 2 - SIRINA_MJEHURICA / 2, transform: [{ translateX: pomak }] }]}
        />
      ) : null}
      {tabovi.map((t, i) => {
        const meta = META[t];
        const fokus = i === oznaceni;
        return (
          <Pressable
            key={t}
            onPress={() => odaberi(i, t)}
            accessibilityRole="tab"
            accessibilityLabel={meta.label}
            accessibilityState={{ selected: fokus }}
            style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ height: 32, justifyContent: 'center' }}>
              <Icon name={meta.icon} size={22} color={fokus ? c.primary : c.faint} strokeWidth={fokus ? 2.3 : 2} />
            </View>
            <T size={11} weight={fokus ? 'bold' : 'semibold'} color={fokus ? c.text : c.faint} style={{ marginTop: 3 }}>
              {meta.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  centar: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg },
  ekran: { flex: 1, backgroundColor: c.bg },
  tabEkran: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  prikvacen: { flex: 1 },
  odmaknut: { flex: 1, top: DALEKO },
  traka: {
    flexDirection: 'row',
    backgroundColor: c.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
    paddingTop: 8,
  },
  mjehuric: {
    position: 'absolute',
    top: 8,
    width: SIRINA_MJEHURICA,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primarySoft,
  },
});
