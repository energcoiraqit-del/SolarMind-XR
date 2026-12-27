import { useMemo } from 'react';
import type { SimulationTelemetryState } from '@solarmind/physics-engine';
import {
  currentNode,
  hintVisible,
  renderText,
  taskProgress,
  type AnswerOption,
  type QuestionNode,
} from '@solarmind/socratic-tutor';
import type { TutorApi } from '../tutor/useTutor';
import { useLang } from '../i18n';

interface Props {
  tutor: TutorApi;
  telemetry: SimulationTelemetryState;
  onRestart: () => void;
  onNextScenario: (() => void) | null;
}

/** Stable pseudo-random order so the correct answer is not always in the same place. */
function shuffled(node: QuestionNode): AnswerOption[] {
  const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return [...node.options].sort((a, b) => hash(node.id + a.id) - hash(node.id + b.id));
}

/**
 * Socratic tutor drawer: the tutor asks causal questions, gives guiding
 * feedback on wrong answers (never the answer itself), offers hints on
 * request, and checks hands-on tasks against the live simulation.
 */
export default function SocraticTutorPanel({ tutor, telemetry, onRestart, onNextScenario }: Props) {
  const { t, pick, lang } = useLang();
  const { tree, state } = tutor;
  const node = currentNode(tree, state);
  const hint = hintVisible(tree, state);
  const options = useMemo(() => (node.type === 'question' ? shuffled(node) : []), [node]);
  const render = (text: { ar: string; en: string }) => renderText(text, lang, telemetry);

  const feedback = state.lastFeedback;
  const feedbackOnThisNode = feedback && feedback.nodeId === node.id;
  const previousCorrect = feedback && feedback.correct && feedback.nodeId !== node.id ? feedback : null;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-sm font-semibold text-amber-300">{pick(tree.title)}</h2>
        <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
          <span>{t('tutorProgress')}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800" role="progressbar" aria-valuenow={Math.round(tutor.progress * 100)}>
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${tutor.progress * 100}%` }} />
          </div>
          <span className="font-semibold text-emerald-300">{tutor.mastery}%</span>
        </div>
      </div>

      {previousCorrect && (
        <p className="rounded-md border border-emerald-700/60 bg-emerald-950/50 p-2 text-sm text-emerald-100" aria-live="polite">
          <span className="font-semibold">✓ {t('correct')}: </span>
          {render(previousCorrect.text)}
        </p>
      )}

      <div className="rounded-lg border border-slate-700 bg-slate-900/80 p-3">
        {node.type === 'task' && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-sky-300">
            {node.scored === false ? t('watchLabel') : t('taskLabel')}
          </p>
        )}
        {node.type === 'summary' && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">{t('summaryLabel')}</p>
        )}
        <p className="text-sm leading-relaxed text-slate-100">{render(node.prompt)}</p>

        {node.type === 'question' && (
          <div className="mt-3 flex flex-col gap-2">
            {options.map((option) => {
              const chosenWrong = feedbackOnThisNode && feedback.optionId === option.id && !feedback.correct;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => tutor.choose(option.id)}
                  className={`rounded-md border px-3 py-2 text-start text-sm transition ${
                    chosenWrong
                      ? 'border-rose-500/70 bg-rose-950/40 text-rose-100'
                      : 'border-slate-600 bg-slate-800/60 hover:border-amber-400 hover:bg-slate-800'
                  }`}
                >
                  {render(option.text)}
                </button>
              );
            })}
          </div>
        )}

        {node.type === 'task' && (
          <div className="mt-3 text-xs text-slate-400">
            {(node.holdS ?? 0) > 0 ? (
              <div className="flex items-center gap-2">
                <span>{t('holdProgress')}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                  <div className="h-full bg-sky-400 transition-all" style={{ width: `${taskProgress(tree, state) * 100}%` }} />
                </div>
                <span dir="ltr">
                  {Math.floor(state.conditionHeldS)} / {node.holdS} s
                </span>
              </div>
            ) : (
              <p className="animate-pulse">{t('waitingForCondition')}</p>
            )}
          </div>
        )}

        {node.type === 'summary' && (
          <div className="mt-3 flex flex-col gap-3">
            {node.iecRuleIds && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-400">{t('rules')}:</span>
                {node.iecRuleIds.map((id) => (
                  <span key={id} className="rounded border border-slate-600 px-1.5 py-0.5 font-mono" dir="ltr">
                    {id}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onRestart} className="rounded-md border border-slate-600 px-3 py-1.5 text-sm hover:bg-slate-800">
                {t('restartTutor')}
              </button>
              {onNextScenario && (
                <button
                  type="button"
                  onClick={onNextScenario}
                  className="rounded-md bg-amber-400 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-amber-300"
                >
                  {t('nextScenario')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {feedbackOnThisNode && !feedback.correct && (
        <div className="rounded-md border border-rose-700/60 bg-rose-950/40 p-2 text-sm text-rose-100" aria-live="polite">
          <p className="font-semibold">{t('notQuite')}</p>
          <p className="mt-0.5">{render(feedback.text)}</p>
        </div>
      )}

      {node.type !== 'summary' && 'hint' in node && node.hint && (
        hint ? (
          <div className="rounded-md border border-sky-700/60 bg-sky-950/40 p-2 text-sm text-sky-100">
            <span className="font-semibold">💡 {t('hint')}: </span>
            {render(hint)}
          </div>
        ) : (
          <button type="button" onClick={tutor.askHint} className="self-start text-sm text-sky-300 underline-offset-2 hover:underline">
            💡 {t('showHint')}
          </button>
        )
      )}
    </div>
  );
}
