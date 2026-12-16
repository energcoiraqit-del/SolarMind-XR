import type {
  Condition,
  ConditionGroup,
  Lang,
  LocalizedText,
  QuestionNode,
  TaskNode,
  TutorNode,
  TutorState,
  TutorTree,
} from './types';

/** Any JSON-like telemetry object (normally a SimulationTelemetryState). */
export type Telemetry = object;

const HINT_PENALTY = 0.3;

export function getNode(tree: TutorTree, id: string): TutorNode {
  const node = tree.nodes.find((n) => n.id === id);
  if (!node) throw new Error(`Tutor tree ${tree.scenarioId}: unknown node "${id}"`);
  return node;
}

export function currentNode(tree: TutorTree, state: TutorState): TutorNode {
  return getNode(tree, state.nodeId);
}

export function startTutor(tree: TutorTree): TutorState {
  return {
    scenarioId: tree.scenarioId,
    nodeId: tree.startNodeId,
    finished: getNode(tree, tree.startNodeId).type === 'summary',
    wrongAttempts: {},
    hintsUsed: [],
    points: {},
    conditionHeldS: 0,
    lastFeedback: null,
    transcript: [],
  };
}

function goTo(tree: TutorTree, state: TutorState, nextId: string): TutorState {
  const next = getNode(tree, nextId);
  return { ...state, nodeId: nextId, conditionHeldS: 0, finished: next.type === 'summary' };
}

function hintFactor(state: TutorState, nodeId: string): number {
  return state.hintsUsed.includes(nodeId) ? 1 - HINT_PENALTY : 1;
}

/**
 * Records the trainee's choice on the current question. A correct answer
 * earns points (1 on the first try, 0.5 after one wrong try, 0 after more,
 * reduced if a hint was used) and moves to the next node. A wrong answer keeps
 * the trainee on the same question with guiding feedback.
 */
