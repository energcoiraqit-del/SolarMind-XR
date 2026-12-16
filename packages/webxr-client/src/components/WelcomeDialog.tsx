import { useEffect, useRef, useState } from 'react';
import type { ImpactApi } from '../telemetry/useImpactTelemetry';
import type { Gender } from '../telemetry/types';
import { useLang } from '../i18n';

/**
 * First-visit welcome and consent. Sharing is an explicit choice with two
 * equal buttons; gender and cohort code are optional. Shown only when public
 * statistics are configured.
 */
export default function WelcomeDialog({ impact }: { impact: ImpactApi }) {
  const { t, lang, setLang } = useLang();
  const [gender, setGender] = useState<Gender | 'skip'>('skip');
  const [cohort, setCohort] = useState('');
  const [cohortError, setCohortError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => titleRef.current?.focus(), []);

  const share = async () => {
    setCohortError(null);
    if (cohort.trim()) {
      setChecking(true);
      const valid = await impact.checkCohort(cohort);
      setChecking(false);
      if (valid === false) {
        setCohortError(t('cohortInvalid'));
        return;
      }
      if (valid === null) setCohortError(t('cohortUnchecked'));
    }
    impact.decide('share', gender === 'skip' ? null : gender, cohort.trim() || null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="welcome-title" ref={titleRef} tabIndex={-1} className="text-lg font-semibold text-amber-300 outline-none">
            {t('welcomeTitle')}
          </h2>
          <button
            type="button"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="shrink-0 rounded-md border border-slate-600 px-2.5 py-1 text-sm hover:bg-slate-800"
          >
            {t('languageToggle')}
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-200">{t('welcomeIntro')}</p>

        <button
          type="button"
          onClick={() => setShowDetails(!showDetails)}
          aria-expanded={showDetails}
          className="mt-3 text-sm text-sky-300 underline-offset-2 hover:underline"
        >
          {showDetails ? '▾' : '▸'} {t('welcomeWhat')}
        </button>
        {showDetails && (
          <div className="mt-2 rounded-md border border-slate-700 bg-slate-950/50 p-3 text-sm">
            <ul className="list-disc space-y-1 ps-5 text-slate-300">
              <li>{t('collectId')}</li>
              <li>{t('collectGender')}</li>
              <li>{t('collectCohort')}</li>
              <li>{t('collectResults')}</li>
            </ul>
            <p className="mt-2 font-semibold text-emerald-300">{t('collectNever')}</p>
          </div>
        )}

        <fieldset className="mt-4">
          <legend className="text-sm text-slate-200">{t('genderQuestion')}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(
              [
                ['female', 'genderFemale'],
                ['male', 'genderMale'],
                ['skip', 'genderSkip'],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${
                  gender === value ? 'border-amber-400 bg-amber-400/15 text-amber-200' : 'border-slate-600 hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name="gender"
                  value={value}
                  checked={gender === value}
                  onChange={() => setGender(value)}
                  className="sr-only"
                />
                {t(label)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="mt-4 block text-sm text-slate-200">
          {t('cohortLabel')}
          <input
            type="text"
            value={cohort}
            onChange={(e) => {
              setCohort(e.target.value);
              setCohortError(null);
            }}
            placeholder={t('cohortPlaceholder')}
            dir="ltr"
            autoComplete="off"
            className="mt-1 block w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 font-mono text-sm uppercase placeholder:font-sans placeholder:normal-case placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
        {cohortError && (
          <p role="alert" className="mt-1 text-sm text-amber-300">
            {cohortError}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => void share()}
            disabled={checking}
            className="flex-1 rounded-md bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
          >
            {checking ? t('checking') : t('startSharing')}
          </button>
          <button
            type="button"
            onClick={() => impact.decide('none', null, null)}
            className="flex-1 rounded-md border border-slate-500 px-4 py-2.5 text-sm hover:bg-slate-800"
          >
            {t('startWithout')}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-400">{t('privacySummary')}</p>
      </div>
    </div>
  );
}
