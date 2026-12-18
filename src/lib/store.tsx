import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import {
  AppState,
  CustomFood,
  Entry,
  MealKey,
  Mode,
  NoviUnos,
  Status,
} from './types';

// Sve što korisnik unese sprema se na mobitel pod ovim ključem (JSON).
export const STORAGE_KEY = 'menza-app:v1';

export const POCETNO_STANJE: AppState = {
  mode: null,
  goal: null,
  customFoods: [],
  entries: [],
  haptics: true,
};

type Akcija =
  | { tip: 'ucitaj'; stanje: AppState }
  | { tip: 'mod'; mode: Mode }
  | { tip: 'cilj'; goal: number | null }
  | { tip: 'vibracija'; ukljuceno: boolean }
  | { tip: 'novoJelo'; jelo: CustomFood }
  | { tip: 'obrisiJelo'; id: string }
  | { tip: 'dodajUnose'; unosi: Entry[] }
  | { tip: 'obrisiUnos'; id: string }
  | { tip: 'obrisiSveUnose' };

export function reducer(stanje: AppState, a: Akcija): AppState {
  switch (a.tip) {
    case 'ucitaj':
      return a.stanje;
    case 'mod':
      return { ...stanje, mode: a.mode };
    case 'cilj':
      return { ...stanje, goal: a.goal };
    case 'vibracija':
      return { ...stanje, haptics: a.ukljuceno };
    case 'novoJelo':
      return { ...stanje, customFoods: [...stanje.customFoods, a.jelo] };
    case 'obrisiJelo':
      // Brišemo samo iz popisa vlastitih jela. Unosi u dnevniku ostaju
      // (u njima su spremljene vrijednosti, pa povijest ostaje točna).
      return { ...stanje, customFoods: stanje.customFoods.filter((j) => j.id !== a.id) };
    case 'dodajUnose':
      return { ...stanje, entries: [...stanje.entries, ...a.unosi] };
    case 'obrisiUnos':
      return { ...stanje, entries: stanje.entries.filter((e) => e.id !== a.id) };
    case 'obrisiSveUnose':
      return { ...stanje, entries: [] };
  }
}

export function noviId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---- Čitanje iz memorije: ništa ne vjerujemo slijepo ----

const MODOVI: Mode[] = ['menza', 'dnevnik'];
const OBROCI: MealKey[] = ['dorucak', 'rucak', 'uzina', 'vecera', 'ostalo'];
const STATUSI: Status[] = ['calculated', 'incomplete', 'estimate', 'manual'];

const brojIliNull = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;

const tekst = (v: unknown): string => (typeof v === 'string' ? v : '');

