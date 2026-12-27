import { SCENARIO_LIST, type ScenarioId } from '@solarmind/physics-engine';
import { fmt, useLang } from '../i18n';
import { COHORT_TARGET } from '../telemetry/config';
import type { PublicStats } from '../telemetry/types';

interface Props {
  activeScenario: ScenarioId;
  onSelectScenario: (id: ScenarioId) => void;
  masteryPct: number;
  co2AvoidedKg: number;
  stats: PublicStats | null;
  onOpenImpact: () => void;
}

/**
 * Public impact telemetry bar (UNICEF Venture Fund DPG indicators) and
 * scenario selector. Cohort size and female participation come from the
 * anonymous statistics backend when it is connected, and otherwise show the
 * programme targets. Mastery and CO₂ avoided are the trainee's own live values.
 */
export default function PublicImpactHeader({ activeScenario, onSelectScenario, masteryPct, co2AvoidedKg, stats, onOpenImpact }: Props) {
  const { t, pick, lang, setLang } = useLang();
  const cohortValue = stats ? `${stats.trainees} / ${COHORT_TARGET}` : t('impactCohortValue');
  const femaleValue = stats?.femalePct != null ? `${fmt(stats.femalePct, 0)}% · ${t('impactTarget')} 50%` : t('impactFemaleValue');

  return (
    <header className="border-b border-slate-800 bg-slate-950/80 px-3 py-2 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="me-auto">
          <h1 className="text-base font-semibold leading-tight sm:text-lg" dir="ltr">
            SolarMind<span className="text-amber-400">-XR</span>
          </h1>
          <p className="text-xs text-slate-400">{t('appTagline')}</p>
        </div>

        <dl
          className="grid cursor-pointer grid-cols-2 gap-2 text-xs sm:flex sm:gap-3"
          aria-label={t('impactTitle')}
          onClick={onOpenImpact}
        >
          <Metric label={t('impactCohort')} value={cohortValue} note={stats ? undefined : t('impactCohortNote')} />
          <Metric label={t('impactFemale')} value={femaleValue} badgeClass="border-fuchsia-500/50 bg-fuchsia-500/10 text-fuchsia-200" />
          <Metric
            label={t('impactMastery')}
            value={`${masteryPct}%`}
            badgeClass="border-emerald-500/50 bg-emerald-500/10 text-emerald-200"
          />
          <Metric
            label={t('impactCo2')}
            value={`${fmt(co2AvoidedKg, co2AvoidedKg < 10 ? 2 : 1)} kg`}
            badgeClass="border-sky-500/50 bg-sky-500/10 text-sky-200"
          />
        </dl>

        <button
          type="button"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="rounded-md border border-slate-600 px-3 py-1.5 text-sm hover:bg-slate-800"
        >
          {t('languageToggle')}
        </button>
      </div>

      <nav className="no-scrollbar mt-2 flex gap-2 overflow-x-auto" aria-label={t('scenario')}>
        {SCENARIO_LIST.map((s) => {
          const active = s.id === activeScenario;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectScenario(s.id)}
              aria-pressed={active}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-start text-xs sm:text-sm ${
                active
                  ? 'border-amber-400 bg-amber-400 font-semibold text-slate-950'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
              }`}
            >
              <span className="me-1 opacity-70">{s.number}.</span>
              {pick(s.title)}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

function Metric({ label, value, note, badgeClass }: { label: string; value: string; note?: string | undefined; badgeClass?: string }) {
  return (
    <div className={`rounded-md border px-2 py-1 ${badgeClass ?? 'border-slate-700 bg-slate-900 text-slate-200'}`} title={note}>
      <dt className="text-[10px] uppercase tracking-wide opacity-75">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
