// The list of things you can log. To add a new exercise:
//   1. copy pullups.tsx to a new file and change it,
//   2. add it to TYPES below.
// It then shows up in the + menu, the Log, History, details and Progress automatically.
import type { Ionicons } from '@expo/vector-icons';
import type { FC } from 'react';
import type { Entry } from '../logic';
import { climb } from './climb';
import { frontlever } from './frontlever';
import { hangs } from './hangs';
import { pistol, slrdl } from './legs';
import { pullups } from './pullups';
import { repeaters } from './repeaters';

export type EntryType = {
  id: string; // stored on each entry; never change it once you have data
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  description: string; // shown in the + menu
  /** Starting values for a new entry. `last` is the most recent entry of this type, to pre-fill from. */
  defaults: (last?: any) => any;
  Form: FC<{ data: any; set: (patch: any) => void }>;
  summary: (data: any) => { badge: string; title: string; subtitle: string; status?: 'sent' | 'project' };
  details: (data: any) => [string, string][];
  /** Charts for this type; receives only this type's entries inside the chosen time range. */
  Progress?: FC<{ entries: Entry[] }>;
};

export const TYPES: EntryType[] = [climb, pullups, hangs, repeaters, frontlever, slrdl, pistol];
export const typeOf = (id: string) => TYPES.find(t => t.id === id);

/** Fill fields that an older version of the app didn't save, so old entries keep working after updates. */
export const withDefaults = (e: Entry): Entry => {
  const t = typeOf(e.type);
  return t ? { ...e, data: { ...t.defaults(), ...e.data } } : e; // unknown types are kept untouched
};
