import { useState, type ReactNode } from 'react';
import type { ImpactApi } from '../telemetry/useImpactTelemetry';
import { COHORT_TARGET } from '../telemetry/config';
import { fmt, useLang } from '../i18n';

/** Public, real-time aggregate impact data plus this device's participation controls. */
export default function ImpactPanel({ impact }: { impact: ImpactApi }) {
  const { t, lang } = useLang();
  const [message, setMessage] = useState<string | null>(null);
  const { stats } = impact;

  if (impact.mode === 'off') {
    return (
      <div className="flex flex-col gap-3 text-sm">
        <h2 className="font-semibold text-amber-300">{t('impactTitle')}</h2>
        <p className="rounded-md border border-slate-700 bg-slate-900/60 p-3 text-slate-300">{t('impactOff')}</p>
        <Privacy />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div>
        <h2 className="font-semibold text-amber-300">{t('impactTitle')}</h2>
        <p className="mt-1 text-xs text-slate-400">{t('impactLiveNote')}</p>
        {impact.mode === 'mock' && (
          <p className="mt-2 rounded-md border border-sky-700/60 bg-sky-950/40 p-2 text-xs text-sky-200">{t('impactMockNote')}</p>
        )}
      </div>

      {!stats ? (
        <p className="animate-pulse text-slate-400">{t('impactLoading')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Stat label={t('impactTrainees')} value={String(stats.trainees)}>
            <Progress value={stats.trainees} max={COHORT_TARGET} label={`${t('impactTarget')} ${COHORT_TARGET}`} />
          </Stat>
          <Stat label={t('impactVerified')} value={String(stats.verifiedTrainees)} />
          <Stat
            label={t('impactFemaleLive')}
            value={stats.femalePct === null ? '—' : `${fmt(stats.femalePct, 1)}%`}
            note={stats.femalePct === null ? t('impactHidden') : undefined}
          >
            {stats.femalePct !== null && <Progress value={stats.femalePct} max={100} marker={50} label={`${t('impactTarget')} 50%`} />}
          </Stat>
          <Stat
            label={t('impactAvgMastery')}
            value={stats.avgMastery === null ? '—' : `${fmt(stats.avgMastery, 1)}%`}
            note={stats.avgMastery === null ? t('impactHidden') : undefined}
          />
          <Stat label={t('impactCompleted')} value={String(stats.scenariosCompleted)} />
          <Stat label={t('impactCo2Total')} value={`${fmt(stats.co2AvoidedKg, 2)} kg`} />
        </div>
      )}
      {stats && (
        <p className="text-xs text-slate-500">
          {t('impactUpdated')}: <span dir="ltr">{new Date(stats.updatedAt).toLocaleTimeString(lang === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-GB')}</span>
        </p>
      )}

      <Section title={t('syncStatus')}>
        <p className={impact.online ? 'text-emerald-300' : 'text-amber-300'}>
          {impact.online ? `● ${t('syncOnline')}` : `● ${t('syncOffline')}`}
        </p>
        <p className="text-slate-400">
          {t('syncPending')}: <span className="font-mono text-slate-200">{impact.pending}</span>
        </p>
      </Section>

      <Section title={t('yourParticipation')}>
        <p className="text-slate-300">
          {impact.consent?.choice === 'share' ? t('sharingOn') : t('sharingOff')}
          {impact.consent?.cohortCode && (
            <span className="ms-2 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs" dir="ltr">
              {impact.consent.cohortCode}
            </span>
          )}
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setMessage(null);
              impact.newTrainee();
            }}
            className="rounded-md border border-slate-600 px-3 py-2 text-start hover:bg-slate-800"
          >
            {t('newTrainee')}
            <span className="mt-0.5 block text-xs text-slate-400">{t('newTraineeHint')}</span>
          </button>
          {impact.consent?.choice === 'share' && (
            <button
              type="button"
              onClick={async () => setMessage((await impact.deleteMyData()) ? t('deleted') : t('deleteFailed'))}
              className="rounded-md border border-rose-700/70 px-3 py-2 text-start text-rose-200 hover:bg-rose-950/40"
            >
              {t('deleteMyData')}
            </button>
          )}
        </div>
        {message && (
          <p role="status" className="mt-2 text-sm text-slate-200">
            {message}
          </p>
        )}
      </Section>

      <Privacy />
    </div>
  );
}

function Privacy() {
  const { t } = useLang();
  return (
    <Section title={t('privacyTitle')}>
      <p className="text-xs leading-relaxed text-slate-400">{t('privacySummary')}</p>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      {children}
    </section>
  );
}

function Stat({ label, value, note, children }: { label: string; value: string; note?: string | undefined; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-0.5 font-mono text-xl font-semibold text-slate-100" dir="ltr">
        {value}
      </p>
      {note && <p className="mt-0.5 text-[11px] text-slate-500">{note}</p>}
      {children}
    </div>
  );
}

function Progress({ value, max, marker, label }: { value: number; max: number; marker?: number; label: string }) {
  return (
    <div className="mt-1.5">
      <div className="relative h-1.5 overflow-hidden rounded bg-slate-800" dir="ltr">
        <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
        {marker !== undefined && <div className="absolute top-0 h-full w-0.5 bg-white/70" style={{ left: `${(marker / max) * 100}%` }} />}
      </div>
      <p className="mt-0.5 text-[10px] text-slate-500">{label}</p>
    </div>
  );
}
