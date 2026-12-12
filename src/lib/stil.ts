import type { TextStyle } from 'react-native';
import { COLORS } from './theme';

// Zajednički razmak od ruba ekrana
export const PAD = 18;

// Zaobljenja: kartice su jako zaobljene, gumbi su "tablete"
export const RADIUS = { kartica: 22, polje: 14, gumb: 999 };

// Brojevi iste širine, da se stupci lijepo poravnaju
const BROJEVI: TextStyle['fontVariant'] = ['tabular-nums'];

// Tipografske veličine na jednom mjestu. Koristimo sistemski font mobitela (na Androidu Roboto),
// jer je najčitljiviji i ne treba ga posebno učitavati.
export const TIP = {
  naslov: { fontSize: 32, lineHeight: 38, fontWeight: '700', color: COLORS.text },
  sekcija: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: COLORS.text },
  jelo: { fontSize: 17, lineHeight: 23, fontWeight: '600', color: COLORS.text },
  veliki: { fontSize: 44, lineHeight: 52, fontWeight: '700', color: COLORS.text, fontVariant: BROJEVI },
  srednji: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: COLORS.text, fontVariant: BROJEVI },
  vrijednost: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: COLORS.text, fontVariant: BROJEVI },
  tekst: { fontSize: 16, lineHeight: 23, color: COLORS.text },
  sub: { fontSize: 15, lineHeight: 21, color: COLORS.sub },
  mali: { fontSize: 14, lineHeight: 19, color: COLORS.sub },
  broj: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: COLORS.text, fontVariant: BROJEVI },
  gumb: { fontSize: 16, lineHeight: 20, fontWeight: '700' },
  znacka: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
} satisfies Record<string, TextStyle>;
