import generatorOverload from '../../../curricula/tutor/generator-overload.json';
import summerBmsCutoff from '../../../curricula/tutor/summer-bms-cutoff.json';
import iecSafetyAudit from '../../../curricula/tutor/iec-safety-audit.json';
import type { TutorTree } from './types';
import { validateTree } from './engine';

function load(json: unknown): TutorTree {
  const tree = json as TutorTree;
  const errors = validateTree(tree);
  if (errors.length > 0) throw new Error(`Invalid tutor tree ${tree.scenarioId}:\n- ${errors.join('\n- ')}`);
  return tree;
}

/** Tutor dialogue trees from curricula/tutor (CC BY 4.0), keyed by scenario id. */
export const TUTOR_TREES: Record<string, TutorTree> = Object.fromEntries(
  [generatorOverload, summerBmsCutoff, iecSafetyAudit].map((json) => {
    const tree = load(json);
    return [tree.scenarioId, tree];
  }),
);

export function getTutorTree(scenarioId: string): TutorTree {
  const tree = TUTOR_TREES[scenarioId];
  if (!tree) throw new Error(`No tutor tree for scenario "${scenarioId}"`);
  return tree;
}
