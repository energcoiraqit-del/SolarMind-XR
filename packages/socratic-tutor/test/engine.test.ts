import { describe, expect, it } from 'vitest';
import {
  answer,
  currentNode,
  evaluateCondition,
  evaluateTask,
  hintVisible,
  masteryScore,
  progress,
  renderText,
  requestHint,
  startTutor,
  validateTree,
  type TutorTree,
} from '../src';

const text = (en: string) => ({ en, ar: `ع ${en}` });

const TREE: TutorTree = {
  schemaVersion: 1,
  scenarioId: 'demo',
  title: text('Demo'),
  startNodeId: 'q1',
  nodes: [
    {
      id: 'q1',
      type: 'question',
      prompt: text('Current is {{generator.currentA}} A'),
      options: [
        { id: 'right', correct: true, text: text('Right'), feedback: text('Good') },
        { id: 'wrong', correct: false, text: text('Wrong'), feedback: text('Think again') },
      ],
      hint: text('Compare with the limit'),
      next: 't1',
    },
    {
      id: 't1',
      type: 'task',
      prompt: text('Keep it under the limit'),
      condition: { all: [{ path: 'generator.currentA', op: 'lte', valuePath: 'generator.breakerLimitA' }] },
      holdS: 10,
      hint: text('Lower the charge current'),
      next: 's1',
    },
    { id: 's1', type: 'summary', prompt: text('Done') },
  ],
};

const telemetry = (currentA: number) => ({
  generator: { currentA, breakerLimitA: 15 },
  battery: { weakestCellIndex: 6, socPct: 85.72 },
  faults: [{ code: 'GEN_OVERLOAD' }],
});

describe('tutor engine', () => {
  it('starts at the start node', () => {
    const state = startTutor(TREE);
    expect(state.nodeId).toBe('q1');
    expect(state.finished).toBe(false);
  });

  it('keeps the trainee on a question after a wrong answer, with guiding feedback', () => {
    const state = answer(TREE, startTutor(TREE), 'wrong');
    expect(state.nodeId).toBe('q1');
    expect(state.lastFeedback).toMatchObject({ correct: false, text: text('Think again') });
    expect(state.wrongAttempts.q1).toBe(1);
  });

  it('awards full points for a first-try correct answer and half after one wrong try', () => {
    const first = answer(TREE, startTutor(TREE), 'right');
    expect(first.points.q1).toBe(1);
    expect(first.nodeId).toBe('t1');

    const second = answer(TREE, answer(TREE, startTutor(TREE), 'wrong'), 'right');
    expect(second.points.q1).toBe(0.5);
  });

  it('reduces points when a hint was used, and shows the hint only after asking', () => {
    let state = startTutor(TREE);
    expect(hintVisible(TREE, state)).toBeNull();
    state = requestHint(TREE, state);
    expect(hintVisible(TREE, state)).toEqual(text('Compare with the limit'));
    state = answer(TREE, state, 'right');
    expect(state.points.q1).toBeCloseTo(0.7, 6);
  });

  it('completes a task only after its condition holds for holdS simulated seconds', () => {
    let state = answer(TREE, startTutor(TREE), 'right');
    state = evaluateTask(TREE, state, telemetry(20), 5);
    expect(state.conditionHeldS).toBe(0);
    state = evaluateTask(TREE, state, telemetry(12), 5);
    expect(state.conditionHeldS).toBe(5);
    state = evaluateTask(TREE, state, telemetry(18), 5); // condition broken: timer resets
    expect(state.conditionHeldS).toBe(0);
    state = evaluateTask(TREE, state, telemetry(12), 5);
    state = evaluateTask(TREE, state, telemetry(12), 5);
    expect(currentNode(TREE, state).id).toBe('s1');
    expect(state.finished).toBe(true);
    expect(masteryScore(TREE, state)).toBe(100);
    expect(progress(TREE, state)).toBe(1);
  });

  it('computes mastery out of everything the tree can award', () => {
    const state = answer(TREE, answer(TREE, startTutor(TREE), 'wrong'), 'right');
    // 0.5 earned out of 2 scored nodes (question + task)
    expect(masteryScore(TREE, state)).toBe(25);
  });

  it('renders telemetry placeholders and filters in both languages', () => {
    const t = telemetry(20.49);
    expect(renderText(text('I = {{generator.currentA}} A'), 'en', t)).toBe('I = 20.49 A');
    expect(renderText(text('Cell #{{battery.weakestCellIndex|plus1}}'), 'ar', t)).toBe('ع Cell #7');
    expect(renderText(text('SOC {{battery.socPct|round}}%'), 'en', t)).toBe('SOC 86%');
    expect(renderText(text('{{missing.path}}'), 'en', t)).toBe('—');
  });

  it('evaluates conditions, including fault lists and path-to-path comparisons', () => {
    const t = telemetry(12);
    expect(evaluateCondition({ path: 'faultCodes', op: 'includes', value: 'GEN_OVERLOAD' }, t)).toBe(true);
    expect(evaluateCondition({ path: 'faultCodes', op: 'excludes', value: 'GEN_OVERLOAD' }, t)).toBe(false);
    expect(evaluateCondition({ path: 'generator.currentA', op: 'lt', valuePath: 'generator.breakerLimitA' }, t)).toBe(true);
    expect(evaluateCondition({ path: 'generator.currentA', op: 'gt', value: 'not-a-number' }, t)).toBe(false);
  });

  it('validates tree structure', () => {
    expect(validateTree(TREE)).toEqual([]);
    const broken: TutorTree = {
      ...TREE,
      startNodeId: 'nope',
      nodes: [{ ...TREE.nodes[0]!, next: 'missing' } as TutorTree['nodes'][number]],
    };
    const errors = validateTree(broken);
    expect(errors.some((e) => e.includes('startNodeId'))).toBe(true);
    expect(errors.some((e) => e.includes('missing'))).toBe(true);
    expect(errors.some((e) => e.includes('summary'))).toBe(true);
  });
});
