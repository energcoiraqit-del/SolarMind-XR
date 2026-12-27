import { C } from '../content';

/** Arrows follow the reading direction: in Arabic (RTL) ▶ is "previous" and → is "back"; in English the reverse. */
export const RTL = C.dir === 'rtl';
export const ARROW = RTL ? { prev: '▶', next: '◀', back: '→', then: '←' } : { prev: '◀', next: '▶', back: '←', then: '→' };
