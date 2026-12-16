import { LANG, type Lang } from '../content';

/**
 * Interactive explainer pages (public/explainers/<id>.html, offline, built with the MIT Anatomy kit)
 * and which lab items open them from their card. The English copies live in public/explainers/en/
 * (built from the Arabic ones by scripts/explainers-en.mjs).
 */
export type ExplainerId = 'hybrid-flow' | 'ats-transfer';

export const EXPLAINERS: ExplainerId[] = ['hybrid-flow', 'ats-transfer'];

export const EXPLAINER_FOR_ITEM: Record<string, ExplainerId> = {
  hybrid: 'hybrid-flow',
  hybrid2: 'hybrid-flow',
  ats: 'ats-transfer',
  changeover: 'ats-transfer',
};

/** Path under public/ of an explainer in a language. */
export const explainerFile = (id: ExplainerId, lang: Lang = LANG) => `explainers/${lang === 'en' ? 'en/' : ''}${id}.html`;
export const explainerUrl = (id: ExplainerId) => `${import.meta.env.BASE_URL}${explainerFile(id)}`;
