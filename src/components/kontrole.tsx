import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  PressableProps,
  RefreshControlProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '../lib/store';
import { COLORS as c, FONTS, FontWeightKey } from '../lib/theme';
import { Icon, IconName } from './Icon';

// Gradivni elementi sučelja. Izgled i ponašanje preuzeti su iz aplikacije Post
// (isti fontovi, kartice, gumbi, ladice, poruke i animacije).

// ---------- Tekst ----------

type TProps = TextProps & {
  size?: number;
  weight?: FontWeightKey;
  color?: string;
  sub?: boolean;
  faint?: boolean;
  center?: boolean;
  style?: StyleProp<TextStyle>;
};

export function T({ size = 15, weight = 'regular', color, sub, faint, center, style, ...rest }: TProps) {
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: FONTS[weight],
          fontSize: size,
          color: color ?? (faint ? c.faint : sub ? c.sub : c.text),
          textAlign: center ? 'center' : undefined,
          includeFontPadding: false,
        },
        style,
      ]}
    />
  );
}

// ---------- Vibracija ----------

export type VrstaVibracije = 'light' | 'medium' | 'success' | 'select';

/** Vraća funkciju za laganu vibraciju (ako je uključena u Postavkama). */
export function useHaptika() {
  const { state } = useStore();
  const ukljuceno = state.haptics;
  return useCallback(
    (vrsta: VrstaVibracije = 'light') => {
      if (!ukljuceno || Platform.OS === 'web') return;
      try {
        if (vrsta === 'success') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        } else if (vrsta === 'select') {
          Haptics.selectionAsync().catch(() => {});
        } else {
          Haptics.impactAsync(
            vrsta === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
          ).catch(() => {});
        }
      } catch {
        // Vibracija nije dostupna na ovom uređaju.
      }
    },
    [ukljuceno]
  );
}

// ---------- Dodir koji se lagano smanji ----------

type PSProps = PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: React.ReactNode };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable koji se lagano smanji dok je pritisnut. */
export function PressableScale({ style, scaleTo = 0.96, children, onPressIn, onPressOut, disabled, ...rest }: PSProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: v === 1 ? 6 : 0 }).start();
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale }], opacity: disabled ? 0.45 : 1 }]}>
      {children}
    </AnimatedPressable>
  );
}

/** Sadržaj se pri prvom prikazu lagano pojavi i klizne prema gore. */
export function FadeIn({
  delay = 0,
  children,
  style,
  from = 14,
}: {
  delay?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  from?: number;
}) {
  const [v] = useState(() => new Animated.Value(0));
  const pomak = useMemo(() => v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }), [v, from]);
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, delay]);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: pomak }] }]}>{children}</Animated.View>;
}

