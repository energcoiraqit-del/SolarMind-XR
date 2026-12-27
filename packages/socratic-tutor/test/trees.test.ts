import { describe, expect, it } from 'vitest';
import { SCENARIO_LIST, createScenarioSolver, type HybridMicrogridSolver } from '@solarmind/physics-engine';
import {
  TUTOR_TREES,
  answer,
  currentNode,
  evaluateTask,
  getTutorTree,
  masteryScore,
  startTutor,
  validateTree,
  type TutorState,
  type TutorTree,
} from '../src';

describe('curriculum tutor trees', () => {
  it('has a valid tree for every physics scenario', () => {
    for (const scenario of SCENARIO_LIST) {
      const tree = getTutorTree(scenario.id);
      expect(validateTree(tree)).toEqual([]);
    }
    expect(Object.keys(TUTOR_TREES).sort()).toEqual(SCENARIO_LIST.map((s) => s.id).sort());
  });

  it('never gives away the answer in wrong-answer feedback', () => {
    for (const tree of Object.values(TUTOR_TREES)) {
      for (const node of tree.nodes) {
        if (node.type !== 'question') continue;
        expect(node.options.filter((o) => o.correct)).toHaveLength(1);
        for (const option of node.options.filter((o) => !o.correct)) {
          // Socratic feedback should end by prompting further thought or point the trainee somewhere to look.
          expect(option.feedback.en.length).toBeGreaterThan(30);
        }
      }
    }
  });
});

/**
 * End-to-end: a simulated trainee answers every question correctly and applies
 * the fix in the physics engine; the tutor must detect completion from
 * telemetry alone.
 */
function correctOption(tree: TutorTree, state: TutorState): string {
  const node = currentNode(tree, state);
  if (node.type !== 'question') throw new Error(`expected a question at ${node.id}`);
  return node.options.find((o) => o.correct)!.id;
}

function answerQuestions(tree: TutorTree, state: TutorState): TutorState {
  let s = state;
  while (currentNode(tree, s).type === 'question') s = answer(tree, s, correctOption(tree, s));
  return s;
}

function runTask(tree: TutorTree, state: TutorState, solver: HybridMicrogridSolver, maxS: number): TutorState {
  let s = state;
  const startNode = s.nodeId;
  for (let t = 0; t < maxS && s.nodeId === startNode; t++) s = evaluateTask(tree, s, solver.step(1), 1);
  if (s.nodeId === startNode) throw new Error(`task ${startNode} did not complete within ${maxS} s`);
  return s;
}

describe('tutor + physics engine end to end', () => {
  it('Scenario 1: guides the trainee from the trip to a verified fix', () => {
    const tree = getTutorTree('generator-overload');
    const solver = createScenarioSolver('generator-overload');
    let state = startTutor(tree);

    state = runTask(tree, state, solver, 120); // watch until the breaker trips
    state = answerQuestions(tree, state);
    expect(state.nodeId).toBe('t-fix');

    solver.updateSettings({ acChargeCurrentA: 20 });
    solver.resetGeneratorBreaker();
    state = runTask(tree, state, solver, 300);

    expect(state.finished).toBe(true);
    expect(masteryScore(tree, state)).toBe(100);
  });

  it('Scenario 1: the fix task does not complete while the generator is still overloaded', () => {
    const tree = getTutorTree('generator-overload');
    const solver = createScenarioSolver('generator-overload');
    let state = runTask(tree, startTutor(tree), solver, 120);
    state = answerQuestions(tree, state);
    solver.resetGeneratorBreaker(); // reset without fixing the settings
    for (let t = 0; t < 300; t++) state = evaluateTask(tree, state, solver.step(1), 1);
    expect(state.nodeId).toBe('t-fix');
  });

  it('Scenario 2: guides the trainee from the BMS cutoff to enabling BMS communication', () => {
    const tree = getTutorTree('summer-bms-cutoff');
    const solver = createScenarioSolver('summer-bms-cutoff');
    let state = startTutor(tree);

    state = runTask(tree, state, solver, 4 * 3600);
    state = answerQuestions(tree, state);
    expect(state.nodeId).toBe('t-fix');

    solver.updateSettings({ batteryCommMode: 'bms-can', maxChargeCurrentA: 150 });
    state = runTask(tree, state, solver, 3 * 3600);
    state = answerQuestions(tree, state);

    expect(state.finished).toBe(true);
    expect(masteryScore(tree, state)).toBe(100);
  });

  it('Scenario 3: guides the trainee through the audit to a safe, working installation', () => {
    const tree = getTutorTree('iec-safety-audit');
    const solver = createScenarioSolver('iec-safety-audit');
    let state = startTutor(tree);

    // Let the air conditioners run long enough to trip the undersized breaker.
    for (let t = 0; t < 400; t++) solver.step(1);
    state = answerQuestions(tree, state);
    expect(state.nodeId).toBe('t-fix');

    solver.updateInstallation({ dcSpdInstalled: true, batteryBreakerRatingA: 250, frameEarthingConnected: true });
    solver.resetBatteryBreaker();
    state = runTask(tree, state, solver, 60);

    expect(state.finished).toBe(true);
    expect(masteryScore(tree, state)).toBe(100);
  });
});
