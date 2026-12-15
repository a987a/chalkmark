// The shared building blocks. Every screen and every entry-type form uses these, nothing custom.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { C, R } from './theme';

export const Card = ({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) =>
  onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  ) : (
    <View style={[s.card, style]}>{children}</View>
  );

export const Label = ({ children }: { children: ReactNode }) => <Text style={s.label}>{children}</Text>;

/** Tag chips. Multi-select by default; `single` keeps at most one selected. */
export function Chips({ options, value, onChange, single }: { options: string[]; value: string[]; onChange: (v: string[]) => void; single?: boolean }) {
  return (
    <View style={s.chips}>
      {options.map(o => {
        const on = value.includes(o);
        return (
          <Pressable key={o} onPress={() => onChange(on ? value.filter(x => x !== o) : single ? [o] : [...value, o])} style={[s.chip, on && s.chipOn]}
            accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
            <Text style={[s.chipText, on && { color: C.accentText }]}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, style }: {
  options: { value: T; label: string; color?: string }[]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.seg, style]}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[s.segItem, on && s.segOn]}
            accessibilityRole="radio" accessibilityState={{ selected: on }}>
            <Text style={[s.segText, on && { color: o.color ?? C.text, fontWeight: '600' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** −/+ buttons around a number you can also type into. */
export function Stepper({ value, onChange, step = 1, min = 0, max = 999, suffix = '' }: {
  value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; suffix?: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  const commit = () => {
    const v = parseFloat(text.replace(',', '.'));
    if (Number.isFinite(v)) onChange(clamp(v));
    else setText(String(value));
  };
  return (
    <View style={s.stepper}>
      <RoundButton icon="remove" onPress={() => onChange(clamp(value - step))} label="Decrease" />
      <View style={s.stepValue}>
        <TextInput value={text} onChangeText={setText} onEndEditing={commit} onBlur={commit} keyboardType="decimal-pad"
          selectTextOnFocus style={s.stepInput} returnKeyType="done" />
        {suffix ? <Text style={s.stepSuffix}>{suffix}</Text> : null}
      </View>
      <RoundButton icon="add" onPress={() => onChange(clamp(value + step))} label="Increase" />
    </View>
  );
}

export const RoundButton = ({ icon, onPress, label }: { icon: keyof typeof Ionicons.glyphMap; onPress: () => void; label: string }) => (
  <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={({ pressed }) => [s.round, pressed && { backgroundColor: C.pressed }]}>
    <Ionicons name={icon} size={20} color={C.accent} />
  </Pressable>
);

export function Button({ title, onPress, kind = 'primary', icon, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle>;
}) {
  const color = kind === 'primary' ? '#fff' : kind === 'danger' ? C.danger : C.accent;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [s.btn, kind !== 'primary' && { backgroundColor: C.raised }, pressed && { opacity: 0.7 }, style]}>
      {icon && <Ionicons name={icon} size={18} color={color} />}
      <Text style={[s.btnText, { color }]}>{title}</Text>
    </Pressable>
  );
}

/** A label on the left, a control or value on the right, inside a card with no padding. */
export const Field = ({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) => (
  <View style={[s.field, last && { borderBottomWidth: 0 }]}>
    <Text style={s.fieldLabel}>{label}</Text>
    {typeof children === 'string' || typeof children === 'number' ? <Text style={s.fieldValue}>{children}</Text> : children}
  </View>
);

export const Input = (p: React.ComponentProps<typeof TextInput>) => (
  <TextInput placeholderTextColor={C.faint} {...p} style={[s.input, p.multiline && { minHeight: 80, textAlignVertical: 'top' }, p.style]} />
);

export function Badge({ status }: { status: 'sent' | 'project' }) {
  const sent = status === 'sent';
  return (
    <View style={[s.badge, { backgroundColor: sent ? 'rgba(10,172,35,0.18)' : 'rgba(251,179,21,0.16)' }]}>
      <Ionicons name={sent ? 'checkmark' : 'ellipse-outline'} size={12} color={sent ? C.sentText : C.project} />
      <Text style={[s.badgeText, { color: sent ? C.sentText : C.project }]}>{sent ? 'Sent' : 'Project'}</Text>
    </View>
  );
}

/** Top bar for modal forms: Cancel · Title · Save */
export const NavBar = ({ title, left, onLeft, right, onRight }: { title: string; left?: string; onLeft?: () => void; right?: string; onRight?: () => void }) => (
  <View style={s.nav}>
    <Pressable onPress={onLeft} hitSlop={10} style={{ minWidth: 70 }}><Text style={s.navLink}>{left}</Text></Pressable>
    <Text style={s.navTitle} numberOfLines={1}>{title}</Text>
    <Pressable onPress={onRight} hitSlop={10} style={{ minWidth: 70, alignItems: 'flex-end' }}>
      <Text style={[s.navLink, { fontWeight: '600' }]}>{right}</Text>
    </Pressable>
  </View>
);

export const Title = ({ children }: { children: ReactNode }) => <Text style={s.title}>{children}</Text>;

export const Empty = ({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) => (
  <View style={s.empty}>
    <Ionicons name={icon} size={36} color={C.faint} />
    <Text style={s.emptyText}>{text}</Text>
  </View>
);

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.card, padding: 14, marginBottom: 10 },
  label: { fontSize: 13, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 18, marginBottom: 8, marginHorizontal: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.raised, borderWidth: 1.5, borderColor: 'transparent' },
  chipOn: { backgroundColor: C.accentSoft, borderColor: C.accent },
  chipText: { color: C.text, fontSize: 15 },
  seg: { flexDirection: 'row', backgroundColor: C.raised, borderRadius: 10, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 8 },
  segOn: { backgroundColor: C.pressed },
  segText: { color: C.muted, fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepValue: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  stepInput: { color: C.text, fontSize: 20, fontWeight: '600', textAlign: 'center', width: 58, padding: 0, fontVariant: ['tabular-nums'] },
  stepSuffix: { color: C.muted, fontSize: 14, marginLeft: 3 },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 14, backgroundColor: C.accent },
  btnText: { fontSize: 17, fontWeight: '600' },
  field: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: C.line, minHeight: 52 },
  fieldLabel: { color: C.text, fontSize: 16 },
  fieldValue: { color: C.muted, fontSize: 16, flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  input: { backgroundColor: C.raised, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16, color: C.text },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.pill },
  badgeText: { fontSize: 12, fontWeight: '600' },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52 },
  navLink: { color: C.accent, fontSize: 17 },
  navTitle: { color: C.text, fontSize: 17, fontWeight: '600', flex: 1, textAlign: 'center' },
  title: { color: C.text, fontSize: 34, fontWeight: '700', letterSpacing: -0.5, marginTop: 4, marginBottom: 12 },
  empty: { alignItems: 'center', paddingVertical: 36, gap: 10 },
  emptyText: { color: C.muted, fontSize: 15, textAlign: 'center', maxWidth: 260, lineHeight: 21 },
});
