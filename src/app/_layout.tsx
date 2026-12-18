import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '../components/kontrole';
import { StoreProvider } from '../lib/store';
import { COLORS as c } from '../lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Aplikacija je samo tamna: boje su zadane ovdje i u lib/theme.ts, ne ovise o postavci telefona.
const TEMA = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: c.primary,
    background: c.bg,
    card: c.bg,
    text: c.text,
    border: c.border,
    notification: c.primary,
  },
};

// Korijenski raspored, kao u Postu: fontovi Nunito, ekrani bez sistemskog zaglavlja
// (svaki ekran crta svoje) i kratka poruka pri vrhu koja se može prikazati s bilo kojeg ekrana.
export default function RootLayout() {
  const [fontoviUcitani, greskaFonta] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  const spremno = fontoviUcitani || greskaFonta !== null;

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, []);

  useEffect(() => {
    if (spremno) SplashScreen.hideAsync().catch(() => {});
  }, [spremno]);

  if (!spremno) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={TEMA}>
        <StoreProvider>
          <ToastProvider>
            <View style={{ flex: 1, backgroundColor: c.bg }}>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: c.bg },
                  animation: 'slide_from_right',
                }}>
                <Stack.Screen name="index" options={{ animation: 'fade' }} />
                <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="jelo/[id]" />
                <Stack.Screen name="dodaj" options={{ animation: 'slide_from_bottom' }} />
              </Stack>
            </View>
          </ToastProvider>
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
