import React from 'react';
import { View } from 'react-native';

import { COLORS as c } from '../lib/theme';
import { T } from './kontrole';

/** Logo kao u Postu: prva polovica debela, druga tanka i siva, s razmakom između slova. */
export function Logo({ size = 21 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }} accessibilityRole="header" accessibilityLabel="Gablec">
      <T weight="black" size={size} style={{ letterSpacing: size * 0.24 }}>
        GAB
      </T>
      <T weight="regular" size={size} color={c.sub} style={{ letterSpacing: size * 0.24 }}>
        LEC
      </T>
    </View>
  );
}
