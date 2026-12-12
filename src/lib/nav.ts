import { Href, router } from 'expo-router';

// Expo Router provjerava rute tipovima i zna se buniti na rute s parametrima.
// Ovi mali pomoćnici to zaobilaze: rutu šaljemo kao običan tekst, npr. idi('/jelo/pizza').

export const idi = (putanja: string) => router.push(putanja as Href);

export const zamijeni = (putanja: string) => router.replace(putanja as Href);

export const nazad = () => {
  if (router.canGoBack()) router.back();
  else router.replace('/' as Href);
};
