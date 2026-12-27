/**
 * Text for the live-readings screen at the programming station (English).
 * Units (kW, V, A, Hz) stay as printed on the equipment.
 */
export const live = {
  title: 'Live readings',
  ok: 'Normal operation',
  warn: 'Alarm: limit exceeded',
  trip: 'Protection trip',
  clip: 'Limiting, no trip',
  locked: 'Waiting for the station to unlock',
  outputOff: 'Inverter output off',
  timerNote: 'Trip in {s} s',
  leds: { run: 'Run', alarm: 'Alarm', com: 'Comm' },
  ch: {
    load: 'Load power',
    battI: 'Battery current',
    battV: 'Battery voltage',
    pv: 'PV power',
    gridV: 'Grid voltage',
    outF: 'Output frequency',
    irr: 'Solar irradiance',
    pvAvail: 'PV power available',
    pvOut: 'PV power drawn',
    clipped: 'Clipped power',
    dayLoss: 'Daily loss',
    gridI: 'Grid current',
    loadI: 'Load current',
    chgAc: 'Charge current (grid side)',
    chgDc: 'Battery charge current',
    freq: 'Frequency',
    timer: 'Time to trip',
    level: 'Protection level',
  },
};
