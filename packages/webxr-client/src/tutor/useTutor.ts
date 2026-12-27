import { useCallback, useEffect, useState } from 'react';
import {
  answer,
  evaluateTask,
  getTutorTree,
  masteryScore,
  progress,
  requestHint,
  startTutor,
  type TutorState,
  type TutorTree,
} from '@solarmind/socratic-tutor';
import type { SimulationApi } from '../simulation/useSimulation';

export interface TutorApi {
  tree: TutorTree;
  state: TutorState;
  mastery: number;
  progress: number;
  choose: (optionId: string) => void;
  askHint: () => void;
}

interface Session {
  /** Scenario id + solver generation this session belongs to. */
  key: string;
  state: TutorState;
}

/**
 * Connects a Socratic tutor session to the running simulation.
 *
 * The session is keyed by scenario and solver generation, and is reset during
 * render when the key changes, so the tutor state can never refer to nodes of
 * a different scenario's tree.
 */
export function useTutor(sim: SimulationApi): TutorApi {
  const key = `${sim.scenarioId}:${sim.generation}`;
  const [session, setSession] = useState<Session>(() => ({ key, state: startTutor(getTutorTree(sim.scenarioId)) }));

  let current = session;
  if (session.key !== key) {
    current = { key, state: startTutor(getTutorTree(sim.scenarioId)) };
    setSession(current);
  }
  const tree = getTutorTree(current.state.scenarioId);

  /** Applies an engine function using the tree that matches the session being updated. */
  const update = useCallback((fn: (tree: TutorTree, state: TutorState) => TutorState) => {
    setSession((s) => {
      const next = fn(getTutorTree(s.state.scenarioId), s.state);
      return next === s.state ? s : { ...s, state: next };
    });
  }, []);

  const { subscribe } = sim;
  useEffect(
    () => subscribe((snapshot, dtS) => update((t, s) => evaluateTask(t, s, snapshot, dtS))),
    [subscribe, update],
  );

  return {
    tree,
    state: current.state,
    mastery: masteryScore(tree, current.state),
    progress: progress(tree, current.state),
    choose: useCallback((optionId: string) => update((t, s) => answer(t, s, optionId)), [update]),
    askHint: useCallback(() => update((t, s) => requestHint(t, s)), [update]),
  };
}
