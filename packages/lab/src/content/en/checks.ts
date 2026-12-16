/**
 * Understanding checks for each part (English). After “I understand”, Soly asks one question about that part.
 * Mirrors ../ar/checks.ts: same ids, same item, row and answer slot, same order.
 *
 * Bank rules:
 * - Each question is about one part (item), and its answer is written in a row of that part's card: row = index in rows (from 0).
 * - If a question needs something Soly has not explained, we add it to the card row first or drop the question.
 * - Three options of similar length, and the right option carries no reasoning (the reasoning is in why).
 * - Numbers are training examples, like the card numbers.
 */
export type Q = { id: string; item: string; q: string; o: string[]; a: number; why: string; row: number };

/** A question before its options are ordered: right = the correct option, wrong = two wrong options. */
type Raw = { id: string; item: string; row: number; q: string; right: string; wrong: [string, string]; why: string };

const raw: Raw[] = [
  // Inverters
  { id: 'hybrid-2', item: 'hybrid', row: 1, q: 'An inverter rated 6 kW, with the grid down, is running loads that add up to 7 kW. What happens?',
    right: 'An overload alarm, then it trips', wrong: ['The inverter gives 7 kW with no problem', 'The PV power rises to cover the gap'],
    why: 'With the grid down, the inverter supplies the loads from the battery and the PV array alone, and the rated power is the largest continuous load it can carry. 7 kW is more than 6 kW, so the inverter protects itself by tripping.' },
  { id: 'hybrid2-1', item: 'hybrid2', row: 1, q: 'We want to service the inverter while the sun is shining. What is the first step?',
    right: 'Turn the PV switch to OFF', wrong: ['Unplug the PV connectors under current', 'Open the inverter cover to see the wires'],
    why: 'The PV switch stops the current between the PV array and the inverter, so no arc forms when we disconnect the connectors afterwards. But the PV cables before the switch still carry high voltage as long as the sun is shining, so we never touch their bare ends, and we also isolate the battery and the grid before opening the device.' },
  { id: 'hybrid2-2', item: 'hybrid2', row: 6, q: 'Which place is NOT suitable for installing the inverter?',
    right: 'In direct sun', wrong: ['A well-ventilated room', 'A wall with space around it'],
    why: 'The rear fins carry the heat away, so we leave space around the inverter and never install it in a closed space or in direct sun.' },
  { id: 'offgrid-1', item: 'offgrid', row: 3, q: 'The sun has set, the battery is low, and the off-grid inverter is connected to a generator. What does it do?',
    right: 'Takes power from the generator and charges the battery', wrong: ['Stops, because it accepts no generator at all', 'Sends battery power into the generator'],
    why: 'The AC input of an off-grid inverter accepts the grid or a generator: it takes power from it by the priority set, charges the battery and passes power through to the loads.' },
  { id: 'offgrid-2', item: 'offgrid', row: 4, q: 'The battery is full and the PV array produces more than the loads use. What does the off-grid inverter do?',
    right: 'Cuts back the PV output', wrong: ['Exports the surplus to the grid', 'Charges the battery harder'],
    why: 'An off-grid inverter exports no power to the grid, so when the battery is full and the loads are low, it cuts back the PV output.' },
  { id: 'ongrid-1', item: 'ongrid', row: 3, q: 'The public grid goes down at midday while the sun is shining. What does the grid-tied inverter do?',
    right: 'Stops until the grid comes back', wrong: ['Supplies the house from the PV alone', 'Sends power into the grid lines'],
    why: 'Anti-islanding protection stops it within two seconds at most, so it does not send voltage into lines that line workers are working on.' },
  { id: 'ongrid-2', item: 'ongrid', row: 2, q: 'Why does the grid-tied inverter have two MPPT trackers?',
    right: 'Each tracker follows one string on its own', wrong: ['Each tracker charges a different battery', 'They double the inverter’s rated power'],
    why: 'Each MPPT tracker follows one PV string on its own, even if the two strings face different directions.' },
  { id: 'vfd-1', item: 'vfd', row: 7, q: 'The water level in the well drops while the sun is shining. What does the pump inverter do?',
    right: 'Stops the pump on the dry-run sensor signal', wrong: ['Raises the frequency to pull more water', 'Sends the power into the tank'],
    why: 'The dry-run sensor in the well stops the pump when the water drops, because running the pump without water damages it.' },
  { id: 'vfd-2', item: 'vfd', row: 5, q: 'A 7.5 kW pump runs on a solar pump inverter. Roughly what PV array size suits it?',
    right: 'About 10–11 kWp', wrong: ['About 5 kWp', 'About 30 kWp'],
    why: 'We make the PV power about 1.3 to 1.5 times the pump power, because the modules give less than their rating in heat and dust. 7.5 × 1.4 ≈ 10.5 kWp.' },
  { id: 'vfd-3', item: 'vfd', row: 0, q: 'A cloud passes and the sunlight gets weaker. What happens to a pump running on a solar pump inverter?',
    right: 'It turns slower and the frequency drops', wrong: ['It takes power from the battery', 'It turns at exactly the same speed'],
    why: 'A pump inverter works with no batteries: when the sunlight gets weaker, it lowers the frequency and the pump turns slower.' },
  // Batteries
  { id: 'lfp-1', item: 'lfp', row: 3, q: 'Our battery handles 100A, and we left the inverter’s discharge limit at 135A. What happens if we run loads close to 6 kW?',
    right: 'The BMS disconnects the battery', wrong: ['The battery gives 135A safely', 'The battery capacity rises for a while'],
    why: 'At a load close to 6 kW the inverter draws about 125A from the battery, which is more than 100A, so the BMS steps in and disconnects the battery to protect it. That is why we set the inverter’s limit below the battery’s limit, for example 90A.' },
  { id: 'lfp-2', item: 'lfp', row: 6, q: 'It is below zero on a winter day. When do we charge the LiFePO4 lithium battery?',
    right: 'After it warms above 0 °C', wrong: ['At once, at max current, to warm it faster', 'At once, as long as it charges from the grid'],
    why: 'We charge the battery only between 0 and 55 °C; charging lithium below zero damages the cells.' },
  { id: 'tubular-1', item: 'tubular', row: 0, q: 'How many 12V tubular batteries do we connect in series to reach 48 V?',
    right: 'Four', wrong: ['Two', 'Eight'],
    why: 'In series the voltages add up: 4 × 12 = 48 V.' },
  { id: 'tubular-2', item: 'tubular', row: 2, q: 'What is the right depth of discharge for the tubular battery in our example?',
    right: '50%', wrong: ['90%', '100%'],
    why: 'If we discharge a tubular battery deeper than 50%, its life shortens quickly.' },
  { id: 'bms-1', item: 'bms', row: 8, q: 'We set the inverter’s discharge limit to 90 A, and the BMS limit is 100 A. What is the BMS’s role here?',
    right: 'The last line of protection if the inverter fails', wrong: ['It always limits the current before the inverter', 'It has no job as long as the inverter is set'],
    why: 'The inverter settings act first, so the current stays under 100 A. The BMS keeps watching, and disconnects the battery only if the inverter settings fail.' },
  { id: 'bms-2', item: 'bms', row: 5, q: 'The battery is below zero on a winter morning, and the inverter wants to charge it. What does the BMS do?',
    right: 'Blocks charging until it is above 0 °C', wrong: ['Allows charging at max current', 'Charges slowly until the cells warm up'],
    why: 'Charging lithium cells below 0 °C damages them, so the BMS blocks it until they warm up.' },
  { id: 'bms-3', item: 'bms', row: 7, q: 'Why do we connect a CAN or RS485 communication cable between the BMS and the inverter?',
    right: 'So the inverter follows the charge and discharge limits', wrong: ['To carry the load current to the house', 'So the inverter charges each cell separately'],
    why: 'The communication cable carries information, not load current: the inverter reads the BMS limits and the state of charge from it and keeps to them.' },
  { id: 'bms-4', item: 'bms', row: 9, q: 'The BMS keeps disconnecting the battery, and a colleague suggests connecting the cells to the inverter directly without it. What is the right move?',
    right: 'Refuse and call a specialist technician', wrong: ['Agree, since the tripping is annoying', 'Agree for now and put it back later'],
    why: 'A trainee never bypasses the BMS, because it protects the cells from damage and fire. Repeated tripping means a fault that a specialist technician must check.' },
  // PV modules
  { id: 'pv-1', item: 'pv', row: 1, q: 'Why do we need a module’s Voc value?',
    right: 'To work out the max number of modules in a string', wrong: ['To work out the right battery capacity', 'To choose the inverter power in kilowatts'],
    why: 'Voc is the module voltage with no load, and in series the Voc values add up, so the total, after correcting for the cold, must not exceed the max voltage the inverter accepts.' },
  { id: 'pv-2', item: 'pv', row: 6, q: 'In which season does a module’s Voc rise?',
    right: 'In winter', wrong: ['In summer', 'It never changes'],
    why: 'Module voltage rises in the cold, so we design the string on the Voc of the coldest winter days.' },
  { id: 'pv-3', item: 'pv', row: 0, q: 'How can you tell a monocrystalline (mono) module just by looking at it?',
    right: 'Its cells are uniform black', wrong: ['Its cells are speckled blue', 'Its frame is wider than others'],
    why: 'Monocrystalline module cells are uniform black, while polycrystalline cells are speckled blue.' },
  { id: 'pv-4', item: 'pv', row: 8, q: 'A module’s Isc is 13.98 A, and the max series fuse rating on its label is 25 A. Which fuse do we choose to protect the string?',
    right: '25 A', wrong: ['16 A', '32 A'],
    why: 'The string fuse is between 1.5 and 2.4 × Isc, that is between 21 and 33.5 A, and no higher than the module’s max series fuse rating (25 A). So the 25 A fuse is the right one.' },
  { id: 'mc4-1', item: 'mc4', row: 3, q: 'How do we fit a PV connector on the end of a cable?',
    right: 'Crimp it with the special tool for its size', wrong: ['Crimp it hard with ordinary pliers', 'Solder it and wrap it with tape'],
    why: 'The special tool crimps the connector with the right pressure and shape, and a poor crimp heats up.' },
  { id: 'mc4-2', item: 'mc4', row: 4, q: 'We have a connector from one maker, and a similar-looking one from another maker. Do we join them?',
    right: 'No, both halves from the same maker', wrong: ['Yes, as long as they look alike', 'Yes, after wrapping them in insulating tape'],
    why: 'Mixing connectors from different makers can cause overheating or fire, so we join two halves from the same maker and of the same type.' },
  // Cables
  { id: 'dcCable-1', item: 'dcCable', row: 2, q: 'What makes a solar DC cable different from an ordinary cable?',
    right: 'Its sheath resists sunlight (UV)', wrong: ['It is cheaper than an ordinary cable', 'It needs no connectors at its ends'],
    why: 'A PV cable stays in the sun for years, so its insulation resists ultraviolet rays, while the insulation of an ordinary cable cracks.' },
  { id: 'dcCable-2', item: 'dcCable', row: 0, q: 'What do we base the DC cable cross-section on?',
    right: 'The current and the distance', wrong: ['The colour of the cable', 'The type of structure'],
    why: 'A cross-section suited to the current, the distance and the ambient temperature limits voltage drop and heating.' },
  { id: 'dcCable-3', item: 'dcCable', row: 8, q: 'Why is the battery cable much thicker than the PV cable?',
    right: 'The battery current is high', wrong: ['The battery voltage is very high', 'The battery cable stays in the sun'],
    why: 'The battery voltage is low (51.2 V), so the same power needs a much higher current, and high current needs thicker copper so the cable does not heat up.' },
  { id: 'acCable-1', item: 'acCable', row: 1, q: 'In an AC cable with IEC colours, what colour is the protective earth conductor?',
    right: 'Green-yellow', wrong: ['Red-black', 'Blue-white'],
    why: 'Under IEC, line is brown, neutral is blue and protective earth is green-yellow.' },
  { id: 'acCable-2', item: 'acCable', row: 1, q: 'With IEC colours, what colour is the neutral conductor?',
    right: 'Blue', wrong: ['Brown', 'Black'],
    why: 'Brown for line, blue for neutral and green-yellow for protective earth.' },
  { id: 'acCable-3', item: 'acCable', row: 2, q: 'In a three-phase cable with IEC colours, what colours are the three phases?',
    right: 'Brown, black and grey', wrong: ['Blue, brown and green', 'White, blue and yellow'],
    why: 'The three phases are brown, black and grey, neutral is blue and protective earth is green-yellow.' },
  // Mounting structure
  { id: 'galvanized-1', item: 'galvanized', row: 0, q: 'How is galvanized steel protected from rust?',
    right: 'A hot-dip galvanized zinc layer', wrong: ['A thin coat of ordinary paint', 'A wrap of black plastic'],
    why: 'The steel is dipped in molten zinc, forming a zinc layer that protects it from rust for many years.' },
  { id: 'galvanized-2', item: 'galvanized', row: 1, q: 'What must a galvanized steel structure 2–3 mm thick withstand?',
    right: 'Wind and module weight', wrong: ['The PV string voltage', 'The inverter’s heat'],
    why: 'The thickness, together with the profile shape and the spacing between supports, lets the structure carry the wind and the module weight.' },
  { id: 'meccano-1', item: 'meccano', row: 1, q: 'What do slotted angle structures need?',
    right: 'Bracing against the wind', wrong: ['Electrical insulation', 'Fan cooling'],
    why: 'Slotted angle is lighter, so it suits small structures and needs bracing against the wind.' },
  { id: 'meccano-2', item: 'meccano', row: 2, q: 'Slotted angle that is not galvanized. What happens to it over time?',
    right: 'It rusts quickly', wrong: ['It gets stronger', 'It becomes insulating'],
    why: 'If the angle is not galvanized, it rusts quickly.' },
  { id: 'clamps-1', item: 'clamps', row: 0, q: 'Where do we fit a mid clamp?',
    right: 'Between two neighbouring modules', wrong: ['At the end of the last row', 'Under the module, at the back'],
    why: 'A mid clamp holds two neighbouring modules together, while an end clamp holds the last module in the row.' },
  { id: 'clamps-2', item: 'clamps', row: 2, q: 'What must the clamp size suit?',
    right: 'The thickness of the module frame', wrong: ['The module power in watts', 'The cable length'],
    why: 'The clamp must suit the thickness of the module frame to hold it firmly, and we tighten it to the stated torque.' },
  // DC protection
  { id: 'spd-1', item: 'spd', row: 7, q: 'The indicator on the surge protective device (SPD) has turned red. What do we do?',
    right: 'Replace it or its cartridge', wrong: ['Leave it, it turns green by itself', 'Swap its wires and refit it'],
    why: 'Red means the device has absorbed a large surge and is used up, and it does not turn green again by itself. A specialist technician replaces it after opening the PV switch and the breaker.' },
  { id: 'spd-2', item: 'spd', row: 5, q: 'Why do we fit the SPD before the inverter input?',
    right: 'To divert the surge to earth before the inverter', wrong: ['To raise the PV voltage before the inverter', 'To measure the string current before the inverter'],
    why: 'The SPD diverts the sudden surge to earth before it reaches and damages the inverter.' },
  { id: 'dcBreaker-1', item: 'dcBreaker', row: 0, q: 'A PV string’s Voc on the coldest day is 500V. Which breaker do we choose for it?',
    right: 'A 1000V DC breaker', wrong: ['A 400V AC breaker', 'A 400V DC breaker'],
    why: 'We need a DC breaker with a rated voltage above the string Voc on the coldest day, and 1000V is above 500V. We never use an AC breaker on a DC circuit, because the arc does not go out in it.' },
  { id: 'dcBreaker-2', item: 'dcBreaker', row: 3, q: 'What happens if we reverse positive and negative on a polarized DC breaker?',
    right: 'It cannot put out the arc and may burn', wrong: ['It works completely normally', 'It trips faster than usual'],
    why: 'The + and − marks are printed above the poles, and if it is wired in reverse the breaker cannot put out the electric arc.' },
  { id: 'fuseHolder-2', item: 'fuseHolder', row: 1, q: 'What does a gPV fuse protect a PV string from?',
    right: 'Current flowing back from other strings', wrong: ['High air temperature', 'Dust on the modules'],
    why: 'A gPV fuse is made for PV, and it protects the string if current flows back into it from other strings.' },
  // AC protection and transfer
  { id: 'acBreaker-1', item: 'acBreaker', row: 0, q: 'What does an AC circuit breaker protect first of all?',
    right: 'The cable', wrong: ['The modules', 'The battery'],
    why: 'The breaker is chosen by the inverter output current and the cable cross-section, because the breaker protects the cable.' },
  { id: 'acBreaker-2', item: 'acBreaker', row: 2, q: 'What does a two-pole (2P) AC breaker disconnect?',
    right: 'Line and neutral together', wrong: ['Line only, without neutral', 'Earth only, without line'],
    why: 'A 2P breaker disconnects line and neutral together.' },
  { id: 'acBreaker-3', item: 'acBreaker', row: 4, q: 'A person touched a wire and current leaked through their body to earth. Which device disconnects the circuit to protect them?',
    right: 'A 30 mA RCD', wrong: ['A surge protective device (SPD)', 'The clamp meter'],
    why: 'A residual current device (RCD) trips if current leaks from the circuit to earth, and a sensitivity of 30 mA protects people from electric shock.' },
  { id: 'ats-1', item: 'ats', row: 0, q: 'What does an automatic transfer switch (ATS) do?',
    right: 'Moves the loads between two sources automatically', wrong: ['Protects the modules from lightning', 'Logs the house consumption for days'],
    why: 'An ATS moves the loads from the main source to the backup, such as the national grid and a generator, with no manual action.' },
  { id: 'ats-2', item: 'ats', row: 6, q: 'The main source has come back after an outage. When does the ATS move the loads back to it?',
    right: 'After the set return delay', wrong: ['Immediately, at the same moment', 'When the technician presses a button'],
    why: 'The ATS waits for the return delay to make sure the main source is stable, then moves the loads back to it.' },
  { id: 'changeover-1', item: 'changeover', row: 1, q: 'What is the off position O in the middle of the changeover switch for?',
    right: 'It stops both sources being connected together', wrong: ['It raises the load current', 'It charges the battery'],
    why: 'The handle can only reach either source by passing through the off position O, so the two sources can never be connected together.' },
  { id: 'changeover-2', item: 'changeover', row: 0, q: 'In the changeover switch’s manual mode, who moves the loads?',
    right: 'The technician, with the handle', wrong: ['The switch by itself', 'The inverter'],
    why: 'In automatic mode the switch moves the loads by itself; in manual mode the technician moves them with the handle.' },
  // Tools and meters
  { id: 'multimeter-1', item: 'multimeter', row: 0, q: 'Before connecting a PV string to the inverter, what do we measure with the multimeter?',
    right: 'The string Voc and polarity', wrong: ['Cable insulation resistance in megohms', 'Battery current while discharging'],
    why: 'We check that the string voltage is within the inverter’s limit and that positive and negative are in the right place before connecting. A qualified technician, or the trainee under their supervision, takes this measurement.' },
  { id: 'multimeter-2', item: 'multimeter', row: 3, q: 'When do we check continuity (the beeper) on a cable?',
    right: 'While it is isolated from power', wrong: ['While it carries full current', 'While the inverter runs the loads'],
    why: 'A continuity check is for cables and connections while they are isolated from power.' },
  { id: 'clampMeter-1', item: 'clampMeter', row: 2, q: 'We put positive and negative together inside the clamp meter’s jaw. What is the reading?',
    right: 'Close to zero', wrong: ['Twice the real current', 'The real current itself'],
    why: 'The current goes out in one conductor and comes back in the other by the same amount, so they cancel each other out inside the jaw.' },
  { id: 'powerAnalyzer-1', item: 'powerAnalyzer', row: 1, q: 'Why log a site’s consumption for days with a power analyzer?',
    right: 'To know the real loads', wrong: ['To charge the battery faster', 'To cool the inverter'],
    why: 'Logging for days shows the real loads before we design the system.' },
  { id: 'powerAnalyzer-2', item: 'powerAnalyzer', row: 2, q: 'What does a harmonics (THD) measurement reveal?',
    right: 'Waveform distortion', wrong: ['Module temperature', 'Battery life'],
    why: 'THD reveals waveform distortion that can cause overheating or faults.' },
  { id: 'megger-1', item: 'megger', row: 2, q: 'Before measuring a cable’s insulation resistance with an insulation resistance tester, what do we do first?',
    right: 'Disconnect the cable from the inverter and equipment', wrong: ['Run the inverter so the cable is loaded', 'Raise the test voltage to its top value'],
    why: 'We disconnect the cable and prove it is dead, because testing a live circuit is dangerous for the technician, and the high test voltage can damage the inverter and equipment.' },
  { id: 'megger-2', item: 'megger', row: 1, q: 'The insulation resistance tester gave a very low value. What does it mean?',
    right: 'There is leakage in the insulation', wrong: ['The insulation is excellent and sound', 'The cable is new and unused'],
    why: 'The higher the resistance, the better the insulation; a low value means leakage. The lowest acceptable value is usually 1 MΩ.' },
  { id: 'tools-1', item: 'tools', row: 4, q: 'A connection bolt in the electrical board is loose. What does it cause?',
    right: 'It heats up as current flows', wrong: ['It raises the inverter power', 'It causes no problem'],
    why: 'A loose bolt heats up, so we tighten it with a torque wrench to the torque the maker specifies.' },
];

/** Positions of the right answer: every nine questions put three in each slot, so the answers stay evenly spread. */
const SLOTS = [0, 2, 1, 1, 0, 2, 2, 1, 0];

export const checks: Q[] = raw.map((r, i) => {
  const a = SLOTS[i % SLOTS.length]!;
  const o = [...r.wrong];
  o.splice(a, 0, r.right);
  return { id: r.id, item: r.item, q: r.q, o, a, why: r.why, row: r.row };
});

/**
 * The fixed pre/post test: 8 questions, one per main part, in a fixed order
 * (hybrid inverter, lithium battery, PV module, DC breaker, SPD, DC cable, clamp meter, insulation resistance tester).
 */
export const form: string[] = ['hybrid-2', 'lfp-1', 'pv-1', 'dcBreaker-1', 'spd-1', 'dcCable-1', 'clampMeter-1', 'megger-1'];