export function ocisti(raw: unknown): AppState {
  if (typeof raw !== 'object' || raw === null) return POCETNO_STANJE;
  const r = raw as Record<string, unknown>;

  const mode = MODOVI.includes(r.mode as Mode) ? (r.mode as Mode) : null;
  const goal = brojIliNull(r.goal);

  const customFoods: CustomFood[] = [];
  if (Array.isArray(r.customFoods)) {
    for (const j of r.customFoods) {
      if (typeof j !== 'object' || j === null) continue;
      const o = j as Record<string, unknown>;
      const kcal = brojIliNull(o.kcal);
      const name = tekst(o.name).trim();
      if (!name || kcal === null) continue;
      customFoods.push({
        id: tekst(o.id) || noviId(),
        name,
        kcal,
        protein: brojIliNull(o.protein),
        carbs: brojIliNull(o.carbs),
        fat: brojIliNull(o.fat),
      });
    }
  }

  const entries: Entry[] = [];
  if (Array.isArray(r.entries)) {
    for (const e of r.entries) {
      if (typeof e !== 'object' || e === null) continue;
      const o = e as Record<string, unknown>;
      const kcal = brojIliNull(o.kcal);
      const date = tekst(o.date);
      if (kcal === null || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const source = o.source === 'menza' || o.source === 'custom' ? o.source : 'manual';
      entries.push({
        id: tekst(o.id) || noviId(),
        date,
        meal: OBROCI.includes(o.meal as MealKey) ? (o.meal as MealKey) : 'ostalo',
        name: tekst(o.name) || 'Unos',
        source,
        status: STATUSI.includes(o.status as Status) ? (o.status as Status) : null,
        portions: brojIliNull(o.portions) ?? 1,
        kcal,
        protein: brojIliNull(o.protein),
        carbs: brojIliNull(o.carbs),
        fat: brojIliNull(o.fat),
      });
    }
  }

  // Vibracija je uključena dok je korisnik izričito ne isključi (i za stare spremljene podatke)
  const haptics = r.haptics !== false;

  return { mode, goal, customFoods, entries, haptics };
}

// ---- Context: jedno mjesto iz kojeg svi ekrani čitaju i mijenjaju podatke ----

type StoreValue = {
  ucitano: boolean;
  state: AppState;
  postaviMod: (mode: Mode) => void;
  postaviCilj: (goal: number | null) => void;
  postaviVibraciju: (ukljuceno: boolean) => void;
  dodajVlastitoJelo: (jelo: Omit<CustomFood, 'id'>) => CustomFood;
  obrisiVlastitoJelo: (id: string) => void;
  dodajUnose: (unosi: NoviUnos[]) => void;
  obrisiUnos: (id: string) => void;
  obrisiSveUnose: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, POCETNO_STANJE);
  const [ucitano, setUcitano] = useState(false);

  // 1) Pri pokretanju učitaj spremljene podatke
  useEffect(() => {
    let prekinuto = false;
    (async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEY);
        if (json && !prekinuto) {
          dispatch({ tip: 'ucitaj', stanje: ocisti(JSON.parse(json)) });
        }
      } catch {
        // oštećeni podaci: počni ispočetka umjesto da se aplikacija sruši
      } finally {
        if (!prekinuto) setUcitano(true);
      }
    })();
    return () => {
      prekinuto = true;
    };
  }, []);

  // 2) Nakon svake promjene spremi (ali tek kad je učitavanje gotovo,
  //    da prazno početno stanje ne prepiše stare podatke)
  useEffect(() => {
    if (!ucitano) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ucitano]);

  const postaviMod = useCallback((mode: Mode) => dispatch({ tip: 'mod', mode }), []);
  const postaviCilj = useCallback((goal: number | null) => dispatch({ tip: 'cilj', goal }), []);
  const postaviVibraciju = useCallback((ukljuceno: boolean) => dispatch({ tip: 'vibracija', ukljuceno }), []);
  const dodajVlastitoJelo = useCallback((jelo: Omit<CustomFood, 'id'>) => {
    const novo: CustomFood = { ...jelo, id: noviId() };
    dispatch({ tip: 'novoJelo', jelo: novo });
    return novo;
  }, []);
  const obrisiVlastitoJelo = useCallback((id: string) => dispatch({ tip: 'obrisiJelo', id }), []);
  const dodajUnose = useCallback(
    (unosi: NoviUnos[]) =>
      dispatch({ tip: 'dodajUnose', unosi: unosi.map((u) => ({ ...u, id: noviId() })) }),
    []
  );
  const obrisiUnos = useCallback((id: string) => dispatch({ tip: 'obrisiUnos', id }), []);
  const obrisiSveUnose = useCallback(() => dispatch({ tip: 'obrisiSveUnose' }), []);

  const value = useMemo<StoreValue>(
    () => ({
      ucitano,
      state,
      postaviMod,
      postaviCilj,
      postaviVibraciju,
      dodajVlastitoJelo,
      obrisiVlastitoJelo,
      dodajUnose,
      obrisiUnos,
      obrisiSveUnose,
    }),
    [ucitano, state, postaviMod, postaviCilj, postaviVibraciju, dodajVlastitoJelo, obrisiVlastitoJelo, dodajUnose, obrisiUnos, obrisiSveUnose]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore se mora koristiti unutar <StoreProvider>');
  return v;
}
