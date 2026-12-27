import { useState, type ReactNode } from 'react';
import { SCENARIOS, type ScenarioControl, type SimulationTelemetryState, type SurgeResult } from '@solarmind/physics-engine';
import type { SimulationApi } from '../simulation/useSimulation';
import { fmt, useLang } from '../i18n';
import type { LabComponent } from './SolarLabScene';

interface Props {
  sim: SimulationApi;
  state: SimulationTelemetryState;
  highlight: LabComponent | null;
}

/**
 * Trainee configuration controls: inverter settings, conditions, generator,
 * IEC installation choices and actions. Controls that matter for the active
 * scenario are marked.
 */
export default function ControlPanel({ sim, state, highlight }: Props) {
  const { t } = useLang();
  const keyControls = new Set<ScenarioControl>(SCENARIOS[sim.scenarioId].controls);
  const isKey = (c: ScenarioControl) => keyControls.has(c);
  const s = state.settings;
  const env = state.environment;
  const inst = state.installation;
  const audit = state.safetyAudit.results;
  const failing = (ruleId: string) => audit.some((r) => r.ruleId === ruleId && r.status === 'fail');
  const [surge, setSurge] = useState<SurgeResult | null>(null);

  const breakerOptions = [100, 125, 160, 200, 250, 300];

  return (
    <div className="flex flex-col gap-3">
      <Group title={t('groupInverter')} active={highlight === 'inverter'}>
        <Slider
          label={t('maxChargeCurrent')}
          unit="A"
          min={0}
          max={190}
          step={5}
          value={s.maxChargeCurrentA}
          keyControl={isKey('settings.maxChargeCurrentA')}
          onChange={(v) => sim.updateSettings({ maxChargeCurrentA: v })}
        />
        <Slider
          label={t('acChargeCurrent')}
          unit="A"
          min={0}
          max={190}
          step={5}
          value={s.acChargeCurrentA}
          keyControl={isKey('settings.acChargeCurrentA')}
          onChange={(v) => sim.updateSettings({ acChargeCurrentA: v })}
        />
        <Field label={t('batteryComm')} keyControl={isKey('settings.batteryCommMode')}>
          <Segmented
            value={s.batteryCommMode}
            options={[
              { value: 'bms-can', label: t('bmsCan') },
              { value: 'voltage-only', label: t('voltageOnly') },
            ]}
            onChange={(v) => sim.updateSettings({ batteryCommMode: v })}
          />
        </Field>
        <Field label={t('genInputLimit')} keyControl={isKey('settings.generatorInputLimitA')}>
          <div className="flex items-center gap-2">
            <Toggle
              checked={s.generatorInputLimitA !== null}
              onChange={(on) => sim.updateSettings({ generatorInputLimitA: on ? 14 : null })}
              label={t('genInputLimit')}
            />
            {s.generatorInputLimitA !== null ? (
              <input
                type="range"
                min={5}
                max={20}
                step={1}
                value={s.generatorInputLimitA}
                onChange={(e) => sim.updateSettings({ generatorInputLimitA: Number(e.target.value) })}
                className="flex-1 accent-amber-400"
                aria-label={t('genInputLimit')}
              />
            ) : (
              <span className="text-xs text-slate-500">{t('off')}</span>
            )}
            {s.generatorInputLimitA !== null && (
              <span className="w-12 text-end font-mono text-xs" dir="ltr">
                {s.generatorInputLimitA} A
              </span>
            )}
          </div>
        </Field>
        <Field label={t('antiBackflow')} keyControl={isKey('settings.generatorExportBlocked')}>
          <Toggle
            checked={s.generatorExportBlocked}
            onChange={(on) => sim.updateSettings({ generatorExportBlocked: on })}
            label={t('antiBackflow')}
            danger={!s.generatorExportBlocked}
          />
        </Field>
      </Group>

      <Group title={t('groupEnvironment')} active={highlight === 'pv' || highlight === 'loads'}>
        <Slider
          label={t('irradiance')}
          unit="W/m²"
          min={0}
          max={1100}
          step={50}
          value={env.irradianceWm2}
          keyControl={isKey('environment.irradianceWm2')}
          onChange={(v) => sim.updateEnvironment({ irradianceWm2: v })}
        />
        <Slider
          label={t('ambient')}
          unit="°C"
          min={-5}
          max={55}
          step={1}
          value={env.ambientC}
          keyControl={isKey('environment.ambientC')}
          onChange={(v) => sim.updateEnvironment({ ambientC: v })}
        />
        <Slider
          label={t('criticalLoad')}
          unit="W"
          min={0}
          max={5000}
          step={100}
          value={env.criticalLoadW}
          onChange={(v) => sim.updateEnvironment({ criticalLoadW: v })}
        />
        <Slider
          label={t('smartLoad')}
          unit="W"
          min={0}
          max={5000}
          step={100}
          value={env.smartLoadW}
          onChange={(v) => sim.updateEnvironment({ smartLoadW: v })}
        />
        <Field label={t('gridAvailable')}>
          <Toggle checked={env.gridAvailable} onChange={(on) => sim.updateEnvironment({ gridAvailable: on })} label={t('gridAvailable')} />
        </Field>
      </Group>

      <Group title={t('groupGenerator')} active={highlight === 'generator'}>
        <Field label={t('generatorRunning')}>
          <Toggle
            checked={env.generatorRunning}
            onChange={(on) => sim.updateEnvironment({ generatorRunning: on })}
            label={t('generatorRunning')}
          />
        </Field>
        <Slider
          label={t('genBreakerLimit')}
          unit="A"
          min={10}
          max={20}
          step={1}
          value={state.generator.breakerLimitA}
          keyControl={isKey('installation.generatorBreakerLimitA')}
          onChange={(v) => sim.updateInstallation({ generatorBreakerLimitA: v })}
        />
      </Group>

      <Group title={t('groupInstallation')} active={highlight === 'protection' || highlight === 'battery'}>
        <Field label={t('dcSpd')} keyControl={isKey('installation.dcSpdInstalled')} ruleId="IEC-DC-02" failing={failing('IEC-DC-02')}>
          <Toggle
            checked={inst.dcSpdInstalled}
            onChange={(on) => sim.updateInstallation({ dcSpdInstalled: on })}
            label={t('dcSpd')}
          />
        </Field>
        <Field
          label={t('batteryBreaker')}
          keyControl={isKey('installation.batteryBreakerRatingA')}
          ruleId="IEC-BAT-01"
          failing={failing('IEC-BAT-01')}
        >
          <Segmented
            value={String(inst.batteryBreakerRatingA)}
            options={breakerOptions.map((a) => ({ value: String(a), label: `${a} A` }))}
            onChange={(v) => sim.updateInstallation({ batteryBreakerRatingA: Number(v) })}
          />
        </Field>
        <Field
          label={t('frameEarthing')}
          keyControl={isKey('installation.frameEarthingConnected')}
          ruleId="IEC-EARTH-01"
          failing={failing('IEC-EARTH-01')}
        >
          <Toggle
            checked={inst.frameEarthingConnected}
            onChange={(on) => sim.updateInstallation({ frameEarthingConnected: on })}
            label={t('frameEarthing')}
          />
        </Field>
        <Field label={t('dcIsolator')} ruleId="IEC-DC-03" failing={failing('IEC-DC-03')}>
          <Toggle
            checked={inst.dcIsolatorInstalled}
            onChange={(on) => sim.updateInstallation({ dcIsolatorInstalled: on })}
            label={t('dcIsolator')}
          />
        </Field>
        <Field label={t('atsInterlock')} ruleId="IEC-AC-02" failing={failing('IEC-AC-02')}>
          <Toggle
            checked={inst.atsInterlockInstalled}
            onChange={(on) => sim.updateInstallation({ atsInterlockInstalled: on })}
            label={t('atsInterlock')}
          />
        </Field>
      </Group>

      <Group title={t('groupActions')}>
        <div className="grid grid-cols-2 gap-2">
          <ActionButton label={t('resetGenBreaker')} onClick={sim.resetGeneratorBreaker} attention={state.generator.breakerTripped} />
          <ActionButton label={t('resetBatteryBreaker')} onClick={sim.resetBatteryBreaker} attention={state.battery.breakerTripped} />
          <ActionButton label={t('repairInverter')} onClick={sim.repairInverter} attention={state.inverter.damaged} />
          <ActionButton
            label={`⚡ ${t('simulateSurge')}`}
            onClick={() => setSurge(sim.injectSurge())}
          />
        </div>
        {surge && (
          <p
            role="status"
            className={`mt-2 rounded-md border p-2 text-sm ${
              surge.damaged ? 'border-rose-700/60 bg-rose-950/40 text-rose-100' : 'border-emerald-700/60 bg-emerald-950/40 text-emerald-100'
            }`}
          >
            {surge.damaged ? t('surgeDamaged') : t('surgeAbsorbed')}{' '}
            {surge.reason !== 'absorbed-by-spd' &&
              t(({ 'no-spd': 'surgeNoSpd', 'spd-underrated': 'surgeUnderrated', 'spd-not-earthed': 'surgeNotEarthed' } as const)[surge.reason])}
          </p>
        )}
      </Group>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small form primitives
// ---------------------------------------------------------------------------

function Group({ title, active = false, children }: { title: string; active?: boolean; children: ReactNode }) {
  return (
    <section
      className={`rounded-lg border p-3 transition ${active ? 'border-sky-400 bg-sky-950/20' : 'border-slate-800 bg-slate-900/60'}`}
    >
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function KeyBadge() {
  const { t } = useLang();
  return (
    <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300" title={t('scenarioControl')}>
      ★ {t('scenarioControl')}
    </span>
  );
}

function Field({
  label,
  keyControl = false,
  ruleId,
  failing = false,
  children,
}: {
  label: string;
  keyControl?: boolean;
  ruleId?: string;
  failing?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-md ${keyControl ? 'ring-1 ring-amber-400/40 p-2 -m-1' : ''}`}>
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-slate-200">{label}</span>
        {ruleId && (
          <span
            className={`rounded px-1 font-mono text-[10px] ${failing ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-700/60 text-slate-400'}`}
            dir="ltr"
          >
            {ruleId}
          </span>
        )}
        {keyControl && <KeyBadge />}
      </div>
      {children}
    </div>
  );
}

function Slider({
  label,
  unit,
  min,
  max,
  step,
  value,
  onChange,
  keyControl = false,
}: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  keyControl?: boolean;
}) {
  return (
    <Field label={label} keyControl={keyControl}>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-amber-400"
          aria-label={label}
        />
        <span className="w-20 text-end font-mono text-xs text-slate-200" dir="ltr">
          {fmt(value)} {unit}
        </span>
      </div>
    </Field>
  );
}

function Toggle({ checked, onChange, label, danger = false }: { checked: boolean; onChange: (on: boolean) => void; label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-emerald-500' : danger ? 'bg-rose-600' : 'bg-slate-600'}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'start-[1.375rem]' : 'start-0.5'}`}
      />
    </button>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded px-2 py-1 text-xs ${
            o.value === value ? 'bg-amber-400 font-semibold text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ActionButton({ label, onClick, attention = false }: { label: string; onClick: () => void; attention?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md border px-2 py-2 text-xs ${
        attention ? 'animate-pulse border-amber-400 bg-amber-400/15 text-amber-200' : 'border-slate-600 bg-slate-800 hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  );
}

