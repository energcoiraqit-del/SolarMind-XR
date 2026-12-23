/**
 * All text the trainee sees lives under src/content/<language>/ (ar = Arabic فصحى, en = English).
 * The two folders mirror each other key for key; test/parity.test.ts fails when they drift.
 *
 * The language is chosen once at startup: `?lang=en|ar` in the URL, then the saved choice
 * (localStorage 'solarmind.lang'), then Arabic. Switching language saves the choice and reloads.
 */
import * as arItems from './ar/items';
import { live as arLive } from './ar/live';
import { scenarioWords as arWords, scenarios as arScenarios } from './ar/scenarios';
import { tutor as arTutor } from './ar/tutor';
import { asks as arAsks } from './ar/asks';
import { ui as arUi } from './ar/ui';
import * as arGallery from './ar/gallery';
import { scene as arScene } from './ar/scene';
import * as enItems from './en/items';
import { live as enLive } from './en/live';
import { scenarioWords as enWords, scenarios as enScenarios } from './en/scenarios';
import { tutor as enTutor } from './en/tutor';
import { asks as enAsks } from './en/asks';
import { ui as enUi } from './en/ui';
import * as enGallery from './en/gallery';
import { scene as enScene } from './en/scene';

export type Lang = 'ar' | 'en';
export const LANGS: readonly { code: Lang; label: string }[] = [
  { code: 'ar', label: 'عربي' },
  { code: 'en', label: 'English' },
];
export const LANG_KEY = 'solarmind.lang';
const isLang = (x: unknown): x is Lang => x === 'ar' || x === 'en';

/** URL first, then the saved choice, then Arabic. Exported for tests. */
export function pickLang(search: string | undefined, saved: string | null | undefined): Lang {
  let q: string | null = null;
  try { q = new URLSearchParams(search ?? '').get('lang'); } catch { q = null; }
  if (isLang(q)) return q;
  if (isLang(saved)) return saved;
  return 'ar';
}

function detect(): Lang {
  let saved: string | null = null;
  // window.localStorage (not globalThis): Node has its own localStorage getter that warns when it is not set up.
  try { saved = typeof window !== 'undefined' ? window.localStorage?.getItem(LANG_KEY) ?? null : null; } catch { saved = null; }
  return pickLang(globalThis.location?.search, saved);
}

/** Save a language and reload the page in it (any ?lang= in the address is replaced). */
export function switchLang(l: Lang) {
  try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode: the URL still carries it */ }
  const u = new URL(location.href);
  u.searchParams.set('lang', l);
  location.replace(u.toString());
}

function build<I extends typeof arItems>(
  lang: Lang, items: I, ui: typeof arUi, live: typeof arLive, scenarios: typeof arScenarios, scenarioWords: typeof arWords, tutor: typeof arTutor, scene: typeof arScene, asks: Record<string, string>,
) {
  return {
    lang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    ui,
    items: items.items as typeof arItems.items,
    zones: items.zones as typeof arItems.zones,
    sections: items.sections as typeof arItems.sections,
    quiz: items.quiz,
    checks: items.checks,
    form: items.form,
    scenarios,
    scenarioWords,
    live,
    tutor,
    /** Example learner questions per tutor passage: search only, never shown (23/12/2026). */
    asks,
    /** Text drawn into the 3D room: station labels, safety plate, wall signs, whiteboard. */
    scene,
  };
}

const AR = build('ar', arItems, arUi, arLive, arScenarios, arWords, arTutor, arScene, arAsks);
const EN = build('en', enItems, enUi, enLive, enScenarios, enWords, enTutor, enScene, enAsks);

export const LANG: Lang = detect();
export const C = LANG === 'en' ? EN : AR;
/** The other language's content (used only by the tutor guard, so safety words in either language are caught). */
export const OTHER = LANG === 'en' ? AR : EN;
/** Both languages, for tests. */
export const CONTENT = { ar: AR, en: EN } as const;

/**
 * Our own drawings re-rendered with English labels (public/items/en/<same name>).
 * In English the gallery shows these instead of the Arabic-labelled drawings.
 */
export const EN_DRAWINGS: readonly string[] = [
  'tubular-plates.jpg', 'tubular-bank.jpg', 'lfp-types.jpg', 'lfp-16s.jpg', 'bms-block.jpg', 'bms-flow.jpg',
  'acCable-1phase.jpg', 'acCable-3phase.jpg', 'acCable-sizes.jpg', 'acCable-uses.jpg', 'acCable-cu-al.jpg', 'acCable-pvc-xlpe.jpg',
  'dcCable-cross-section.jpg', 'dcCable-tinned.jpg', 'dcCable-layers.jpg', 'dcCable-string-vs-battery.jpg',
  'offgrid-terminals.jpg', 'offgrid-system.jpg', 'ongrid-terminals.jpg', 'hybrid2-terminals.jpg', 'vfd-front.jpg', 'vfd-system.jpg',
];
const EN_SET = new Set(EN_DRAWINGS);
/** File under public/items/ for the current language: items/en/<file> when an English version exists. */
export const localFile = (file: string, lang: Lang = LANG) => (lang === 'en' && EN_SET.has(file) ? `en/${file}` : file);

const G = LANG === 'en' ? enGallery : arGallery;
type Entry = arGallery.GalleryEntry;
const loc = (e: Entry): Entry => ({ ...e, file: localFile(e.file) });

/** Gallery helpers for the current language (captions in that language, English drawings in English). */
export const galleryOf = (id: string): Entry[] => G.galleryOf(id).map(loc);
export const cardPhotoCandidates = (id: string): string[] => G.cardPhotoCandidates(id).map((f) => localFile(f));
export function photoList(id: string, fallbackFile: string | null, name: string): Entry[] {
  return G.photoList(id, fallbackFile, name).map((e) => (e.file === fallbackFile ? e : loc(e)));
}

/** Fill {placeholders}: fill('سؤال {n}', { n: 2 }) → 'سؤال 2'. */
export function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
