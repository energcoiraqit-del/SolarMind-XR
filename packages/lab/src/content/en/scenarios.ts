/**
 * Text for the "inverter settings" scenario and its five options (English).
 * Numbers and calculations live in src/sim (then data/scenarios.ts); this file holds text only.
 * All numbers are reasonable training examples, not the specs of any particular commercial device.
 * {n} is replaced by the level number. task = what Soly asks the trainee to do.
 * why.answer = index of the correct cause in why.options (from 0).
 * faults = other faults in the same scenario, each with its own code and "why?" question.
 */
/**
 * Safe work procedure on a real system. Added to every explanation whose fix means touching equipment or wiring.
 * The trainee never works on a live circuit, and all work is done under a qualified technician's supervision.
 */
const safeWork = 'On a real system we do not restart the inverter again and again before we know the cause. Any work on equipment or wiring is done by a qualified technician or under their supervision: we isolate every source (the PV array, the battery, and the grid or generator), lock off the breakers and hang a warning tag on them, wait the time printed on the inverter for its capacitors to discharge, and then prove with a meter that the voltage is zero.';

export const scenarioWords = {
  level: 'Level {n}',
  normal: 'Normal',
  /** Shared safe work procedure (isolate all sources, lock off, wait for capacitors to discharge, prove dead with a meter). */
  safeWork,
};

/**
 * The first scenario's options are shared by its three faults. Each option names the protection that acted first,
 * because more than one condition can be true at once (e.g. at 7.5 kW the load exceeds 6 kW and the current exceeds 100A),
 * but only one protection trips first, and the fault code on the screen shows which.
 */
const s1Options = [
  'The inverter’s overload protection acted first (load above 6 kW)',
  // (13/12/2026, demo panel #5) Without the words on the B01 screen (“BMS”, “disconnect”), so it cannot be solved by matching words.
  'The battery’s own internal protection acted first (battery current above its 100A limit)',
  'The discharge limit set in the inverter acted first (current above the setting)',
];

