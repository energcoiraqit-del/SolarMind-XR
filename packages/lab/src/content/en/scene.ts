/**
 * Text drawn into the 3D room (canvas textures). Mirror of ../ar/scene.ts: same keys, same numbers.
 * Terms follow docs/GLOSSARY.md (DC isolator, distribution board, earth bar, prove dead, trip).
 */
import type { scene as ar } from '../ar/scene';

export const scene: typeof ar = {
  labels: {
    dcDanger: 'DANGER: DC',
    acDanger: 'DANGER: 230 V',
    dcIsolator: 'DC isolator',
    acBoard: 'AC distribution board',
    earthBar: 'Earth bar',
    fromPv: '↓ From PV modules',
    toLoads: '↑ To loads and grid',
    noShort: 'Do not short terminals',
    battery: 'Lithium battery 51.2 V',
    inverter: 'Hybrid inverter',
    eStop: 'Emergency stop',
  },
  plate: {
    title: 'Before working on the board',
    steps: ['Open the DC isolator.', 'Switch off the AC breaker.', 'Switch off the battery breaker.', 'Prove dead with the meter.', 'Wear insulating gloves.'],
  },
  screen: { run: 'RUN', trip: 'TRIP' },
  signs: {
    shock: { head: 'WARNING', body: 'Risk of electric shock' },
    ppe: { head: 'MANDATORY', body: 'Wear insulating gloves and safety glasses' },
    isolate: { head: 'BEFORE SERVICING', body: 'Isolate the supply and prove dead' },
    exit: 'EMERGENCY EXIT',
    extinguisher: 'FIRE EXTINGUISHER',
    firstAid: 'FIRST AID',
  },
  board: {
    title: 'Hybrid system diagram',
    pv: 'PV modules',
    inverter: 'Inverter',
    battery: 'Battery',
    load: 'Loads',
    grid: 'Grid',
    dc: 'DC',
    ac: 'AC',
    exchange: 'Import / export',
  },
};
