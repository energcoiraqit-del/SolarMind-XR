import type { ReactNode } from 'react';
import { FAULT_CATALOG, type SimulationTelemetryState } from '@solarmind/physics-engine';
import { fmt, useLang, type StringKey } from '../i18n';

const MODE_KEYS: Record<SimulationTelemetryState['inverter']['mode'], StringKey> = {
  grid: 'modeGrid',
  generator: 'modeGenerator',
  'off-grid': 'modeOffGrid',
  'output-off': 'modeOutputOff',
};

/** Live readings: inverter, PV, battery with 16 cell bars, generator, faults, IEC audit and events. */
export default function TelemetryPanel({ state }: { state: SimulationTelemetryState }) {
  const { t, pick } = useLang();
  const { inverter, pv, battery, generator, grid, safetyAudit, faults, recentEvents } = state;
  const minV = 3.0;
  const maxV = 3.7;

  return (
    <div className="flex flex-col gap-3 text-sm">
      <Card title={t('compInverter')}>
        <Row label={t('mode')} value={t(MODE_KEYS[inverter.mode])} tone={inverter.mode === 'output-off' ? 'bad' : undefined} />
        <Row label={t('loadPower')} value={`${fmt(inverter.loadPowerW)} W`} />
        <Row label={t('acChargePower')} value={`${fmt(inverter.acChargePowerW)} W`} />
        {inverter.damaged && <Row label={t('inverterDamaged')} value="⚠" tone="bad" />}
      </Card>

      <Card title={t('compPv')}>
        <Row label={t('pvPower')} value={`${fmt(pv.harvestedDcPowerW)} W`} />
        <Row label={t('curtailed')} value={`${fmt(pv.curtailedDcPowerW)} W`} />
        <Row label={t('cellTemp')} value={`${fmt(pv.cellTemperatureC, 1)} °C`} />
      </Card>

      <Card title={t('compBattery')}>
        <Bar label={t('soc')} value={battery.socPct} max={100} text={`${fmt(battery.socPct, 1)}%`} color="bg-emerald-500" />
        <Row label={t('voltage')} value={`${fmt(battery.packVoltageV, 1)} V`} />
        <Row label={t('current')} value={`${battery.currentA >= 0 ? '+' : ''}${fmt(battery.currentA, 1)} A`} />
        <Row
          label={t('temperature')}
          value={`${fmt(battery.temperatureC, 1)} °C`}
          tone={battery.temperatureC >= 55 ? 'bad' : battery.temperatureC >= 45 ? 'warn' : undefined}
        />
        <Row
          label={t('cellDelta')}
          value={`${fmt(battery.cellDeltaMv)} mV`}
          tone={battery.cellDeltaMv >= 150 ? 'bad' : battery.cellDeltaMv >= 100 ? 'warn' : undefined}
        />
        <Row
          label={`${t('charging')} / ${t('discharging')}`}
          value={`${battery.bms.chargeEnabled ? t('allowed') : t('blocked')} / ${battery.bms.dischargeEnabled ? t('allowed') : t('blocked')}`}
          tone={battery.bms.chargeEnabled && battery.bms.dischargeEnabled ? undefined : 'bad'}
        />
        <Row label={t('ccl')} value={`${fmt(battery.bms.chargeCurrentLimitA)} A`} />
        <Bar
          label={t('breakerHeat')}
          value={battery.breakerHeatPct}
          max={100}
          text={battery.breakerTripped ? t('tripped') : `${fmt(battery.breakerHeatPct)}%`}
          color={battery.breakerTripped ? 'bg-rose-500' : 'bg-amber-500'}
        />

        <p className="mt-2 text-xs text-slate-400">{t('cells')}</p>
        <div className="mt-1 flex h-24 gap-0.5" dir="ltr" role="img" aria-label={t('cells')}>
          {battery.cellVoltagesV.map((v, i) => {
            const height = Math.max(4, ((v - minV) / (maxV - minV)) * 100);
            const isWeak = i === battery.weakestCellIndex && battery.cellDeltaMv >= 50;
            return (
              <div key={i} className="flex h-full flex-1 flex-col items-center gap-0.5" title={`#${i + 1}: ${v.toFixed(3)} V`}>
                <div className="relative w-full flex-1">
                  <div
                    className={`absolute inset-x-0 bottom-0 rounded-t ${isWeak ? 'bg-rose-500' : 'bg-sky-500'}`}
                    style={{ height: `${Math.min(100, height)}%` }}
                  />
                </div>
                <span className={`text-[9px] ${isWeak ? 'font-bold text-rose-300' : 'text-slate-500'}`}>{i + 1}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title={t('compGenerator')}>
        <Bar
          label={t('current')}
          value={generator.currentA}
          max={generator.breakerLimitA * 1.5}
          text={`${fmt(generator.currentA, 1)} / ${generator.breakerLimitA} A`}
          color={generator.currentA > generator.breakerLimitA ? 'bg-rose-500' : 'bg-orange-400'}
          marker={1 / 1.5}
        />
        <Row
          label={t('voltage')}
          value={generator.running ? `${fmt(generator.voltageV, 1)} V` : '—'}
          tone={generator.running && generator.voltageV > 0 && generator.voltageV < 198 ? 'warn' : undefined}
        />
        <Row label={t('frequency')} value={generator.running ? `${fmt(generator.frequencyHz, 2)} Hz` : '—'} />
        <Bar
          label={t('breakerHeat')}
          value={generator.breakerHeatPct}
          max={100}
          text={generator.breakerTripped ? t('tripped') : `${fmt(generator.breakerHeatPct)}%`}
          color={generator.breakerTripped ? 'bg-rose-500' : 'bg-amber-500'}
        />
        <Row label={t('grid')} value={grid.available ? `${fmt(grid.voltageV)} V` : t('gridOff')} />
      </Card>

      <Card title={t('faults')}>
        {faults.length === 0 ? (
          <p className="text-slate-400">{t('noFaults')}</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {faults.map((f) => (
              <li key={f.code} className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    f.severity === 'critical' ? 'bg-rose-500' : f.severity === 'warning' ? 'bg-amber-400' : 'bg-sky-400'
                  }`}
                />
                <span>{pick(FAULT_CATALOG[f.code].label)}</span>
                {f.iecRuleIds.map((id) => (
                  <span key={id} className="rounded bg-slate-800 px-1 font-mono text-[10px] text-slate-400" dir="ltr">
                    {id}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title={`${t('audit')}: ${safetyAudit.passed ? t('auditPassed') : t('auditFailed')}`}
        tone={safetyAudit.passed ? 'good' : 'bad'}
      >
        <ul className="flex flex-col gap-1.5">
          {safetyAudit.results.map((r) => (
            <li key={r.ruleId} className="flex gap-2">
              <span
                className={`mt-0.5 h-fit shrink-0 rounded px-1.5 text-[10px] font-semibold ${
                  r.status === 'fail'
                    ? 'bg-rose-500/20 text-rose-300'
                    : r.status === 'warning'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {t(r.status)}
              </span>
              <span className="text-xs">
                <span className="font-mono text-slate-400" dir="ltr">
                  {r.ruleId}
                </span>{' '}
                {pick(r.message)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {recentEvents.length > 0 && (
        <Card title={t('events')}>
          <ul className="flex flex-col gap-1 text-xs text-slate-300">
            {[...recentEvents]
              .reverse()
              .slice(0, 6)
              .map((e, i) => (
                <li key={`${e.timeS}-${e.code}-${i}`} className="flex gap-2">
                  <span className="font-mono text-slate-500" dir="ltr">
                    {formatTime(e.timeS)}
                  </span>
                  <span className={e.kind === 'raised' ? 'text-amber-200' : 'text-slate-400'}>
                    {pick(FAULT_CATALOG[e.code].label)} ({t(e.kind)})
                  </span>
                </li>
              ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

export function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

function Card({ title, tone, children }: { title: string; tone?: 'good' | 'bad'; children: ReactNode }) {
  return (
    <section
      className={`rounded-lg border p-3 ${
        tone === 'bad' ? 'border-rose-800/70 bg-rose-950/20' : tone === 'good' ? 'border-emerald-800/60 bg-slate-900/60' : 'border-slate-800 bg-slate-900/60'
      }`}
    >
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      <div className="flex flex-col gap-1">{children}</div>
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'warn' | 'bad' }) {
  // Numeric readings use a monospace, left-to-right style; words (e.g. Arabic mode names) keep the normal font.
  const isText = /[؀-ۿa-zA-Z]{3,}/.test(value.replace(/\b(W|V|A|Hz|mV|kg)\b/g, ''));
  const color = tone === 'bad' ? 'text-rose-300' : tone === 'warn' ? 'text-amber-300' : 'text-slate-100';
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-slate-400">{label}</span>
      {isText ? (
        <span className={`text-xs ${color}`}>{value}</span>
      ) : (
        <span className={`font-mono text-xs ${color}`} dir="ltr">
          {value}
        </span>
      )}
    </div>
  );
}

function Bar({
  label,
  value,
  max,
  text,
  color,
  marker,
}: {
  label: string;
  value: number;
  max: number;
  text: string;
  color: string;
  marker?: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono text-xs text-slate-100" dir="ltr">
          {text}
        </span>
      </div>
      <div className="relative mt-1 h-1.5 overflow-hidden rounded bg-slate-800" dir="ltr">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
        {marker !== undefined && <div className="absolute top-0 h-full w-0.5 bg-white/70" style={{ left: `${marker * 100}%` }} />}
      </div>
    </div>
  );
}
