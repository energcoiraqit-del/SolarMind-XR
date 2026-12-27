import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createScenarioSolver,
  type EnvironmentState,
  type HybridMicrogridSolver,
  type InstallationConfig,
  type InverterSettings,
  type ScenarioId,
  type SimulationTelemetryState,
  type SurgeResult,
} from '@solarmind/physics-engine';

export type TickListener = (state: SimulationTelemetryState, dtS: number) => void;

export const SPEEDS = [1, 10, 60] as const;
export type Speed = (typeof SPEEDS)[number];

const TICK_MS = 100;

export interface SimulationApi {
  scenarioId: ScenarioId;
  /** Increments whenever the solver is recreated (scenario change or restart). */
  generation: number;
  state: SimulationTelemetryState;
  running: boolean;
  speed: Speed;
  setRunning: (running: boolean) => void;
  setSpeed: (speed: Speed) => void;
  selectScenario: (id: ScenarioId) => void;
  restart: () => void;
  updateSettings: (patch: Partial<InverterSettings>) => void;
  updateInstallation: (patch: Partial<InstallationConfig>) => void;
  updateEnvironment: (patch: Partial<EnvironmentState>) => void;
  resetGeneratorBreaker: () => void;
  resetBatteryBreaker: () => void;
  repairInverter: () => void;
  injectSurge: () => SurgeResult;
  subscribe: (listener: TickListener) => () => void;
}

/**
 * Owns the physics solver and advances it in real time (× speed).
 * The solver steps in 1-second increments; React state is updated at most
 * every 100 ms, and tick listeners (the tutor) receive the simulated time
 * that elapsed.
 */
export function useSimulation(initialScenario: ScenarioId): SimulationApi {
  const [initialSolver] = useState(() => createScenarioSolver(initialScenario));
  const solverRef = useRef<HybridMicrogridSolver>(initialSolver);

  const [scenarioId, setScenarioId] = useState<ScenarioId>(initialScenario);
  const [generation, setGeneration] = useState(0);
  const [state, setState] = useState<SimulationTelemetryState>(() => initialSolver.snapshot());
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const listeners = useRef(new Set<TickListener>());

  const publish = useCallback((snapshot: SimulationTelemetryState, dtS: number) => {
    setState(snapshot);
    for (const listener of listeners.current) listener(snapshot, dtS);
  }, []);

  useEffect(() => {
    if (!running) return;
    let accumulator = 0;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      // Cap real elapsed time so a background tab does not trigger a huge catch-up burst.
      accumulator += (Math.min(0.5, (now - last) / 1000)) * speed;
      last = now;
      const steps = Math.floor(accumulator);
      if (steps <= 0) return;
      accumulator -= steps;
      const solver = solverRef.current;
      let snapshot = solver.snapshot();
      for (let i = 0; i < steps; i++) snapshot = solver.step(1);
      publish(snapshot, steps);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [running, speed, publish, generation]);

  const recreate = useCallback(
    (id: ScenarioId) => {
      solverRef.current = createScenarioSolver(id);
      setScenarioId(id);
      setGeneration((g) => g + 1);
      setRunning(false);
      setState(solverRef.current.snapshot());
    },
    [],
  );

  /** Applies a trainee action and publishes the refreshed snapshot without advancing time. */
  const act = useCallback(
    <T,>(fn: (solver: HybridMicrogridSolver) => T): T => {
      const result = fn(solverRef.current);
      publish(solverRef.current.snapshot(), 0);
      return result;
    },
    [publish],
  );

  return {
    scenarioId,
    generation,
    state,
    running,
    speed,
    setRunning,
    setSpeed,
    selectScenario: recreate,
    restart: useCallback(() => recreate(scenarioId), [recreate, scenarioId]),
    updateSettings: useCallback(
      (patch: Partial<InverterSettings>) => act((s) => s.updateSettings(patch)),
      [act],
    ),
    updateInstallation: useCallback(
      (patch: Partial<InstallationConfig>) => act((s) => s.updateInstallation(patch)),
      [act],
    ),
    updateEnvironment: useCallback(
      (patch: Partial<EnvironmentState>) => act((s) => s.updateEnvironment(patch)),
      [act],
    ),
    resetGeneratorBreaker: useCallback(() => act((s) => s.resetGeneratorBreaker()), [act]),
    resetBatteryBreaker: useCallback(() => act((s) => s.resetBatteryBreaker()), [act]),
    repairInverter: useCallback(() => act((s) => s.repairInverter()), [act]),
    injectSurge: useCallback(() => act((s) => s.injectSurge()), [act]),
    subscribe: useCallback((listener: TickListener) => {
      listeners.current.add(listener);
      return () => {
        listeners.current.delete(listener);
      };
    }, []),
  };
}
