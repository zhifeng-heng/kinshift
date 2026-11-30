import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'sun'
  | 'calendar'
  | 'user'
  | 'moon'
  | 'chevronLeft'
  | 'chevronRight'
  | 'plus'
  | 'check'
  | 'repeat'
  | 'upload'
  | 'download'
  | 'eraser'
  | 'shield'
  | 'trash'
  | 'pencil'
  | 'close'
  | 'clock'
  | 'paint';

interface Props {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

/** Rounded 1.75 px stroke icons from the design system. Decorative: hidden from screen readers. */
export function Icon({ name, size = 24, color, strokeWidth = 1.75 }: Props) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no-hide-descendants">
      {name === 'sun' && (
        <>
          <Circle cx={12} cy={12} r={4} {...p} />
          <Path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" {...p} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x={3} y={4} width={18} height={18} rx={3} {...p} />
          <Path d="M16 2v4M8 2v4M3 10h18" {...p} />
        </>
      )}
      {name === 'user' && (
        <>
          <Circle cx={12} cy={8} r={4} {...p} />
          <Path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" {...p} />
        </>
      )}
      {name === 'moon' && <Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" {...p} />}
      {name === 'chevronLeft' && <Path d="m15 18-6-6 6-6" {...p} />}
      {name === 'chevronRight' && <Path d="m9 18 6-6-6-6" {...p} />}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} />}
      {name === 'check' && <Path d="M20 6 9 17l-5-5" {...p} />}
      {name === 'close' && <Path d="M18 6 6 18M6 6l12 12" {...p} />}
      {name === 'repeat' && (
        <>
          <Path d="m17 2 4 4-4 4" {...p} />
          <Path d="M3 11v-1a4 4 0 0 1 4-4h14" {...p} />
          <Path d="m7 22-4-4 4-4" {...p} />
          <Path d="M21 13v1a4 4 0 0 1-4 4H3" {...p} />
        </>
      )}
      {name === 'upload' && <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" {...p} />}
      {name === 'download' && <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" {...p} />}
      {name === 'eraser' && (
        <>
          <Path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l9.6-9.6a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 21" {...p} />
          <Path d="M22 21H7M5 11l9 9" {...p} />
        </>
      )}
      {name === 'shield' && <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" {...p} />}
      {name === 'trash' && <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" {...p} />}
      {name === 'pencil' && <Path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" {...p} />}
      {name === 'clock' && (
        <>
          <Circle cx={12} cy={12} r={10} {...p} />
          <Path d="M12 6v6l4 2" {...p} />
        </>
      )}
      {name === 'paint' && (
        <>
          <Path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08" {...p} />
          <Path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4.04-1.8 4.04-4.04a3.01 3.01 0 0 0-3-3.02z" {...p} />
        </>
      )}
    </Svg>
  );
}
