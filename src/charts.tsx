// Small SVG charts in the app's style. Tap a point or bar to read its exact value.
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { C } from './theme';
import { Card } from './ui';

type Datum = { label: string; value: number };

/** Card with a title, optional big headline number, and a "tap to read" line. */
export function ChartCard({ title, hint, big, delta, children }: { title: string; hint?: string; big?: string; delta?: string; children: ReactNode }) {
  return (
    <Card>
      <View style={s.head}>
        <Text style={s.title}>{title}</Text>
        {hint ? <Text style={s.hint}>{hint}</Text> : null}
      </View>
      {big ? (
        <Text style={s.big}>
          {big}
          {delta ? <Text style={s.delta}>  {delta}</Text> : null}
        </Text>
      ) : null}
      {children}
    </Card>
  );
}

const useWidth = () => {
  const [w, setW] = useState(0);
  return [w, (e: any) => setW(e.nativeEvent.layout.width)] as const;
};

const Readout = ({ text }: { text: string }) => <Text style={s.readout}>{text || 'Tap the chart for exact values'}</Text>;

export function LineChart({ data, color, format, height = 130 }: { data: Datum[]; color: string; format: (v: number) => string; height?: number }) {
  const [w, onLayout] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const vals = data.map(d => d.value);
  const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
  const L = 44, Rp = 10, T = 10, B = 18;
  const x = (i: number) => (data.length === 1 ? (L + w - Rp) / 2 : L + (i * (w - L - Rp)) / (data.length - 1));
  const y = (v: number) => T + (height - T - B) * (1 - (v - min) / span);
  const ticks = min === max ? [min] : [min, (min + max) / 2, max];
  return (
    <View onLayout={onLayout}>
      <Readout text={sel != null ? `${data[sel].label}: ${format(data[sel].value)}` : ''} />
      {w > 0 && (
        <Svg width={w} height={height}>
          {ticks.map(v => (
            <G key={v}>
              <Line x1={L} x2={w - Rp} y1={y(v)} y2={y(v)} stroke={C.line} strokeWidth={1} />
              <SvgText x={L - 6} y={y(v) + 4} fontSize={10} fill={C.muted} textAnchor="end">{format(v)}</SvgText>
            </G>
          ))}
          {data.length > 1 && (
            <Polyline points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
          )}
          {data.map((d, i) => (
            <G key={i} onPress={() => setSel(i)}>
              <Circle cx={x(i)} cy={y(d.value)} r={sel === i ? 6 : 4} fill={color} stroke={C.surface} strokeWidth={2} />
              <Circle cx={x(i)} cy={y(d.value)} r={16} fill="transparent" />
            </G>
          ))}
          <SvgText x={L} y={height - 3} fontSize={10} fill={C.muted}>{data[0].label}</SvgText>
          {data.length > 1 && <SvgText x={w - Rp} y={height - 3} fontSize={10} fill={C.muted} textAnchor="end">{data[data.length - 1].label}</SvgText>}
        </Svg>
      )}
    </View>
  );
}

/** Horizontal bars. With `value2`, a second segment is stacked after the first (e.g. sent + not sent). */
export function HBars({ rows, colors, format = String, labelWidth = 100 }: {
  rows: (Datum & { value2?: number })[]; colors: [string, string?]; format?: (r: Datum & { value2?: number }) => string; labelWidth?: number;
}) {
  const [w, onLayout] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const h = 18, gap = 8, max = Math.max(...rows.map(r => r.value + (r.value2 ?? 0)), 1);
  const bw = (w - labelWidth - 32) / max;
  return (
    <View onLayout={onLayout}>
      <Readout text={sel != null ? `${rows[sel].label}: ${format(rows[sel])}` : ''} />
      {w > 0 && (
        <Svg width={w} height={rows.length * (h + gap)}>
          {rows.map((r, i) => {
            const yy = i * (h + gap), a = r.value * bw, b = (r.value2 ?? 0) * bw, total = r.value + (r.value2 ?? 0);
            return (
              <G key={r.label} onPress={() => setSel(i)}>
                <Rect x={0} y={yy - gap / 2} width={w} height={h + gap} fill="transparent" />
                <SvgText x={0} y={yy + 13} fontSize={12} fill={C.muted}>{r.label}</SvgText>
                {a > 0 && <Rect x={labelWidth} y={yy} width={a} height={h} rx={4} fill={colors[0]} />}
                {b > 0 && <Rect x={labelWidth + a + (a > 0 ? 2 : 0)} y={yy} width={Math.max(b - (a > 0 ? 2 : 0), 2)} height={h} rx={4} fill={colors[1]} />}
                <SvgText x={labelWidth + a + b + 6} y={yy + 13} fontSize={11} fill={C.text}>{total}</SvgText>
              </G>
            );
          })}
        </Svg>
      )}
    </View>
  );
}

export function VBars({ data, color, format, height = 100 }: { data: Datum[]; color: string; format: (v: number) => string; height?: number }) {
  const [w, onLayout] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const B = 16, max = Math.max(...data.map(d => d.value), 1), bw = w / data.length;
  return (
    <View onLayout={onLayout}>
      <Readout text={sel != null ? `${data[sel].label}: ${format(data[sel].value)}` : ''} />
      {w > 0 && (
        <Svg width={w} height={height}>
          {data.map((d, i) => {
            const bh = (d.value / max) * (height - B - 8);
            return (
              <G key={i} onPress={() => setSel(i)}>
                <Rect x={i * bw} y={0} width={bw} height={height - B} fill="transparent" />
                {bh > 0 && <Rect x={i * bw + Math.min(3, bw * 0.15)} y={height - B - bh} width={Math.max(bw - Math.min(6, bw * 0.3), 1)} height={bh} rx={Math.min(4, bw / 4)}
                  fill={color} opacity={sel == null || sel === i ? 1 : 0.5} />}
              </G>
            );
          })}
          <Line x1={0} x2={w} y1={height - B} y2={height - B} stroke={C.axis} />
          <SvgText x={0} y={height - 2} fontSize={10} fill={C.muted}>{data[0]?.label}</SvgText>
          <SvgText x={w} y={height - 2} fontSize={10} fill={C.muted} textAnchor="end">{data[data.length - 1]?.label}</SvgText>
        </Svg>
      )}
    </View>
  );
}

export const Legend = ({ items }: { items: [string, string][] }) => (
  <View style={s.legend}>
    {items.map(([label, color]) => (
      <View key={label} style={s.legendItem}>
        <View style={[s.swatch, { backgroundColor: color }]} />
        <Text style={s.legendText}>{label}</Text>
      </View>
    ))}
  </View>
);

const s = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { color: C.text, fontSize: 16, fontWeight: '600' },
  hint: { color: C.muted, fontSize: 13 },
  big: { color: C.text, fontSize: 28, fontWeight: '700', marginTop: 2 },
  delta: { color: C.sentText, fontSize: 14, fontWeight: '600' },
  readout: { color: C.muted, fontSize: 12, marginTop: 6, marginBottom: 6 },
  legend: { flexDirection: 'row', gap: 14, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  legendText: { color: C.muted, fontSize: 12 },
});
