import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RADIUS, TIP } from '../lib/stil';
import { COLORS } from '../lib/theme';

// Mali gradivni elementi koje koristimo na svim ekranima.

// ---------- Gumb ----------

type DugmeProps = {
  naslov: string;
  onPress: () => void;
  varijanta?: 'primarno' | 'sekundarno' | 'opasnost' | 'tekst';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Dugme({ naslov, onPress, varijanta = 'primarno', disabled, style }: DugmeProps) {
  const boje = {
    primarno: { bg: COLORS.accent, fg: COLORS.onAccent },
    sekundarno: { bg: COLORS.surface2, fg: COLORS.text },
    opasnost: { bg: COLORS.surface2, fg: COLORS.danger },
    tekst: { bg: 'transparent', fg: COLORS.accent },
  }[varijanta];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.dugme,
        { backgroundColor: boje.bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}>
      <Text style={[TIP.gumb, { color: boje.fg }]}>{naslov}</Text>
    </Pressable>
  );
}

// ---------- Okrugla tipka sa znakom (+, strelice) ----------

export function OkruglaTipka({
  znak,
  onPress,
  oznaka,
  velicina = 40,
  tamna = false,
}: {
  znak: string;
  onPress: () => void;
  oznaka: string; // za čitače ekrana
  velicina?: number;
  tamna?: boolean; // tamna tipka na svijetloj podlozi
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={oznaka}
      style={({ pressed }) => [
        s.okrugla,
        {
          width: velicina,
          height: velicina,
          borderRadius: velicina / 2,
          backgroundColor: tamna ? COLORS.onAccent : COLORS.accent,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Text
        style={{
          color: tamna ? COLORS.accent : COLORS.onAccent,
          fontSize: velicina * 0.55,
          lineHeight: velicina * 0.66,
          fontWeight: '600',
        }}>
        {znak}
      </Text>
    </Pressable>
  );
}

// ---------- Segmenti (odabir jedne opcije, aktivna je obojena) ----------

type Stavka<K extends string> = { kljuc: K; naslov: string };

export function Segmenti<K extends string>({
  stavke,
  aktivan,
  onOdabir,
  style,
}: {
  stavke: Stavka<K>[];
  aktivan: K | null;
  onOdabir: (k: K) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.segmenti, style]}>
      {stavke.map((t) => {
        const a = t.kljuc === aktivan;
        return (
          <Pressable
            key={t.kljuc}
            onPress={() => onOdabir(t.kljuc)}
            accessibilityRole="tab"
            accessibilityState={{ selected: a }}
            style={[s.segment, a && { backgroundColor: COLORS.accent }]}>
            <Text style={[TIP.gumb, { fontSize: 15, color: a ? COLORS.onAccent : COLORS.sub }]}>{t.naslov}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Klizni segmenti ----------
// Kao Segmenti, ali su sve opcije jednako široke, a plavi "mjehurić" klizne do odabrane.
// Da animacija ne zapinje:
//  - kreće odmah na dodir i vrti se na native driveru (pomak + prozirnost natpisa), pa je ne
//    usporava JavaScript koji u tom trenutku crta novi sadržaj
//  - interpolacije su memoizirane: kad bi se pri svakom crtanju stvarale nove, React Native bi
//    usred animacije ponovno spajao animaciju na pogled i mjehurić bi se trznuo
//  - promjenaNakonAnimacije: roditelj dobije novi odabir tek kad mjehurić stigne (za popise
//    kojima je skupo ponovno nacrtati retke, da to crtanje ne pada usred animacije)

const RAZMAK_SEGMENATA = 6;
const TRAJANJE_KLIZANJA = 240;

export function KlizniSegmenti<K extends string>({
  stavke,
  aktivan,
  onOdabir,
  visina = 44,
  promjenaNakonAnimacije = false,
  style,
}: {
  stavke: Stavka<K>[];
  aktivan: K;
  onOdabir: (k: K) => void;
  visina?: number;
  promjenaNakonAnimacije?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [sirina, setSirina] = useState(0);
  const n = stavke.length;
  const indeks = Math.max(0, stavke.findIndex((t) => t.kljuc === aktivan));
  const [polozaj] = useState(() => new Animated.Value(indeks));
  const cilj = useRef(indeks); // kamo mjehurić trenutno ide
  const prosliBroj = useRef(n);

  const animiraj = useCallback(
    (i: number, gotovo?: () => void) => {
      cilj.current = i;
      Animated.timing(polozaj, {
        toValue: i,
        duration: TRAJANJE_KLIZANJA,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        // Ako je u međuvremenu odabrano nešto drugo, ova animacija je prekinuta i ništa ne javlja
        if (finished && gotovo) gotovo();
      });
    },
    [polozaj]
  );

  // Odabir promijenjen izvana (npr. tipka natrag vrati na prvi tab): mjehurić klizne tamo.
  // Ako se promijenio broj opcija (uključen/isključen dnevnik), samo skoči na novo mjesto.
  useEffect(() => {
    if (prosliBroj.current !== n) {
      prosliBroj.current = n;
      cilj.current = indeks;
      polozaj.setValue(indeks);
      return;
    }
    if (indeks !== cilj.current) animiraj(indeks);
  }, [indeks, n, animiraj, polozaj]);

  function odaberi(i: number, k: K) {
    if (i === cilj.current) return;
    if (promjenaNakonAnimacije) {
      animiraj(i, () => onOdabir(k));
    } else {
      animiraj(i);
      // Sadržaj mijenjamo tek u sljedećem kadru, da animacija sigurno krene prva
      requestAnimationFrame(() => onOdabir(k));
    }
  }

  const sirinaStavke = sirina > 0 ? (sirina - RAZMAK_SEGMENATA * (n - 1)) / n : 0;
  const zadnji = Math.max(1, n - 1);

  const pomak = useMemo(
    () =>
      polozaj.interpolate({
        inputRange: [0, zadnji],
        outputRange: [0, zadnji * (sirinaStavke + RAZMAK_SEGMENATA)],
      }),
    [polozaj, zadnji, sirinaStavke]
  );

  // Tamni natpis se pojavljuje kako mjehurić dolazi ispod njega
  const prozirnosti = useMemo(
    () =>
      Array.from({ length: n }, (_, i) =>
        polozaj.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' })
      ),
    [polozaj, n]
  );

  return (
    <View
      style={[s.klizni, style]}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        setSirina((stara) => (Math.abs(stara - w) < 0.5 ? stara : w));
      }}>
      {sirinaStavke > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[s.mjehuric, { width: sirinaStavke, transform: [{ translateX: pomak }] }]}
        />
      )}
      {stavke.map((t, i) => (
        <Pressable
          key={t.kljuc}
          onPress={() => odaberi(i, t.kljuc)}
          accessibilityRole="tab"
          accessibilityState={{ selected: t.kljuc === aktivan }}
          style={[s.klizniStavka, { minHeight: visina }]}>
          <Text numberOfLines={1} style={[s.klizniTekst, { color: COLORS.sub }]}>
            {t.naslov}
          </Text>
          <Animated.View pointerEvents="none" style={[s.klizniTekstGore, { opacity: prozirnosti[i] }]}>
            <Text numberOfLines={1} style={[s.klizniTekst, { color: COLORS.onAccent }]}>
              {t.naslov}
            </Text>
          </Animated.View>
        </Pressable>
      ))}
    </View>
  );
}

// ---------- Polje za unos ----------

// Web preglednik oko polja crta vlastiti okvir; mi već mijenjamo boju ruba pri fokusu.
// Na mobitelu ovo ne radi ništa.
const BEZ_OKVIRA = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as unknown as TextStyle;

type PoljeProps = TextInputProps & { oznaka?: string; razmak?: StyleProp<ViewStyle> };

export function Polje({ oznaka, razmak, onFocus, onBlur, ...ostalo }: PoljeProps) {
  const [fokus, setFokus] = useState(false);
  return (
    <View style={razmak}>
      {oznaka ? <Text style={[TIP.mali, { marginBottom: 6 }]}>{oznaka}</Text> : null}
      <TextInput
        {...ostalo}
        onFocus={(e) => {
          setFokus(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFokus(false);
          onBlur?.(e);
        }}
        placeholderTextColor={COLORS.hint}
        selectionColor={COLORS.accent}
        cursorColor={COLORS.accent}
        keyboardAppearance="dark"
        style={[s.polje, { borderColor: fokus ? COLORS.accent : 'transparent' }, BEZ_OKVIRA]}
      />
    </View>
  );
}

// ---------- Kartica i tanka crta ----------

export function Kartica({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.kartica, style]}>{children}</View>;
}

export function Linija({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: COLORS.line }, style]} />;
}

// ---------- Ladica s dna ekrana ----------
// Stavi je kao zadnje dijete korijenskog <View style={{ flex: 1 }}> ekrana.
// Animacija je namjerno jednostavna: ladica klizne gore, pozadina se zatamni.
// Dok je ladica otvorena, donja traka s tabovima se sakrije (vidi LadicaKontekst).

// Početni ekran preko ovoga sazna da je neka ladica otvorena (+1 kad se otvori, -1 kad se zatvori).
export const LadicaKontekst = createContext<(promjena: number) => void>(() => {});

export function Ladica({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [prikazana, setPrikazana] = useState(false);
  const [pozadina] = useState(() => new Animated.Value(0));
  const [pomak] = useState(() => new Animated.Value(1)); // 1 = izvan ekrana, 0 = na mjestu
  const visina = Dimensions.get('window').height;
  const insets = useSafeAreaInsets();
  const javi = useContext(LadicaKontekst);

  useEffect(() => {
    if (visible && !prikazana) {
      // Prvo ugradi ladicu u ekran (izvan vidljivog dijela), pa je tek onda animiraj
      setPrikazana(true);
      return;
    }
    if (visible && prikazana) {
      Animated.parallel([
        Animated.timing(pozadina, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pomak, { toValue: 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
      return;
    }
    if (!visible && prikazana) {
      Animated.parallel([
        Animated.timing(pozadina, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(pomak, { toValue: 1, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (finished) setPrikazana(false);
      });
    }
  }, [visible, prikazana, pozadina, pomak]);

  useEffect(() => {
    if (!prikazana) return;
    javi(1);
    return () => javi(-1);
  }, [prikazana, javi]);

  // Tipka "natrag" na Androidu prvo zatvara ladicu
  useEffect(() => {
    if (!visible) return;
    const pretplata = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => pretplata.remove();
  }, [visible, onClose]);

  if (!prikazana) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[s.ladicaPozadina, { opacity: pozadina }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Zatvori" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.ladicaKontejner}
        pointerEvents="box-none">
        <Animated.View
          style={[
            s.ladica,
            { paddingBottom: insets.bottom },
            { transform: [{ translateY: pomak.interpolate({ inputRange: [0, 1], outputRange: [0, visina] }) }] },
          ]}>
          <View style={s.ladicaRucka} />
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ---------- Potvrde ----------
// Alert.alert ne radi u web pregledniku (korisno za testiranje), pa tamo koristimo window.confirm.

export function potvrdi(naslov: string, poruka: string, potvrdiTekst = 'Obriši'): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${naslov}\n\n${poruka}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      naslov,
      poruka,
      [
        { text: 'Odustani', style: 'cancel', onPress: () => resolve(false) },
        { text: potvrdiTekst, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export function obavijesti(naslov: string, poruka?: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(poruka ? `${naslov}\n\n${poruka}` : naslov);
    return;
  }
  Alert.alert(naslov, poruka);
}

const s = StyleSheet.create({
  dugme: {
    minHeight: 52,
    paddingHorizontal: 22,
    borderRadius: RADIUS.gumb,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okrugla: { alignItems: 'center', justifyContent: 'center' },
  segmenti: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  segment: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: RADIUS.gumb },
  klizni: { flexDirection: 'row', gap: RAZMAK_SEGMENATA },
  mjehuric: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: RADIUS.gumb,
    backgroundColor: COLORS.accent,
  },
  klizniStavka: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  klizniTekst: { fontSize: 15, lineHeight: 20, fontWeight: '700' },
  klizniTekstGore: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 4,
    right: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  polje: {
    fontSize: 17,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.polje,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  kartica: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.kartica,
    padding: 18,
  },
  ladicaPozadina: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  ladicaKontejner: { flex: 1, justifyContent: 'flex-end' },
  ladica: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
  },
  ladicaRucka: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.line,
    marginTop: 10,
  },
});
