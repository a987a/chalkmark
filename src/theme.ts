// One place for every colour and size, so all screens look the same.
export const C = {
  bg: '#0b0b0b',
  surface: '#191919',
  raised: '#232323',
  pressed: '#3a3a3a',
  line: '#303030',
  axis: '#474747',
  text: '#efefef',
  muted: '#9c9c9c',
  faint: '#6b6b6b',
  accent: '#e76624',
  accentSoft: 'rgba(231,102,36,0.16)',
  accentText: '#ffb08a',
  sent: '#0aac23',
  sentText: '#53c556',
  project: '#fbb315',
  danger: '#eb6263',
};

export const R = { card: 16, control: 12, pill: 999 };

/** Translucent background for an entry-type colour (hex → rgba). */
export const soft = (hex: string, a = 0.18) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
