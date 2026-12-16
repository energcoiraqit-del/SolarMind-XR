import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { SCENARIO_LIST } from '@solarmind/physics-engine';
import { currentNode } from '@solarmind/socratic-tutor';
import { LangProvider, useLang, type StringKey } from './i18n';
import { SPEEDS, useSimulation } from './simulation/useSimulation';
import { useTutor } from './tutor/useTutor';
import { loadProgress, overallMastery, saveProgress, type ProgressRecord } from './progress';
import PublicImpactHeader from './components/PublicImpactHeader';
import SocraticTutorPanel from './components/SocraticTutorPanel';
import ControlPanel from './components/ControlPanel';
import TelemetryPanel, { formatTime } from './components/TelemetryPanel';
import ErrorBoundary from './components/ErrorBoundary';
import ImpactPanel from './components/ImpactPanel';
import WelcomeDialog from './components/WelcomeDialog';
import { useImpactTelemetry } from './telemetry/useImpactTelemetry';
import type { LabComponent } from './components/SolarLabScene';

// The 3D scene (three.js) is the heaviest part, so it loads separately and the panels appear first.
const SolarLabScene = lazy(() => import('./components/SolarLabScene'));

type Tab = 'tutor' | 'controls' | 'readings' | 'impact';
const TABS: { id: Tab; label: StringKey }[] = [
  { id: 'tutor', label: 'tabTutor' },
  { id: 'controls', label: 'tabControls' },
  { id: 'readings', label: 'tabReadings' },
  { id: 'impact', label: 'tabImpact' },
];

function Lab() {
  const { t, lang } = useLang();
  const sim = useSimulation('generator-overload');
  const tutor = useTutor(sim);
  const [tab, setTab] = useState<Tab>('tutor');
  const [selected, setSelected] = useState<LabComponent | null>(null);
  const [vrUnavailable, setVrUnavailable] = useState(false);
  const [progress, setProgress] = useState<ProgressRecord>(loadProgress);

  const { selectScenario } = sim;
  const resetForNewTrainee = useCallback(() => {
    saveProgress({});
    setProgress({});
    selectScenario('generator-overload');
    setTab('tutor');
  }, [selectScenario]);
  const impact = useImpactTelemetry(sim, tutor, lang, resetForNewTrainee);

  // Remember the best mastery score per scenario on this device.
  const { mastery } = tutor;
  const finished = tutor.state.finished;
  const { scenarioId } = sim;
  useEffect(() => {
    setProgress((prev) => {
      const entry = prev[scenarioId];
      if (entry && entry.best >= mastery && (entry.completed || !finished)) return prev;
      const next = { ...prev, [scenarioId]: { best: Math.max(entry?.best ?? 0, mastery), completed: finished || !!entry?.completed } };
      saveProgress(next);
      return next;
    });
  }, [scenarioId, mastery, finished]);

  const node = currentNode(tutor.tree, tutor.state);
  const focus = node.focus ?? [];
  const index = SCENARIO_LIST.findIndex((s) => s.id === sim.scenarioId);
  const nextScenario = SCENARIO_LIST[index + 1];

  const selectComponent = (component: LabComponent) => {
    setSelected(component);
    setTab('controls');
  };

  const enterVr = async () => {
    try {
      // Loaded on demand so three.js stays out of the initial bundle (it ships with the 3D scene chunk).
      const { xrStore } = await import('./xr');
      await xrStore.enterVR();
      setVrUnavailable(false);
    } catch {
      setVrUnavailable(true);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <PublicImpactHeader
        activeScenario={sim.scenarioId}
        onSelectScenario={(id) => {
          sim.selectScenario(id);
          setTab('tutor');
        }}
        masteryPct={overallMastery(progress, sim.scenarioId, mastery)}
        co2AvoidedKg={sim.state.metrics.co2AvoidedKg}
        stats={impact.stats}
        onOpenImpact={() => setTab('impact')}
      />

      {impact.needsConsent && <WelcomeDialog impact={impact} />}

      {vrUnavailable && (
        <div role="status" className="border-b border-amber-700/50 bg-amber-950/60 px-4 py-2 text-sm text-amber-200">
          {t('noVr')}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <section className="relative h-[52vh] shrink-0 lg:h-auto lg:flex-1">
          <Suspense
            fallback={<div className="flex h-full items-center justify-center text-sm text-slate-400">{t('loading3d')}</div>}
          >
            <SolarLabScene state={sim.state} focus={focus} selected={selected} onSelect={selectComponent} />
          </Suspense>

          {/* Simulation toolbar */}
          <div className="absolute inset-x-2 top-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => sim.setRunning(!sim.running)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold shadow ${
                sim.running ? 'bg-slate-200 text-slate-900' : 'animate-pulse bg-emerald-500 text-slate-950'
              }`}
              aria-label={sim.running ? t('pause') : t('play')}
            >
              {sim.running ? '❚❚' : '▶'} {sim.running ? t('pause') : t('play')}
            </button>
            <div className="flex overflow-hidden rounded-md border border-slate-600 bg-slate-900/90" role="group" aria-label={t('speed')}>
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sim.setSpeed(s)}
                  aria-pressed={sim.speed === s}
                  className={`px-2.5 py-1.5 text-xs ${sim.speed === s ? 'bg-amber-400 font-semibold text-slate-950' : 'text-slate-300 hover:bg-slate-800'}`}
                  dir="ltr"
                >
                  ×{s}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={sim.restart}
              className="rounded-md border border-slate-600 bg-slate-900/90 px-3 py-1.5 text-sm hover:bg-slate-800"
            >
              ↺ {t('restart')}
            </button>
            <span className="rounded-md bg-slate-900/90 px-2 py-1.5 font-mono text-xs text-slate-300" title={t('simTime')} dir="ltr">
              ⏱ {formatTime(sim.state.timeS)}
            </span>
            <button
              type="button"
              onClick={() => void enterVr()}
              className="ms-auto rounded-md bg-amber-500 px-3 py-1.5 text-sm font-semibold text-slate-950 shadow hover:bg-amber-400"
            >
              {t('enterVr')}
            </button>
          </div>
        </section>

        <aside className="flex min-h-0 shrink-0 flex-col border-slate-800 lg:w-[420px] lg:border-s">
          <div className="sticky top-0 z-10 flex border-b border-slate-800 bg-slate-950" role="tablist">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`flex-1 px-3 py-2.5 text-sm ${
                  tab === id ? 'border-b-2 border-amber-400 font-semibold text-amber-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <div className="p-3 lg:flex-1 lg:overflow-y-auto" role="tabpanel">
            {tab === 'tutor' && (
              <SocraticTutorPanel
                tutor={tutor}
                telemetry={sim.state}
                onRestart={sim.restart}
                onNextScenario={nextScenario ? () => sim.selectScenario(nextScenario.id) : null}
              />
            )}
            {tab === 'controls' && <ControlPanel sim={sim} state={sim.state} highlight={selected} />}
            {tab === 'readings' && <TelemetryPanel state={sim.state} />}
            {tab === 'impact' && <ImpactPanel impact={impact} />}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LangProvider>
        <Lab />
      </LangProvider>
    </ErrorBoundary>
  );
}
