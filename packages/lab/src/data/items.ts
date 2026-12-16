/**
 * Where each item stands in the room and which 3D model it uses.
 * All visible text (names, label rows, quiz) lives in src/content.
 */
import { C } from '../content';

export type ModelKind =
  | 'hybrid' | 'hybrid2' | 'offgrid' | 'ongrid' | 'lfp' | 'tubular' | 'pv' | 'mc4'
  | 'dcCable' | 'acCable' | 'tools' | 'galvanized' | 'meccano' | 'clamps' | 'spd'
  | 'dcBreaker' | 'fuseHolder' | 'acBreaker' | 'ats' | 'changeover'
  | 'multimeter' | 'clampMeter' | 'powerAnalyzer' | 'megger' | 'bms' | 'vfd';

export type ZoneId = 'power' | 'pv' | 'mount';
export type ItemId = keyof typeof C.items;
export type SectionId = keyof typeof C.sections;

export interface Item {
  id: ItemId;
  name: string;
  section: SectionId;
  zone: ZoneId;
  kind: ModelKind;
  /** Position of the pedestal on the floor (x, z). */
  pos: [number, number];
  rows: [string, string, string][];
  /** Shown on the label header. */
  note?: string;
}

export const ZONES: Record<ZoneId, { name: string; pos: [number, number]; view: [number, number]; facing: number }> = {
  power: { name: C.zones.power, pos: [-5, 0], view: [-2.2, 0], facing: Math.PI / 2 },
  pv: { name: C.zones.pv, pos: [0, -1], view: [0, 2.2], facing: 0 },
  mount: { name: C.zones.mount, pos: [5, 0], view: [2.2, 0], facing: -Math.PI / 2 },
};

export interface Section {
  id: SectionId;
  name: string;
  zone: ZoneId;
  /** Position of the pedestal on the floor (x, z). */
  pos: [number, number];
  /** Items shown on this stand, flipped with ◀ ▶ on the card. */
  items: ItemId[];
}

const SECTION_LAYOUT: Omit<Section, 'name'>[] = [
  { id: 'inverters', zone: 'power', pos: [-5.6, 1.7], items: ['hybrid', 'hybrid2', 'offgrid', 'ongrid', 'vfd'] },
  { id: 'batteries', zone: 'power', pos: [-5.6, -1.7], items: ['lfp', 'bms', 'tubular'] },
  { id: 'panels', zone: 'pv', pos: [-2.1, -1.4], items: ['pv'] },
  { id: 'dcProtection', zone: 'pv', pos: [0, -0.6], items: ['spd', 'dcBreaker', 'fuseHolder', 'mc4'] },
  { id: 'cables', zone: 'pv', pos: [2.1, -1.4], items: ['dcCable', 'acCable'] },
  { id: 'structure', zone: 'mount', pos: [5.6, 2.4], items: ['galvanized', 'meccano', 'clamps'] },
  { id: 'acProtection', zone: 'mount', pos: [5.6, 0], items: ['acBreaker', 'ats', 'changeover'] },
  { id: 'tools', zone: 'mount', pos: [5.6, -2.4], items: ['multimeter', 'clampMeter', 'powerAnalyzer', 'megger', 'tools'] },
];

export const SECTIONS: Section[] = SECTION_LAYOUT.map((s) => ({ ...s, name: C.sections[s.id] }));

export const ITEMS: Item[] = SECTIONS.flatMap((sec) =>
  sec.items.map((id) => ({ id, section: sec.id, zone: sec.zone, kind: id as ModelKind, pos: sec.pos, ...C.items[id] })),
);

export const sectionOf = (id: string) => SECTIONS.find((s) => s.items.includes(id as ItemId));

export const QUIZ = C.quiz;

/** Items the trainee must open before the quiz and the inverter station. */
export const MIN_ITEMS = 3;
