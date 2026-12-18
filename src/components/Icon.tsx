import React from 'react';
// Ikone preuzete iz aplikacije Post (iste linije i zaobljenja), uz nekoliko novih.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'timer'
  | 'plans'
  | 'calendar'
  | 'me'
  | 'gear'
  | 'plus'
  | 'minus'
  | 'pencil'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'close'
  | 'drop'
  | 'trash'
  | 'check'
  | 'infinity'
  | 'play'
  | 'stop'
  | 'bookmark'
  | 'bell'
  | 'palette'
  | 'clock'
  | 'fork'
  | 'hourglass'
  | 'chart'
  | 'share'
  | 'download'
  | 'info'
  | 'sparkle'
  | 'flag'
  | 'layers'
  | 'search'
  | 'menu'
  | 'external';

type Props = { name: IconName; size?: number; color: string; strokeWidth?: number; fill?: boolean };

export function Icon({ name, size = 22, color, strokeWidth = 2, fill = false }: Props) {
  const p = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  const filled = fill ? color : 'none';
  let body: React.ReactNode = null;
  switch (name) {
    case 'timer':
      body = (
        <>
          <Circle cx={12} cy={13.5} r={7.5} {...p} />
          <Path d="M12 13.5V10M10 3h4M18.5 6.5l1.2-1.2" {...p} />
        </>
      );
      break;
    case 'plans':
    case 'layers':
      body = (
        <>
          <Path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z" {...p} fill={filled} />
          <Path d="M3.5 12.5l8.5 4.5 8.5-4.5M3.5 16.5l8.5 4.5 8.5-4.5" {...p} />
        </>
      );
      break;
    case 'calendar':
      body = (
        <>
          <Rect x={3.5} y={5} width={17} height={15.5} rx={3.5} {...p} />
          <Path d="M8 3v4M16 3v4M3.5 10h17" {...p} />
        </>
      );
      break;
    case 'me':
    case 'chart':
      body = (
        <>
          <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...p} />
        </>
      );
      break;
    case 'gear':
      body = (
        <>
          <Circle cx={12} cy={12} r={3} {...p} />
          <Path
            d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
            {...p}
          />
        </>
      );
      break;
    case 'plus':
      body = <Path d="M12 5v14M5 12h14" {...p} />;
      break;
    case 'minus':
      body = <Path d="M5 12h14" {...p} />;
      break;
    case 'pencil':
      body = <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" {...p} />;
      break;
    case 'chevronRight':
      body = <Path d="M9 5l7 7-7 7" {...p} />;
      break;
    case 'chevronLeft':
      body = <Path d="M15 5l-7 7 7 7" {...p} />;
      break;
    case 'chevronDown':
      body = <Path d="M5 9l7 7 7-7" {...p} />;
      break;
    case 'close':
      body = <Path d="M6 6l12 12M18 6L6 18" {...p} />;
      break;
    case 'drop':
      body = <Path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z" {...p} fill={filled} />;
      break;
    case 'trash':
      body = <Path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" {...p} />;
      break;
    case 'check':
      body = <Path d="M4.5 12.5l5 5 10-11" {...p} />;
      break;
    case 'infinity':
      body = (
        <Path
          d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z"
          {...p}
        />
      );
      break;
    case 'play':
      body = <Path d="M7 4.5v15l12-7.5z" {...p} fill={filled} />;
      break;
    case 'stop':
      body = <Rect x={6} y={6} width={12} height={12} rx={2.5} {...p} fill={filled} />;
      break;
    case 'bookmark':
      body = <Path d="M6 3.5h12v17l-6-4-6 4z" {...p} fill={filled} />;
      break;
    case 'bell':
      body = <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" {...p} />;
      break;
    case 'palette':
      body = (
        <>
          <Path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.8 0-1.4-1.2-1.8-1.2-3 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z" {...p} />
          <Circle cx={7.5} cy={11} r={1.2} fill={color} />
          <Circle cx={10.5} cy={7} r={1.2} fill={color} />
          <Circle cx={15} cy={7.5} r={1.2} fill={color} />
        </>
      );
      break;
    case 'clock':
      body = (
        <>
          <Circle cx={12} cy={12} r={8.5} {...p} />
          <Path d="M12 7.5V12l3 2" {...p} />
        </>
      );
      break;
    case 'fork':
      body = <Path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11M16.5 21V3c-2 1.5-3 4-3 7h3" {...p} />;
      break;
    case 'hourglass':
      body = <Path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 9 5 9 9s-9 4-9 9M16.5 3c0 5-9 5-9 9s9 4 9 9" {...p} />;
      break;
    case 'share':
      body = <Path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" {...p} />;
      break;
    case 'download':
      body = <Path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" {...p} />;
      break;
    case 'info':
      body = (
        <>
          <Circle cx={12} cy={12} r={8.5} {...p} />
          <Path d="M12 11v5.5M12 7.8v.2" {...p} />
        </>
      );
      break;
    case 'sparkle':
      body = <Path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" {...p} fill={filled} />;
      break;
    case 'flag':
      body = <Path d="M5 21V4M5 4h11l-2 4 2 4H5" {...p} fill={filled} />;
      break;
    case 'search':
      body = (
        <>
          <Circle cx={11} cy={11} r={6.5} {...p} />
          <Path d="M20 20l-4.4-4.4" {...p} />
        </>
      );
      break;
    case 'menu':
      body = (
        <>
          <Rect x={5} y={4.5} width={14} height={16.5} rx={3} {...p} />
          <Path d="M9 3h6v3H9zM8.5 11h7M8.5 14.5h7M8.5 18h4" {...p} />
        </>
      );
      break;
    case 'external':
      body = (
        <Path d="M14 4h6v6M20 4l-8.5 8.5M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" {...p} />
      );
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