export const scenarios = {
  s1: {
    title: 'Battery discharge limit',
    context: 'Night time, with no grid and no PV. A 6 kW inverter whose battery port handles up to 135A, and a 51.2V battery with a BMS limit of 100A. A 6 kW load draws about 125A from the battery (training examples).',
    task: 'Try it: raise the load step by step and watch the battery current until it passes the set limit. Then set the discharge limit to 100A or more and try a 6 kW load. Finally, set the limit back to 90A and try a load of 7.5 kW or more.',
    controls: { lim: 'Max discharge current (setting)', load: 'Load' },
    rows: ['Battery current', 'Limit set in the inverter', 'Battery BMS limit', 'Load / inverter rating'],
    code: 'F01 Discharge limit exceeded',
    why: {
      options: s1Options,
      answer: 2,
      tip: 'Fault code F01 means the inverter stopped discharging because the battery current passed the limit set in it, and that is the right behaviour: the inverter protects the battery before the current reaches the BMS limit. The fix: reduce the loads, or raise the inverter’s discharge limit, as long as it stays below the battery BMS limit (100A), for example 90A, and does not exceed the continuous current the battery maker recommends, or the rating of the battery cable and its fuse.',
    },
    faults: {
      overload: {
        code: 'F02 Inverter overload',
        why: {
          options: s1Options,
          answer: 0,
          tip: 'Fault code F02 means the inverter’s overload protection tripped, even if the current was also above the set limit. The inverter runs 6 kW continuously and can carry a slightly larger load for a short time; the bigger the load, the faster it trips, because a heavy load heats its components. The fix: spread large loads over different times, or choose a larger inverter installed by a qualified technician. ' + safeWork,
        },
      },
      bms: {
        code: 'B01 BMS trip: discharge overcurrent',
        why: {
          options: s1Options,
          answer: 1,
          tip: 'The BMS is the battery’s own protection, and it disconnected the battery because its current passed 100A. The inverter’s discharge limit was set to 100A or more, so the inverter did not stop discharging before the current reached the battery’s limit, and a 6 kW load alone draws about 125A. The inverter stopped because the battery is its only source at night. The fix: set the inverter’s discharge limit below the BMS limit (for example 90A), so the inverter stops discharging by itself (F01) before the current reaches the battery’s limit, and reduce the loads. In this lab the BMS is set to act faster than the others (about one second); in real equipment the times vary by model, and we read them on the maker’s datasheet. ' + safeWork,
        },
      },
    },
  },
  s2: {
    title: 'PV power limit',
    context: 'A 12 kW inverter and a 10 kWp PV array at noon in an Iraqi summer. A module’s power is measured at standard test conditions (STC): 1000 W/m² and a cell temperature of 25 °C, not the air temperature. In summer the cells are much hotter, so the array gives about 80% of its rated power (training examples).',
    task: 'Try it: lower the max PV power setting and watch how much energy is lost.',
    controls: { lim: 'Max PV power (setting)', irr: 'Solar irradiance' },
    rows: ['PV power available', 'PV power actually drawn', 'Lost', 'Approximate daily loss'],
    code: 'PV power clipping',
    why: {
      options: [
        'The solar irradiance is too weak to give full power',
        'The max PV power setting is lower than the array gives now',
        'The inverter’s rated power is smaller than the PV array’s power',
      ],
      answer: 1,
      tip: 'The fix: raise the PV power setting to match the system design (10 kW). The daily loss is an estimate, worked out on a day with a fixed shape: with 1000 W/m² at noon it gives about 5.5 peak sun hours, close to Iraq’s yearly average; a clear summer day gives more. The hours drop with weaker irradiance.',
    },
  },
  s3: {
    title: 'Bypass overload',
    context: 'A 6 kW inverter: max grid current 50A, its charger gives the battery at most 80A from the grid, the battery BMS limit is 100A, and the 230V grid is available (training examples).',
    task: 'Try it: raise the battery charge current from the grid and watch the total.',
    controls: { chg: 'Battery charge current from the grid', load: 'House load' },
    rows: ['Load current', 'Charge current (grid side)', 'Total', 'Max bypass current', 'Actual battery charge current'],
    code: 'F03 Bypass overload',
    why: {
      options: [
        'The battery charge current exceeded the BMS limit (100A)',
        'Load current plus charge current exceeded the grid limit (50A)',
        'The public grid voltage dropped below the allowed limit',
      ],
      answer: 1,
      tip: 'The grid input carries the house load and the charge current together. The fix: lower the grid charge current, or charge at times of low load. Some inverters cut the charge current automatically to stay under the grid limit, and some trip as in this example, so we read the device manual.',
    },
    faults: {
      chgLimit: {
        code: 'Charging limited to 80A',
        why: {
          options: [
            'The setting is above the max current the inverter’s charger gives (80A)',
            'Load current plus charge current exceeded the grid limit (50A)',
            'The battery is full, so the inverter stopped charging it automatically',
          ],
          answer: 0,
          tip: 'The inverter’s charger gives no more than 80A however high we set it, so charging stays at 80A. We set the value within the charger’s capacity and below the battery’s limit.',
        },
      },
      bmsSetting: {
        code: 'Charge setting above the BMS limit',
        why: {
          options: [
            'The battery is full, so the inverter stopped charging it automatically',
            'Load current plus charge current exceeded the grid limit (50A)',
            'The charge setting equals or exceeds the battery BMS limit (100A)',
          ],
          answer: 2,
          tip: 'The charger stops at 80A, so the BMS did not trip this time, but the setting is wrong: if PV charging and grid charging add up, the current can pass 100A and the BMS disconnects the battery. Always set the charge limit below the battery’s limit, and at most about 0.5C (less than 100A for a 200Ah battery).',
        },
      },
    },
  },
  s4: {
    title: 'Frequency protection',
    context: 'The AC input of the hybrid inverter is connected to the public grid, and its frequency is unstable. Normal frequency is 50 Hz. These limits are an example for the grid input; a generator input is usually set to wider limits, because generator frequency varies more.',
    task: 'Try it: lower the frequency to 48 Hz and then to 47 Hz, and compare the trip times.',
    controls: { f: 'Frequency' },
    rows: ['Frequency', 'Level'],
    limits: [['Level 1', '< 49 or > 51', '2 s'], ['Level 2', '< 47.5 or > 52', '0.5 s'], ['Level 3', '< 46 or > 53', '0.1 s']],
    code: 'F04 Frequency out of range L{n}',
    why: {
      options: [
        'The frequency stayed out of range longer than the delay time',
        'The load exceeded the inverter’s rated power',
        'The battery voltage dropped below the cut-off voltage',
      ],
      answer: 0,
      tip: 'The further the frequency drifts, the faster the trip, and if the frequency comes back before the delay time ends, there is no trip. The trip protects the house appliances: the hybrid inverter disconnects the grid or generator input and keeps supplying the house from the battery, then reconnects after the frequency has been stable for a while.',
    },
  },
  s5: {
    title: 'Voltage protection',
    context: 'The AC input of the hybrid inverter is connected to the public grid or a generator, and its voltage varies. Normal voltage is 230V.',
    task: 'Try it: raise the voltage above 253V and then above 265V, and compare the trip times.',
    controls: { u: 'Voltage' },
    rows: ['Voltage', 'Level'],
    limits: [['Level 1', '< 195 or > 253', '2 s'], ['Level 2', '< 180 or > 265', '0.2 s']],
    code: 'F05 Voltage out of range L{n}',
    why: {
      options: [
        'The battery is weak and can no longer supply the loads',
        'Stronger sunlight on the panels raised their voltage',
        'The voltage stayed out of range longer than the delay time',
      ],
      answer: 2,
      tip: 'The trip protects the house appliances: the hybrid inverter disconnects the grid or generator input and keeps supplying the house from the battery, then reconnects after the voltage has been normal and stable for a while.',
    },
  },
};
