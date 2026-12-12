import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StoreProvider } from '../lib/store';
import { COLORS } from '../lib/theme';

// Aplikacija je samo tamna: boje su zadane ovdje i u lib/theme.ts, ne ovise o postavci telefona.
const TEMA = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.accent,
    background: COLORS.bg,
    card: COLORS.bg,
    text: COLORS.text,
    border: COLORS.line,
    notification: COLORS.accent,
  },
};

// Korijenski raspored: sve ekrane omata "trgovina" s podacima i slaže ih u stog
// (novi ekran dolazi preko prethodnog, a "natrag" ga skida).
// Početni ekran (index) sam crta svoj vrh i donju traku s tabovima.
export default function RootLayout() {
  return (
    <ThemeProvider value={TEMA}>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.bg },
            headerTintColor: COLORS.text,
            headerTitleStyle: { fontSize: 19, fontWeight: '700', color: COLORS.text },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: COLORS.bg },
          }}>
          <Stack.Screen name="index" options={{ headerShown: false, title: 'M-cal' }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="jelo/[id]" options={{ title: '' }} />
          <Stack.Screen name="dodaj" options={{ title: 'Dodaj u dnevnik' }} />
        </Stack>
      </StoreProvider>
    </ThemeProvider>
  );
}