export function answer(tree: TutorTree, state: TutorState, optionId: string): TutorState {
  const node = currentNode(tree, state);
  if (node.type !== 'question') return state;
  const option = node.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Question ${node.id}: unknown option "${optionId}"`);

  const feedback = { nodeId: node.id, optionId, correct: option.correct, text: option.feedback };
  const transcript = [...state.transcript, { nodeId: node.id, kind: 'answer' as const, optionId, correct: option.correct }];

  if (!option.correct) {
    return {
      ...state,
      wrongAttempts: { ...state.wrongAttempts, [node.id]: (state.wrongAttempts[node.id] ?? 0) + 1 },
      lastFeedback: feedback,
      transcript,
    };
  }

  const wrong = state.wrongAttempts[node.id] ?? 0;
  const base = wrong === 0 ? 1 : wrong === 1 ? 0.5 : 0;
  const earned = Math.max(0, base * hintFactor(state, node.id));
  return goTo(
    tree,
    { ...state, points: { ...state.points, [node.id]: earned }, lastFeedback: feedback, transcript },
    node.next,
  );
}

export function requestHint(tree: TutorTree, state: TutorState): TutorState {
  const node = currentNode(tree, state);
  if (node.type === 'summary' || !node.hint || state.hintsUsed.includes(node.id)) return state;
  return {
    ...state,
    hintsUsed: [...state.hintsUsed, node.id],
    transcript: [...state.transcript, { nodeId: node.id, kind: 'hint' }],
  };
}

export function hintVisible(tree: TutorTree, state: TutorState): LocalizedText | null {
  const node = currentNode(tree, state);
  if (node.type === 'summary' || !node.hint) return null;
  return state.hintsUsed.includes(node.id) ? node.hint : null;
}

// ---------------------------------------------------------------------------
// Telemetry-driven tasks
// ---------------------------------------------------------------------------

/** Adds virtual fields used by conditions and templates. */
function withVirtualFields(telemetry: Telemetry): Record<string, unknown> {
  const t = telemetry as Record<string, unknown>;
  const faults = Array.isArray(t.faults) ? (t.faults as { code: string }[]) : [];
  return { ...t, faultCodes: faults.map((f) => f.code) };
}

export function getPath(obj: unknown, path: string): unknown {
  let current: unknown = obj;
  for (const key of path.split('.')) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

export function evaluateCondition(condition: Condition, telemetry: Telemetry): boolean {
  const ctx = withVirtualFields(telemetry);
  const actual = getPath(ctx, condition.path);
  const expected = condition.valuePath !== undefined ? getPath(ctx, condition.valuePath) : condition.value;
  switch (condition.op) {
    case 'eq':
      return actual === expected;
    case 'neq':
      return actual !== expected;
    case 'gt':
      return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
    case 'gte':
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    case 'lt':
      return typeof actual === 'number' && typeof expected === 'number' && actual < expected;
    case 'lte':
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    case 'includes':
      return Array.isArray(actual) && actual.includes(expected);
    case 'excludes':
      return Array.isArray(actual) && !actual.includes(expected);
  }
}

export function evaluateGroup(group: ConditionGroup, telemetry: Telemetry): boolean {
  const allOk = (group.all ?? []).every((c) => evaluateCondition(c, telemetry));
  const anyOk = !group.any || group.any.length === 0 || group.any.some((c) => evaluateCondition(c, telemetry));
  return allOk && anyOk;
}

/**
 * Advances a task node from live telemetry. `dtS` is the simulated time since
 * the previous evaluation. When the condition has held for `holdS`, the task
 * is complete and the tutor moves on.
 */
export function evaluateTask(tree: TutorTree, state: TutorState, telemetry: Telemetry, dtS: number): TutorState {
  const node = currentNode(tree, state);
  if (node.type !== 'task') return state;
  const ok = evaluateGroup(node.condition, telemetry);
  const held = ok ? state.conditionHeldS + dtS : 0;
  if (!ok || held < (node.holdS ?? 0)) {
    return held === state.conditionHeldS ? state : { ...state, conditionHeldS: held };
  }
  const scored = node.scored !== false;
  const points = scored ? { ...state.points, [node.id]: hintFactor(state, node.id) } : state.points;
  return goTo(
    tree,
    {
      ...state,
      points,
      lastFeedback: null,
      transcript: [...state.transcript, { nodeId: node.id, kind: 'task-complete' }],
    },
    node.next,
  );
}

/** Progress (0..1) of the current task's hold timer, for a progress bar. */
export function taskProgress(tree: TutorTree, state: TutorState): number {
  const node = currentNode(tree, state);
  if (node.type !== 'task') return 0;
  const hold = node.holdS ?? 0;
  return hold === 0 ? 0 : Math.min(1, state.conditionHeldS / hold);
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

function isScored(node: TutorNode): node is QuestionNode | TaskNode {
  return node.type === 'question' || (node.type === 'task' && node.scored !== false);
}

/** Comprehension mastery score (0..100) for this session, out of everything the tree can award. */
export function masteryScore(tree: TutorTree, state: TutorState): number {
  const scoredNodes = tree.nodes.filter(isScored);
  if (scoredNodes.length === 0) return 0;
  const earned = scoredNodes.reduce((sum, n) => sum + (state.points[n.id] ?? 0), 0);
  return Math.round((earned / scoredNodes.length) * 100);
}

/** Fraction of the tree's scored steps the trainee has completed (0..1). */
export function progress(tree: TutorTree, state: TutorState): number {
  const scoredNodes = tree.nodes.filter(isScored);
  if (state.finished) return 1;
  if (scoredNodes.length === 0) return 0;
  return scoredNodes.filter((n) => n.id in state.points).length / scoredNodes.length;
}

// ---------------------------------------------------------------------------
// Text rendering
// ---------------------------------------------------------------------------

const FILTERS: Record<string, (value: unknown) => unknown> = {
  plus1: (v) => (typeof v === 'number' ? v + 1 : v),
  round: (v) => (typeof v === 'number' ? Math.round(v) : v),
};

/**
 * Picks the language and fills {{path}} placeholders from telemetry.
 * Supports filters, e.g. {{battery.weakestCellIndex|plus1}}. Unknown paths render as "—".
 */
export function renderText(text: LocalizedText, lang: Lang, telemetry?: Telemetry): string {
  const template = text[lang];
  if (!telemetry) return template;
  const ctx = withVirtualFields(telemetry);
  return template.replace(/\{\{\s*([\w.]+)(?:\|(\w+))?\s*\}\}/g, (_match, path: string, filter?: string) => {
    let value = getPath(ctx, path);
    if (filter && FILTERS[filter]) value = FILTERS[filter](value);
    if (value === undefined || value === null) return '—';
    return String(value);
  });
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/** Structural checks for hand-written trees. Returns a list of problems (empty if valid). */
export function validateTree(tree: TutorTree): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const node of tree.nodes) {
    if (ids.has(node.id)) errors.push(`duplicate node id "${node.id}"`);
    ids.add(node.id);
  }
  if (!ids.has(tree.startNodeId)) errors.push(`startNodeId "${tree.startNodeId}" does not exist`);
  const check = (text: LocalizedText | undefined, where: string) => {
    if (text && (!text.ar.trim() || !text.en.trim())) errors.push(`${where}: missing Arabic or English text`);
  };
  for (const node of tree.nodes) {
    check(node.prompt, `${node.id}.prompt`);
    if (node.type === 'question') {
      if (!ids.has(node.next)) errors.push(`${node.id}: next "${node.next}" does not exist`);
      if (!node.options.some((o) => o.correct)) errors.push(`${node.id}: no correct option`);
      if (node.options.length < 2) errors.push(`${node.id}: needs at least two options`);
      for (const o of node.options) {
        check(o.text, `${node.id}.${o.id}.text`);
        check(o.feedback, `${node.id}.${o.id}.feedback`);
      }
      check(node.hint, `${node.id}.hint`);
    }
    if (node.type === 'task') {
      if (!ids.has(node.next)) errors.push(`${node.id}: next "${node.next}" does not exist`);
      if (!node.condition.all?.length && !node.condition.any?.length) errors.push(`${node.id}: empty condition`);
      check(node.hint, `${node.id}.hint`);
    }
  }
  if (!tree.nodes.some((n) => n.type === 'summary')) errors.push('tree has no summary node');
  return errors;
}