// ---------- Kartica, gumbi ----------

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return <View style={[{ backgroundColor: c.card, borderRadius: 20, padding: 16 }, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  style,
  disabled,
  small,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'ghost' | 'danger' | 'gradient';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
}) {
  const bg =
    variant === 'primary'
      ? c.primary
      : variant === 'soft'
        ? c.primarySoft
        : variant === 'danger'
          ? 'rgba(248,113,113,0.14)'
          : 'transparent';
  const fg =
    variant === 'primary' ? c.onPrimary : variant === 'gradient' ? '#FFFFFF' : variant === 'danger' ? c.danger : c.primary;
  const height = small ? 40 : 54;
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height, paddingHorizontal: 14 }}>
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <T weight="bold" size={small ? 14 : 17} color={fg} numberOfLines={1}>
        {title}
      </T>
    </View>
  );
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[{ borderRadius: height / 2, overflow: 'hidden', backgroundColor: bg }, style]}>
      {variant === 'gradient' ? (
        <LinearGradient colors={[c.gradient[0], c.gradient[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          {inner}
        </LinearGradient>
      ) : (
        inner
      )}
    </PressableScale>
  );
}

export function IconButton({
  name,
  onPress,
  size = 40,
  color,
  bg,
  label,
}: {
  name: IconName;
  onPress: () => void;
  size?: number;
  color?: string;
  bg?: string;
  label?: string; // za čitače ekrana
}) {
  return (
    <PressableScale
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg ?? c.card,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={name} size={size * 0.5} color={color ?? c.text} />
    </PressableScale>
  );
}

// ---------- Odabir jedne opcije (segmenti) ----------
// Izgleda kao u Postu. Da klizanje ne zapinje: animacija kreće odmah na dodir i vrti se na
// native driveru, interpolacija se ne stvara ponovno pri svakom crtanju, a roditelj novi odabir
// dobije tek kadar kasnije. S "odgodi" roditelj ga dobije tek kad je klizanje gotovo
// (za popise kojima je skupo ponovno nacrtati retke).

const ODGODA_SEGMENATA = 220;

export function Segmented<V extends string>({
  options,
  value,
  onChange,
  style,
  odgodi = false,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  style?: StyleProp<ViewStyle>;
  odgodi?: boolean;
}) {
  const haptika = useHaptika();
  const [w, setW] = useState(0);
  const n = options.length;
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const [anim] = useState(() => new Animated.Value(idx));
  const [oznaceni, setOznaceni] = useState<V>(value); // podebljani natpis, mijenja se odmah na dodir
  // Kad se odabir promijeni izvana, natpis ga prati (React preporučuje ovo umjesto efekta)
  const [prosliValue, setProsliValue] = useState<V>(value);
  if (value !== prosliValue) {
    setProsliValue(value);
    setOznaceni(value);
  }
  const cilj = useRef(idx);
  const prosliBroj = useRef(n);
  const tajmer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const animiraj = useCallback(
    (i: number) => {
      cilj.current = i;
      Animated.spring(anim, { toValue: i, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
    },
    [anim]
  );

  // Odabir promijenjen izvana ili promijenjen broj opcija: pomakni pozadinu
  useEffect(() => {
    if (prosliBroj.current !== n) {
      prosliBroj.current = n;
      cilj.current = idx;
      anim.setValue(idx);
      return;
    }
    if (idx !== cilj.current) animiraj(idx);
  }, [idx, n, anim, animiraj]);

  useEffect(
    () => () => {
      if (tajmer.current) clearTimeout(tajmer.current);
    },
    []
  );

  function odaberi(i: number, v: V) {
    if (i === cilj.current) return;
    setOznaceni(v);
    animiraj(i);
    haptika('select');
    if (tajmer.current) clearTimeout(tajmer.current);
    if (odgodi) {
      tajmer.current = setTimeout(() => onChange(v), ODGODA_SEGMENATA);
    } else {
      requestAnimationFrame(() => onChange(v));
    }
  }

  const segW = w > 0 ? (w - 8) / n : 0;
  const zadnji = Math.max(1, n - 1);
  const pomak = useMemo(
    () => anim.interpolate({ inputRange: [0, zadnji], outputRange: [0, segW * zadnji] }),
    [anim, zadnji, segW]
  );

  return (
    <View
      onLayout={(e) => {
        const nova = e.nativeEvent.layout.width;
        setW((stara) => (Math.abs(stara - nova) < 0.5 ? stara : nova));
      }}
      style={[{ flexDirection: 'row', backgroundColor: c.card2, borderRadius: 14, padding: 4 }, style]}>
      {segW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 4,
            bottom: 4,
            left: 4,
            width: segW,
            borderRadius: 10,
            backgroundColor: c.border,
            transform: [{ translateX: pomak }],
          }}
        />
      ) : null}
      {options.map((o, i) => {
        const aktivan = o.value === oznaceni;
        return (
          <Pressable
            key={o.value}
            onPress={() => odaberi(i, o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: aktivan }}
            style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 2, alignItems: 'center' }}>
            <T weight={aktivan ? 'bold' : 'semibold'} size={13} color={aktivan ? c.text : c.sub} numberOfLines={1}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Padajući izbornik ----------

export type DropdownOpcija<V extends string> = { value: V; label: string; sub?: string };

/** Gumb koji ispod sebe otvara popis opcija (npr. odabir dana u jelovniku). */
export function Dropdown<V extends string>({
  options,
  value,
  onChange,
  label,
  icon,
  style,
}: {
  options: DropdownOpcija<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string; // što se bira, za čitače ekrana (npr. "Dan jelovnika")
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const haptika = useHaptika();
  const insets = useSafeAreaInsets();
  const okidac = useRef<React.ComponentRef<typeof View>>(null);
  const zatvaranje = useRef(false);
  const [polozaj, setPolozaj] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [prikaz] = useState(() => new Animated.Value(0)); // 0 = zatvoreno, 1 = otvoreno
  const odabrana = options.find((o) => o.value === value) ?? options[0];

  const vidljivost = useMemo(
    () => prikaz.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    [prikaz]
  );
  const pomak = useMemo(() => prikaz.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }), [prikaz]);
  const skala = useMemo(() => prikaz.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }), [prikaz]);
  const okret = useMemo(() => prikaz.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }), [prikaz]);

  // Izbornik se otvara s malim oprugom, kao ladice
  useEffect(() => {
    if (!polozaj) return;
    Animated.spring(prikaz, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 4 }).start();
  }, [polozaj, prikaz]);

  function otvori() {
    if (polozaj || !okidac.current) return;
    haptika('light');
    okidac.current.measureInWindow((x, y, w, h) => {
      prikaz.setValue(0);
      setPolozaj({ x, y, w, h });
    });
  }

  function zatvori(nakon?: () => void) {
    if (zatvaranje.current) return;
    zatvaranje.current = true;
    Animated.timing(prikaz, { toValue: 0, duration: 130, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(
      () => {
        zatvaranje.current = false;
        setPolozaj(null);
        // Sadržaj se mijenja tek kad se izbornik zatvori, da animacija ne zapne
        if (nakon) requestAnimationFrame(nakon);
      }
    );
  }

  function odaberi(v: V) {
    haptika('select');
    zatvori(v !== value ? () => onChange(v) : undefined);
  }

  const vrh = polozaj ? polozaj.y + polozaj.h + 6 : 0;
  const maxVisina = Math.max(160, Dimensions.get('window').height - vrh - insets.bottom - 16);

  return (
    <>
      <View ref={okidac} collapsable={false} style={style}>
        <PressableScale
          scaleTo={0.98}
          onPress={otvori}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${odabrana?.label ?? ''}`}
          accessibilityState={{ expanded: polozaj !== null }}
          style={dd.okidac}>
          {icon ? (
            <View style={dd.ikona}>
              <Icon name={icon} size={18} color={c.primary} />
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <T weight="bold" size={15} numberOfLines={1}>
              {odabrana?.label ?? ''}
            </T>
            {odabrana?.sub ? (
              <T sub size={12.5} numberOfLines={1} style={{ marginTop: 1 }}>
                {odabrana.sub}
              </T>
            ) : null}
          </View>
          <Animated.View style={{ transform: [{ rotate: okret }] }}>
            <Icon name="chevronDown" size={18} color={c.sub} />
          </Animated.View>
        </PressableScale>
      </View>

      <Modal
        visible={polozaj !== null}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => zatvori()}>
        <Animated.View style={[StyleSheet.absoluteFill, dd.pozadina, { opacity: vidljivost }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => zatvori()} accessibilityLabel="Zatvori izbornik" />
        </Animated.View>
        {polozaj ? (
          <Animated.View
            style={[
              dd.popis,
              {
                top: vrh,
                left: polozaj.x,
                width: polozaj.w,
                maxHeight: maxVisina,
                opacity: vidljivost,
                transformOrigin: 'top',
                transform: [{ translateY: pomak }, { scale: skala }],
              },
            ]}>
            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
              {options.map((o) => {
                const aktivna = o.value === value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => odaberi(o.value)}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: aktivna }}
                    style={({ pressed }) => [
                      dd.opcija,
                      { backgroundColor: aktivna ? c.primarySoft : pressed ? c.border : 'transparent' },
                    ]}>
                    <View style={{ flex: 1 }}>
                      <T weight={aktivna ? 'bold' : 'semibold'} size={15} numberOfLines={1}>
                        {o.label}
                      </T>
                      {o.sub ? (
                        <T sub size={12.5} numberOfLines={1} style={{ marginTop: 1 }}>
                          {o.sub}
                        </T>
                      ) : null}
                    </View>
                    {aktivna ? <Icon name="check" size={18} color={c.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Animated.View>
        ) : null}
      </Modal>
    </>
  );
}

const dd = StyleSheet.create({
  okidac: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.card2,
    borderRadius: 14,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
  },
  ikona: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pozadina: { backgroundColor: 'rgba(0,0,0,0.45)' },
  popis: {
    position: 'absolute',
    backgroundColor: c.card2,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    padding: 6,
    overflow: 'hidden',
  },
  opcija: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
});

// ---------- Naslovi, retci, sitnice ----------

export function SectionTitle({
  title,
  icon,
  action,
  onAction,
  style,
}: {
  title: string;
  icon?: IconName;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', marginTop: 26, marginBottom: 12 }, style]}>
      {icon ? (
        <View style={{ marginRight: 8 }}>
          <Icon name={icon} size={18} color={c.primary} />
        </View>
      ) : null}
      <T weight="bold" size={20} style={{ flex: 1 }}>
        {title}
      </T>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <T weight="semibold" size={14} color={c.primary}>
            {action}
          </T>
          <Icon name="chevronRight" size={14} color={c.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({
  icon,
  emoji,
  title,
  subtitle,
  right,
  onPress,
  tint,
  last,
  selected,
}: {
  icon?: IconName;
  emoji?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  tint?: string;
  last?: boolean;
  selected?: boolean; // za retke koji se biraju (pristupačnost)
}) {
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 13,
        paddingHorizontal: 16,
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
        gap: 12,
      }}>
      {icon || emoji ? (
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            backgroundColor: tint ? hexAlpha(tint, '22') : c.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {emoji ? <T size={17}>{emoji}</T> : icon ? <Icon name={icon} size={18} color={tint ?? c.primary} /> : null}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T weight="semibold" size={15}>
          {title}
        </T>
        {subtitle ? (
          <T sub size={12.5} style={{ marginTop: 2 }}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevronRight" size={16} color={c.faint} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: c.border }}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={selected === undefined ? undefined : { selected }}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

// Boja "#RRGGBB" + prozirnost "22" (kao u Postu)
function hexAlpha(hex: string, alpha: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? `${hex}${alpha}` : hex;
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: c.card2, true: c.primary }}
      thumbColor={Platform.OS === 'android' ? (value ? '#FFFFFF' : c.faint) : undefined}
      ios_backgroundColor={c.card2}
      // Samo za web pregled: bijeli kružić kao na Androidu
      {...(Platform.OS === 'web' ? ({ activeThumbColor: '#FFFFFF' } as object) : {})}
    />
  );
}

export function Chip({
  label,
  active,
  onPress,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!active }}
      style={[
        {
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: active ? c.primary : c.card2,
        },
        style,
      ]}>
      <T weight="bold" size={13} color={active ? c.onPrimary : c.sub}>
        {label}
      </T>
    </PressableScale>
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: c.card2 }}>
      <T size={11} weight="semibold" color={color ?? c.sub}>
        {label}
      </T>
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }, style]} />;
}

/** Mala statistika: velika vrijednost i oznaka ispod (kao u Postovom dnevniku). */
export function MiniStat({ label, value, align = 'center' }: { label: string; value: string; align?: 'center' | 'left' }) {
  return (
    <View style={{ flex: 1, alignItems: align === 'center' ? 'center' : 'flex-start' }}>
      <T weight="heavy" size={17}>
        {value}
      </T>
      <T faint size={11.5} weight="semibold">
        {label}
      </T>
    </View>
  );
}

// ---------- Polje za unos ----------

// Web preglednik oko polja crta vlastiti okvir; na mobitelu ovo ne radi ništa.
const BEZ_OKVIRA = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as unknown as TextStyle;

type InputProps = TextInputProps & {
  label?: string; // mala oznaka iznad polja
  icon?: IconName; // ikona na početku (npr. povećalo)
  velik?: boolean; // veći, deblji brojevi (kao u Postovom onboardingu)
  bg?: string;
  wrapStyle?: StyleProp<ViewStyle>;
};

export function Input({ label, icon, velik, bg, wrapStyle, style, ...rest }: InputProps) {
  return (
    <View style={wrapStyle}>
      {label ? (
        <T sub weight="semibold" size={13} style={{ marginBottom: 8 }}>
          {label}
        </T>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: bg ?? c.card2,
          borderRadius: velik ? 18 : 14,
          paddingHorizontal: icon ? 14 : 0,
        }}>
        {icon ? <Icon name={icon} size={18} color={c.faint} /> : null}
        <TextInput
          {...rest}
          placeholderTextColor={c.faint}
          selectionColor={c.primary}
          cursorColor={c.primary}
          keyboardAppearance="dark"
          style={[
            {
              flex: 1,
              minWidth: 0,
              height: velik ? 60 : 50,
              color: c.text,
              fontFamily: velik ? FONTS.heavy : FONTS.semibold,
              fontSize: velik ? 22 : 16,
              paddingHorizontal: icon ? 10 : 16,
            },
            BEZ_OKVIRA,
            style,
          ]}
        />
        {icon && typeof rest.value === 'string' && rest.value !== '' && rest.onChangeText ? (
          <Pressable
            onPress={() => rest.onChangeText?.('')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Očisti">
            <Icon name="close" size={16} color={c.faint} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// ---------- Ekran ----------

/** Naslov ekrana kao u Postu: veliki debeli naslov i gumb desno. */
export function ScreenHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 6, gap: 12 }}>
      <T weight="heavy" size={30} style={{ flex: 1 }}>
        {title}
      </T>
      {right}
    </View>
  );
}

/** Ekran koji se pomiče, s razmakom od ruba i vrha ekrana. */
export function Screen({
  title,
  right,
  children,
  contentStyle,
  refreshControl,
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[{ paddingTop: insets.top + 4, paddingHorizontal: 20, paddingBottom: 40 }, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}>
      {title ? <ScreenHeader title={title} right={right} /> : null}
      {children}
    </ScrollView>
  );
}

// ---------- Ladica s dna ekrana ----------
// Izgleda kao Postova (opruga pri otvaranju, naslov i gumb za zatvaranje). Crta se unutar ekrana
// (ne u zasebnom prozoru), pa je tipkovnica ne prekriva. Stavi je kao zadnje dijete korijenskog
// <View style={{ flex: 1 }}> ekrana. Dok je otvorena, donja traka s tabovima se sakrije.

/** Početni ekran preko ovoga sazna da je neka ladica otvorena (+1 kad se otvori, -1 kad se zatvori). */
export const LadicaKontekst = createContext<(promjena: number) => void>(() => {});

export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const javi = useContext(LadicaKontekst);
  const [prikazana, setPrikazana] = useState(false);
  const [anim] = useState(() => new Animated.Value(0)); // 0 = skrivena, 1 = otvorena
  const visina = Dimensions.get('window').height;
  const pomak = useMemo(() => anim.interpolate({ inputRange: [0, 1], outputRange: [visina, 0] }), [anim, visina]);

  useEffect(() => {
    if (visible && !prikazana) {
      // Prvo ugradi ladicu u ekran (izvan vidljivog dijela), pa je tek onda animiraj
      setPrikazana(true);
      return;
    }
    if (visible && prikazana) {
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 4 }).start();
      return;
    }
    if (!visible && prikazana) {
      Animated.timing(anim, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished) setPrikazana(false);
        }
      );
    }
  }, [visible, prikazana, anim]);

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
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay, opacity: anim }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Zatvori" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, justifyContent: 'flex-end' }}
        pointerEvents="box-none">
        <Animated.View
          style={{
            backgroundColor: c.card,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: insets.bottom + 20,
            maxHeight: '90%',
            transform: [{ translateY: pomak }],
          }}>
          <View
            style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: 14 }}
          />
          {title ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 12 }}>
              <T weight="heavy" size={21} style={{ flex: 1 }}>
                {title}
              </T>
              <IconButton name="close" size={34} onPress={onClose} bg={c.card2} label="Zatvori" />
            </View>
          ) : null}
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ---------- Kratka poruka pri vrhu ekrana ----------

const ToastKontekst = createContext<(poruka: string) => void>(() => {});

/** Prikaži kratku poruku pri vrhu ekrana (npr. "Dodano u ručak"). */
export function useToast() {
  return useContext(ToastKontekst);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const tajmer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (tajmer.current) clearTimeout(tajmer.current);
    tajmer.current = setTimeout(() => setMsg(null), 1800);
  }, []);
  useEffect(
    () => () => {
      if (tajmer.current) clearTimeout(tajmer.current);
    },
    []
  );
  return (
    <ToastKontekst.Provider value={show}>
      {children}
      <Toast msg={msg} />
    </ToastKontekst.Provider>
  );
}

function Toast({ msg }: { msg: string | null }) {
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0));
  // Zadnja poruka ostaje u pilulici dok ona nestaje
  const [text, setText] = useState(msg);
  if (msg && msg !== text) setText(msg);
  const pomak = useMemo(() => anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }), [anim]);
  useEffect(() => {
    Animated.spring(anim, { toValue: msg ? 1 : 0, useNativeDriver: true, speed: 16, bounciness: 6 }).start();
  }, [msg, anim]);
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        alignSelf: 'center',
        maxWidth: '90%',
        opacity: anim,
        transform: [{ translateY: pomak }],
        backgroundColor: '#F5F6FA',
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 999,
      }}>
      <T weight="bold" size={14} color="#0B0C10" center>
        {text ?? ''}
      </T>
    </Animated.View>
  );
}

// ---------- Potvrda drugim dodirom ----------
// Kao u Postu: umjesto skočnog prozora, prvi dodir pita "Sigurno?", a tek drugi briše.

export function usePotvrda(trajanje = 3000) {
  const [naoruzano, setNaoruzano] = useState<string | null>(null);
  const tajmer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (tajmer.current) clearTimeout(tajmer.current);
    },
    []
  );
  const pokusaj = useCallback(
    (kljuc: string, akcija: () => void) => {
      if (tajmer.current) clearTimeout(tajmer.current);
      if (naoruzano === kljuc) {
        setNaoruzano(null);
        akcija();
        return;
      }
      setNaoruzano(kljuc);
      tajmer.current = setTimeout(() => setNaoruzano(null), trajanje);
    },
    [naoruzano, trajanje]
  );
  return { naoruzano, pokusaj };
}
