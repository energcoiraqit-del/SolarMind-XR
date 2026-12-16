/**
 * Text for the parts in the lab (English). Every value here is an example until the real cards are approved.
 * Each row: [spec name, value on the card, tutor explanation].
 * Mirrors ../ar/items.ts: same ids, same rows in the same order, same numbers and units.
 * Terms follow docs/GLOSSARY.md.
 */
import { checks } from './checks';

export { checks, form, type Q } from './checks';

export const items = {
  hybrid: {
    name: 'Hybrid inverter',
    rows: [
      ['Type', 'Hybrid', 'Works with the PV array, the battery and the public grid or a generator, and picks the power source by the priority we set. It can export surplus power to the public grid if the grid operator allows it; otherwise we set an export limit or “zero export”. We never export to a generator, because power flowing back into it damages it.'],
      ['Rated power', '6 kW', 'The largest load the inverter can run continuously from the battery and the PV array when the grid is down (max apparent power 6.6 kVA). If the loads go above it, an overload alarm appears and the inverter trips a few seconds later to protect itself; the bigger the load, the faster the trip. When the grid is present, the inverter passes the loads straight through from it (bypass) up to the max grid current.'],
      ['Battery voltage', '40 – 60 V', 'The battery voltage range the inverter accepts, so it suits 48 V lithium or lead-acid batteries.'],
      ['Battery charge/discharge current', '135 A', 'The highest current the inverter’s battery port can carry. At the full 6 kW load the inverter draws about 125 A from the battery. So in the settings we set the discharge limit and the charge current below the battery BMS limit (100 A for our battery), for example 90 A. This is the topic of the first scenario.'],
      ['Max PV voltage', '550 V', 'The sum of the Voc of the modules in a string must not exceed this number on the coldest morning of the year, because Voc rises in the cold. So we correct the Voc on the module label with the temperature coefficient before adding it up.'],
      ['MPPT range', '90 – 450 V', 'The maximum power point tracker works within this range, so we design the string so that its operating voltage Vmp stays inside it in the summer heat (when it drops) and in the winter cold (when it rises).'],
      ['PV inputs', '2 × 32 A', 'Two independent inputs (MPPT), each with a max short-circuit current (Isc) of 32 A. We check that the Isc of the string or strings connected to each input does not exceed it.'],
      ['Max grid current', '50 A', 'The highest current the inverter draws from the public grid for the loads and battery charging together. If we exceed it, the inverter trips. This is the topic of the third scenario.'],
      ['Temperature', 'Derating above 45 °C', 'If the room temperature goes above about 45 °C, the inverter reduces its power to protect itself, so in an Iraqi summer it may give less than 6 kW. That is why we install it in a shaded, well-ventilated place.'],
    ],
  },
  hybrid2: {
    name: 'Hybrid inverter (second model)',
    rows: [
      ['Type', 'Hybrid · 6 kW', 'Another hybrid inverter model with the same power, so we learn that devices differ in looks but are alike in function and in how we set them up.'],
      ['PV switch', 'On the left side', 'A rotary switch that isolates the PV (DC) power from the inverter. We turn it to OFF before any maintenance. But the PV cables before the switch stay live as long as the sun is shining. Try turning it by tapping it.'],
      ['Power button', 'ON/OFF', 'Turns the inverter on and off; its ring lights up blue when it is on. Tap it to see.'],
      ['Display buttons', 'Up · Down · Esc · Enter', 'We use them to move through the settings menus: the arrows to move, Enter to confirm and Esc to go back.'],
      ['Cable entries', 'At the bottom', 'Sealed cable glands for the battery, grid, load and communication cables, which keep dust and water out.'],
      ['PV connectors', '4 PV connectors', 'Two pairs for two PV strings, with a + or − mark next to each connector. We match polarity by the mark, not by colour, and we never disconnect the connectors while current is flowing.'],
      ['Cooling', 'Rear fins', 'Metal fins on the back of the device carry the heat away, so we leave space around it and never install it in a closed space or in direct sun.'],
    ],
  },
  offgrid: {
    name: 'Off-grid inverter',
    rows: [
      ['Type', 'Off-grid (no export)', 'Runs from the PV array and the battery. We can connect the public grid or a generator to it, but it never sends any power back to them.'],
      ['Rated power', '5 kW', 'The largest continuous load it can run.'],
      ['Battery voltage', '48 V', 'Must match the battery voltage.'],
      ['AC input', 'Grid or generator', 'It takes power from this input by the priority we set, for example when the battery is low or there is no sun: it charges the battery and passes power straight through to the loads (bypass).'],
      ['Export', 'No export', 'It sends no power to the grid. When the battery is full and the loads are low, it cuts back the PV output.'],
      ['Max charge current', '80 A', 'The highest current it charges the battery with from the PV array and the grid together. We set the charge current below what the battery can take, and much lower for a tubular battery (about 20 A for a 200 Ah bank).'],
      ['PV charging', 'Built-in MPPT tracker', 'Inside it is an MPPT charge controller that takes the most power available from the PV array to charge the battery and supply the loads.'],
      ['Terminals', 'PV · BAT · AC IN · AC OUT', 'Four groups: PV input (+ and −), battery (+ and −), AC input from the grid or generator, and AC output to the house loads. We match each cable to the mark on its terminal, and only a qualified technician opens the cover, after isolating the PV array, the battery and the AC input.'],
    ],
  },
  ongrid: {
    name: 'Grid-tied (on-grid) inverter',
    rows: [
      ['Type', 'Grid-tied', 'Converts the PV power to supply the house, and exports the surplus to the grid if the grid operator allows it. It does not work with a battery, and it needs the grid to be present to run.'],
      ['Rated power', '10 kW · 400 V', 'The most power it puts out. This is a three-phase 400 V inverter, so it shares the power across the three phases (about 14.4 A per phase).'],
      ['Number of MPPT trackers', '2', 'Each MPPT tracker follows one PV string on its own, even if the strings face different directions.'],
      ['Islanding protection', 'Anti-islanding', 'If the public grid goes down, the inverter stops within two seconds at most, so it does not send voltage into grid lines while line workers are working on them. That is why it gives the house no power during an outage.'],
      ['Frequency and voltage limits', 'Per grid code', 'It trips if the grid voltage or frequency goes outside the limits allowed by the grid code we choose in the inverter settings. We try out the same idea on the hybrid inverter in scenarios four and five.'],
      ['With a generator', 'Never run on one', 'Never run a grid-tied inverter on a generator: it sees the generator as a grid and sends PV power into it, and power flowing back damages the generator.'],
      ['Terminals', 'DC · PV1 · PV2 · AC', 'At the bottom: a DC switch that isolates the PV array, two inputs for two strings (+ and −), and a three-phase AC output. There is no battery port. The PV cables before the DC switch stay live as long as the sun is shining.'],
    ],
  },
  vfd: {
    name: 'Solar pump inverter (solar VFD)',
    rows: [
      ['Function', 'Runs a pump', 'Converts the direct current (DC) from the PV array into alternating current (AC) at a variable frequency that drives the pump motor directly, with no batteries. When the sunlight is strong it raises the frequency and the pump turns faster; when it is weak it lowers the frequency and the pump turns slower.'],
      ['MPPT tracker', 'Built in', 'Follows the PV array’s maximum power point all day, taking the most power available and setting the pump speed to match.'],
      ['Power (example)', '7.5 kW · 10 hp', 'The power of the pump motor it drives in our example. We choose a pump inverter rated at the motor power or more.'],
      ['Output (example)', '3 phases · 380–400 V', 'It feeds the motor three phases (U, V, W) at 380–400 V, with a frequency that changes with the sun up to 50 Hz.'],
      ['PV voltage (example)', '350–750 V DC', 'The MPPT tracker works within this range. The string Voc on the coldest morning must stay below the max DC voltage on the inverter rating label, because Voc rises in the cold.'],
      ['PV array size (example)', 'About 10–11 kWp', 'We make the PV power about 1.3 to 1.5 times the pump power, because the modules give less than their rating in heat and dust and in the morning and evening. For a 7.5 kW pump we need about 10–11 kWp.'],
      ['AC input (optional)', 'Grid or generator', 'Some devices accept the grid or a generator as a backup, to run the pump at night or in cloudy weather. We follow the maker’s wiring diagram for this connection.'],
      ['Protections', 'Dry-run · float · current · voltage', 'The dry-run sensor in the well stops the pump if the water level drops, because running without water damages it. The tank float switch stops it when the tank is full. The inverter also trips on overcurrent or overvoltage.'],
      ['Difference from a house inverter', 'No battery · variable frequency', 'A house inverter gives the loads 230 V at a fixed 50 Hz and usually works with a battery or the grid. A pump inverter needs no battery, changes frequency and speed with the sun, and is designed for the pump motor alone.'],
      ['In Iraq', 'Shade · ventilation · dust', 'It reduces its power in extreme heat to protect itself, so we install it in the shade in a well-ventilated place and protect it from dust. We also clean the dust off the modules, because it lowers their output.'],
      ['Safety', 'Full isolation before opening', 'The PV (DC) side stays at high voltage as long as the sun is shining. Before opening the device, a qualified technician opens the DC isolator and the AC input, and waits the time printed on the device for the capacitors to discharge.'],
    ],
  },
  lfp: {
    name: 'LiFePO4 lithium battery',
    rows: [
      ['Nominal voltage', '51.2 V', '16 cells × 3.2 V, which is what we call a 48 V battery.'],
      ['Capacity', '200 Ah', 'The amount of charge. We multiply it by the voltage to get the energy.'],
      ['Energy', '10.24 kWh', 'Energy = voltage × capacity: 51.2 × 200 = 10240 Wh. In practice we use about 90% of it, and a small part is lost in the inverter.'],
      ['Charge and discharge current', '100 A', 'The highest continuous current the battery management system (BMS) allows. If the current goes above it, the BMS disconnects the battery to protect it, so we set the discharge limit and the charge current in the inverter below it, for example 90 A. This is the topic of the first scenario.'],
      ['Charge voltage', '56.8 V / 54 V', 'The highest voltage we charge the battery to is 56.8 V (absorption voltage); once it is full, charging holds at 54 V (float voltage). We set both in the inverter settings. These are example numbers: we take the correct values from the battery maker’s datasheet and never exceed them.'],
      ['Cut-off voltage', '43.5 V', 'If the voltage drops to this level, the BMS stops discharging to protect the cells from deep discharge. So we set the inverter’s shutdown voltage a little above it: the inverter stops first and the BMS stays the last line of protection.'],
      ['Charging temperature', '0 – 55 °C', 'We charge the battery only between 0 and 55 °C. Below zero, charging damages the cells, so we wait until they warm above 0 °C. Above 55 °C the BMS stops charging. In an Iraqi summer we keep the battery in a shaded, well-ventilated place, because high heat shortens its life. Discharging works from −10 °C.'],
      ['Ingress protection', 'IP21', 'For indoor installation only, away from water and dust.'],
      ['Types and sizes', 'Rack · wall · 12.8 V', 'They include a 48 V 100 Ah rack module that we can add to in parallel, a 48 V 200 Ah wall-mounted unit like our battery, and a 12.8 V 100 Ah battery (4 cells) for small systems. We always match the battery voltage to the inverter voltage.'],
    ],
  },
  tubular: {
    name: 'Tubular battery',
    rows: [
      ['Voltage', '12 V', 'We connect four of them in series to reach 48 V.'],
      ['Capacity', '200 Ah C10', 'C10 means the capacity when the battery is discharged over 10 hours; a faster discharge gives less capacity.'],
      ['Depth of discharge', '50%', 'If we discharge it deeper than that, its life shortens quickly, unlike a lithium battery.'],
      ['Maintenance', 'Distilled water', 'We check the electrolyte level regularly, more often in summer because the heat evaporates it faster, and we top up with distilled water only.'],
      ['Safety', 'Ventilation · goggles · gloves', 'The battery gives off hydrogen gas while charging, which is explosive, and it contains acid that burns skin and eyes. So we work in a well-ventilated place away from flames and sparks, wear goggles and gloves, and work under a specialist technician’s supervision.'],
      ['Charge settings', 'About 20 A', 'It has its own charge settings that differ from a lithium battery: we choose the battery type in the inverter, set the charge current to about one tenth of the capacity (about 20 A for a 200 Ah bank), and take the correct charge voltages from the maker’s datasheet.'],
      ['Tubular plates', 'Tubes, not flat plates', 'Its positive plate is lead spines inside tubes of perforated fabric that hold the active material so it does not shed, so it lasts more charge and discharge cycles than a flat-plate car battery. We never use a car battery in a solar system.'],
    ],
  },
  bms: {
    name: 'Battery management system (BMS)',
    rows: [
      ['Function', 'Cell protection', 'An electronic board inside the lithium battery that watches its sixteen cells all the time, and allows, limits or stops charging and discharging to protect the cells from damage and fire.'],
      ['What it measures', 'Voltage · current · temperature', 'It measures each cell’s voltage on its own through thin sense wires, the battery current in and out, and the cell temperature with temperature sensors. By counting the current it estimates the remaining state of charge (SOC) and shows it to us.'],
      ['Disconnect device', 'MOSFET or contactor', 'It switches the current with electronic switches (MOSFET transistors): one switch for charging and one for discharging, so it can stop charging and still allow discharging. In large batteries it opens a contactor.'],
      ['Cell voltage limits', 'About 2.7 – 3.65 V', 'If any cell rises above about 3.65 V it stops charging, and if any cell drops below about 2.7 V it stops discharging. These are example numbers; the correct limits are on the maker’s datasheet.'],
      ['Current limits', '100 A', 'The max continuous charge or discharge current of our battery is 100 A. If the current goes above it, the BMS disconnects after a short delay, and on a short circuit it disconnects at once, within a small fraction of a second.'],
      ['Temperature limits', 'Charge 0 – 55 °C', 'It blocks charging below 0 °C because that damages the cells, and stops it above about 55 °C. It allows discharging from −10 °C, and also stops it if the cells get too hot.'],
      ['Cell balancing', 'Passive or active', 'The cells do not all fill up at the same time, so it balances them. Passive balancing burns off the extra charge of the highest-voltage cell as heat in small resistors; active balancing moves it from the highest cell to the lowest, so it is faster and wastes no energy.'],
      ['Link to the inverter', 'CAN or RS485', 'We connect a communication cable between the BMS and the inverter and choose the correct battery type in the inverter, so the inverter reads the charge and discharge limits and the state of charge and follows them. The communication type must match on both devices.'],
      ['Last line of protection', 'Inverter first', 'The BMS is the last line of protection, so the inverter settings must act before it: the inverter’s discharge limit of 90 A is below the BMS limit (100 A), and the charge voltage of 56.8 V then 54 V is within its limits. If the BMS keeps tripping, the inverter settings are wrong.'],
      ['Safety', 'Never bypass it', 'A trainee never bypasses the BMS, never connects the cells to the inverter or charger directly without it, and never opens the battery cover. If it keeps tripping, we call a specialist technician to find the cause.'],
    ],
  },
  pv: {
    name: 'PV module (solar panel)',
    note: 'Example values; we take the real values from the module label',
    rows: [
      ['Cell type', 'Monocrystalline (mono)', 'Uniform black cells. They have the highest efficiency and are the most used in new projects today, many of them PERC or TOPCon. Polycrystalline (poly) cells are speckled blue with lower efficiency, and we see them in older systems.'],
      ['Voc open-circuit voltage', '49.9 V', 'The module voltage with no load at standard test conditions; it rises in the cold. When modules are connected in series their Voc values add up, so we use it, after correcting it for temperature, to work out the max number of modules in a string.'],
      ['Isc short-circuit current', '13.98 A', 'The module current if its terminals are shorted at standard test conditions. The current can go above it in strong irradiance, so we size cables and fuses at 1.25 × Isc at least, and the string protection fuse between 1.5 and 2.4 × Isc.'],
      ['Vmp maximum power voltage', '41.9 V', 'The voltage at maximum power. The string voltage must stay within the MPPT tracker’s range in summer and winter, because it drops with heat.'],
      ['Imp maximum power current', '13.13 A', 'The current at maximum power. Vmp times Imp gives the power: 41.9 × 13.13 ≈ 550 W.'],
      ['Power Pmax', '550 W', 'The module power at standard test conditions (STC): irradiance 1000 W/m² and a cell temperature of 25 °C, not the air temperature. On a roof in an Iraqi summer the cells heat up to about 70 °C, so the real power drops by about 15–20%, and dust adds to the loss if we do not clean the modules.'],
      ['Temperature coefficient', '−0.35 %/°C', 'How much the voltage or power changes for each degree Celsius of cell temperature, written like −0.3 %/°C. The minus sign means voltage and power drop as it gets hotter, so the power drops in summer and Voc rises in winter. The current rises only very slightly with heat.'],
      ['Max system voltage', '1500 V DC', 'The highest voltage the module insulation can withstand. The string voltage on the coldest morning must not exceed it, nor the max voltage the inverter accepts, which is much lower in home inverters.'],
      ['Max series fuse rating', '25 A', 'The largest fuse allowed to protect the module. We choose the string fuse between 1.5 and 2.4 × Isc and no higher than this number; in our example it falls between 21 and 25 A, so 25 A.'],
      ['Half-cut cells', '144 half cells', 'Each cell is cut in half (half-cut), so the module looks like two halves with a line in the middle. A half cell carries half the current, so heat and losses go down, and partial shade affects the module less.'],
      ['Bifacial', 'Single-sided in our example', 'A bifacial module has glass on both sides, so it also catches light reflected from the ground on its back and gives extra energy. The gain is larger over light-coloured ground and with a high mounting.'],
    ],
  },
  mc4: {
    name: 'PV connector',
    rows: [
      ['Rated voltage', '1500 V DC', 'Must be higher than the string voltage.'],
      ['Rated current', '30 A', 'Must be higher than the string Isc.'],
      ['Ingress protection', 'IP68', 'Water- and dust-tight.'],
      ['Cable cross-section', '4–6 mm²', 'Must match the cable cross-section, and is crimped with the special tool, not ordinary pliers, because a poor crimp heats up.'],
      ['Compatibility', 'Same maker', 'We join the two halves (male and female) from the same maker and of the same type: mixing connectors from different makers can cause overheating or fire.'],
    ],
  },
  dcCable: {
    name: 'Solar DC cable',
    rows: [
      ['Cross-section', '4–6 mm²', 'For PV string cables. It is chosen by the current, the distance and the ambient temperature: a cable on a hot roof in an Iraqi summer carries less current, so we choose a cross-section big enough to limit voltage drop and heating.'],
      ['Voltage', '1500 V DC', 'Double insulation: an inner insulation around the copper and an outer sheath over it, which together withstand the PV string voltage.'],
      ['Sun resistance', 'UV', 'Its outer sheath resists ultraviolet (UV) rays, ozone and water for many years on the roof, while the insulation of an ordinary cable cracks in the sun.'],
      ['Operating temperature', '90 °C', 'And it withstands up to 120 °C for a limited time. This is the special PV cable (standard EN 50618 or IEC 62930, code H1Z2Z2-K), and we never replace it with an ordinary cable.'],
      ['Copper', 'Tinned', 'Each strand is coated with a thin layer of tin that keeps out air and moisture, so it does not oxidize. Untinned copper darkens with heat and moisture, so the terminal resistance rises and it heats up.'],
      ['Flexibility', 'Class 5', 'The conductor is many very fine copper strands (fine-stranded), so the cable is flexible and takes bending and vibration without its strands breaking.'],
      ['Colours', 'Red + / black −', 'Red for positive and black for negative. Some cables are all black with a marking, so the qualified technician checks polarity with a meter before connecting.'],
      ['Battery cable', '25–50 mm²', 'A very flexible cable with fine strands, with a crimp lug fitted at its end using the crimper for that cross-section, and kept as short as possible.'],
      ['Why is it thicker?', 'High current', 'The battery voltage is low (51.2 V), so the same power needs a much higher current: 5 kW from the battery means about 98 A, while from a 400 V PV array it is only about 12.5 A. High current needs thicker copper so the cable does not heat up.'],
    ],
  },
  acCable: {
    name: 'AC cable',
    rows: [
      ['Cross-section', '6 mm²', 'Chosen by the inverter output current, the length of the run and the ambient temperature. In Iraqi heat (50 °C) a cable carries less current: a 6 mm² PVC cable then carries only about 29 A, which is less than a 32 A breaker. So we choose insulation rated for higher temperature (XLPE 90 °C) or a bigger cross-section, so that the cable’s current rating after derating stays above the breaker rating.'],
      ['Colours', 'Brown / blue / green-yellow', 'Brown for line, blue for neutral and green-yellow for protective earth (per IEC). We never use green-yellow for anything else. In older buildings we may find other colours (red for line and black for neutral), so we never rely on colour alone and always check with a meter.'],
      ['Three-phase', 'Brown / black / grey', 'The three phases: brown L1, black L2 and grey L3, plus blue for neutral N and green-yellow for protective earth PE (per IEC).'],
      ['Material', 'Copper', 'Copper conducts better than aluminium, so it heats up less at the same cross-section. Aluminium is lighter and cheaper, but it needs about 1.6 times the cross-section and special terminals, and is never joined directly to copper.'],
      ['Insulation', 'PVC or XLPE', 'PVC insulation is rated up to 70 °C and XLPE up to 90 °C, so XLPE loses less of its current rating in the heat than PVC.'],
      ['Cross-sections', '1.5–120 mm²', 'Examples: 1.5 for lighting, 2.5 for socket outlets, 6 for a home inverter output, 16–25 for a house main supply, and larger sizes for building supplies. The choice depends on current, distance and temperature.'],
    ],
  },
  tools: {
    name: 'Hand tools',
    rows: [
      ['PV connector crimper', 'Special tool', 'A correct crimp prevents overheating and fire in the connector.'],
      ['PV connector spanner', 'Unlocking tool', 'Opens PV connectors without breaking their locks.'],
      ['Insulated screwdrivers', '1000 V', 'An extra layer of protection if voltage is left on a part we did not expect. It does not make working on a live circuit safe: we isolate the power first and prove with a meter that there is no voltage. And the PV cables stay live as long as the sun is shining.'],
      ['Wire stripper', 'By cross-section', 'Removes the insulation without nicking the copper.'],
      ['Torque wrench', 'N·m', 'Tightens bolts to the torque the maker specifies: a loose bolt heats up, and overtightening breaks the terminal or strips the thread.'],
      ['Cable tray', 'Galvanized metal', 'A perforated or ladder-type metal tray that carries the cables, keeps them tidy and protects them from damage. We bond a metal tray to earth.'],
      ['Distribution board', 'Breakers and busbars', 'An enclosure that holds the circuit breakers and the neutral and earth bars, and feeds the circuits out to the loads. Only a qualified technician opens it, after isolating the power.'],
    ],
  },
  galvanized: {
    name: 'Galvanized steel',
    rows: [
      ['Treatment', 'Hot-dip galvanized', 'The steel is dipped in molten zinc, forming a zinc layer that protects it from rust for many years.'],
      ['Thickness', '2–3 mm', 'The thickness, together with the profile shape and the spacing between supports, sets how much wind and module weight the structure can carry. We follow the designer’s calculation or the maker’s instructions.'],
      ['Use', 'Structures and roofs', 'A strong, long-lasting and common choice for structures. If we cut or drill it after galvanizing, we paint the cut with zinc-rich paint.'],
    ],
  },
  meccano: {
    name: 'Slotted angle',
    rows: [
      ['Shape', 'Slotted', 'Easy to assemble and adjust. We use lock washers and re-check the bolts regularly, because wind vibration loosens them.'],
      ['Weight and strength', 'Lighter', 'Lighter and weaker than a heavy galvanized structure, so it suits small structures and needs bracing against the wind.'],
      ['Rust', 'Depends on the coating', 'If it is not galvanized, it rusts quickly.'],
    ],
  },
  clamps: {
    name: 'Module clamps',
    rows: [
      ['Mid clamp', 'Between two modules', 'Holds two neighbouring modules together.'],
      ['End clamp', 'At the end of the row', 'Holds the last module in the row.'],
      ['Size', 'To suit the module frame', 'Must suit the thickness of the module frame. We place the clamps where the module maker specifies and tighten them to the stated torque; otherwise the glass may crack or the module may blow away in the wind.'],
    ],
  },
  spd: {
    name: 'Surge protective device (SPD)',
    rows: [
      ['Type', 'Type 2', 'Protects against sudden voltage surges, caused for example by nearby lightning and by switching. If the building has a lightning protection system and the modules are close to it, we need a Type 1 or a combined Type 1+2 device, and the engineer decides this.'],
      ['Uc', '1000 V DC', 'Max continuous operating voltage. It must be higher than the string Voc in the cold.'],
      ['Up', '≤ 4 kV', 'The voltage protection level: the highest voltage the device lets through to the inverter during a surge. It must be lower than what the inverter can withstand.'],
      ['In / Imax', '20 / 40 kA', 'In is the nominal discharge current it can handle many times, and Imax is the max discharge current it can handle once in a large surge.'],
      ['For PV', 'PV · DC', 'On the PV side we use an SPD designed for the direct current from the PV array (PV type), and never an AC SPD in its place, because it can burn out. The AC side gets a separate device in the distribution board.'],
      ['Location', 'Before the inverter', 'We fit it on the PV cables before the inverter input, so it diverts the surge to earth before it reaches and damages the inverter. If the run between the modules and the inverter is long (more than about 10 m), we add a second device near the modules.'],
      ['Earthing', 'To the main earthing terminal', 'We connect its earth terminal with a short, straight green-yellow conductor (6 mm² at least) to the system’s own main earthing terminal, not to a separate rod. Without good earthing it cannot protect anything.'],
      ['Indicator', 'Green / red', 'Green means it is ready. Red means it has absorbed a large surge and is used up; it does not turn green again by itself, so we replace it or its cartridge. A specialist technician replaces it, only after opening the PV switch and the breaker.'],
    ],
  },
  dcBreaker: {
    name: 'DC circuit breaker',
    rows: [
      ['Rated voltage', '1000 V DC', 'Must be higher than the string Voc on the coldest day. We never use an AC breaker on a DC circuit: alternating current passes through zero a hundred times a second, so the arc goes out by itself, but direct current never passes through zero, so the arc stays and the breaker can burn.'],
      ['Rated current In', '20 A', 'If we use it to protect the string against overcurrent, we choose it between 1.5 and 2.4 times the module Isc, and no higher than the max fuse the module maker allows, so for this purpose a 20 A breaker suits a module with an Isc of up to about 13 A. With the module shown in the lab (Isc 13.98 A) it serves only as an isolator for maintenance, because 20 A is above 1.25 × Isc (about 17.5 A), and overcurrent protection comes from a 25 A gPV fuse. In a system with one or two strings the breaker usually serves as an isolator for maintenance.'],
      ['Number of poles', '4P', 'We connect the poles in series as shown in the diagram printed on it, two poles for positive and two for negative, so breaking the high voltage is shared across more than one point.'],
      ['Polarity', '+ / −', 'The positive and negative marks are printed above the poles. If it is wired in reverse, the breaker cannot put out the arc and may burn. That is why, with more than one string or with a battery, we prefer a non-polarized breaker (works in both directions), because fault current can flow the opposite way.'],
      ['Breaking capacity Icu', '6 kA', 'The largest fault current it can break safely at its rated voltage.'],
      ['Instantaneous trip Ii', '10 × In', 'If the current reaches ten times the rated current (200 A), the breaker trips at once. This helps with a battery, which can give a large short-circuit current; a PV string’s short-circuit current is only close to Isc.'],
      ['Standard', 'IEC 60947-2', 'The international standard for industrial circuit breakers. We check that the breaker carries a DC voltage rating (such as 1000 V DC or the ⎓ symbol), not just the standard number.'],
    ],
  },
  fuseHolder: {
    name: 'Fuse holder',
    rows: [
      ['Voltage', '1000 V DC', 'Suits the PV string voltage.'],
      ['Fuse', '25 A gPV', 'A PV fuse that protects the string if current flows back into it from other strings. We choose it between 1.5 and 2.4 times the module Isc, and no higher than the max fuse the module maker allows, and fit one on positive and one on negative. So for the module shown in the lab (Isc 13.98 A, max series fuse rating 25 A) we need at least 21 A (1.5 × 13.98) and at most 25 A, so we choose 25 A.'],
      ['Size', '10×38 mm', 'The fuse size must match the holder size.'],
      ['When we need it', '3 strings or more', 'Usually when three or more strings are connected in parallel, because the reverse current from the other strings can exceed what the module can carry.'],
      ['Warning', 'Never open under load', 'We never open the fuse holder while current is flowing. We open the breaker or the PV switch first, because opening it draws a dangerous DC arc.'],
    ],
  },
  acBreaker: {
    name: 'AC circuit breaker (MCB)',
    rows: [
      ['Rated current', '32 A', 'Chosen by the inverter output current and the cable cross-section, because the breaker protects the cable.'],
      ['Trip curve', 'C', 'A C curve rides through the brief inrush current of loads such as motors.'],
      ['Number of poles', '2P', 'Disconnects line and neutral together.'],
      ['Breaking capacity', '6 kA', 'The largest short-circuit current it can break safely.'],
      ['Earth leakage protection', 'RCD 30 mA', 'A residual current device (RCD) trips if current leaks from the circuit to earth, protecting people from electric shock; for protecting people its sensitivity is 30 mA. We fit it on the inverter output circuit, and its type (A or B) is the one the inverter maker requires.'],
    ],
  },
  ats: {
    name: 'Automatic transfer switch (ATS)',
    rows: [
      ['Function', 'Automatic transfer', 'Moves the loads automatically between the main source (Normal) and the backup source (Backup), such as the national grid and a generator, according to each source’s voltage.'],
      ['Rated current', 'Up to 63 A', 'We choose a value above the max load current.'],
      ['Operating voltage', 'AC 230 V', 'For a single-phase system, 230 V and 50 Hz as in Iraq.'],
      ['Number of poles', '2P (L + N)', 'Switches line and neutral together, so the neutral does not stay connected to the disconnected source.'],
      ['Overvoltage protection', '253 V', 'If the source voltage rises above 253 V, it moves the loads to the other source. The device lets us set this limit between 120 and 300 V, but we set it above the nominal 230 V.'],
      ['Undervoltage protection', '195 V', 'If the source voltage drops below 195 V, it moves the loads to the other source. The device lets us set this limit between 80 and 210 V. So the normal voltage range stays between 195 and 253 V.'],
      ['Return delay', '10 s (1 – 999)', 'After the main source comes back, it waits this long to make sure it is stable, then moves the loads back to it.'],
    ],
  },
  changeover: {
    name: 'Changeover switch with breaker and handle (automatic and manual)',
    rows: [
      ['Operation', 'Automatic / manual', 'A small switch selects the mode: in automatic it moves the loads by itself, and in manual the technician moves them with the handle. It differs from an ATS in having a built-in breaker that protects against overcurrent, and a handle to move the loads by hand during maintenance or a fault.'],
      ['Positions', 'N – O – R', 'N is the main source, O is fully off and R is the backup source. The handle can only reach either source by passing through the off position O, so the two sources can never be connected together. We also use O to isolate the loads from both sources during maintenance.'],
      ['Number of poles', '2P', 'Switches line and neutral for each source.'],
      ['Rated current Ie', '63 A', 'By the max load current.'],
      ['Voltage Ue', '230 V · 50 Hz', 'For a single-phase system.'],
      ['Utilization category', 'CB · AC-33', 'CB means it has a built-in breaker that protects against overcurrent, and AC-33 means it suits mixed loads of motors and resistive loads.'],
      ['Impulse voltage Uimp', '4 kV', 'The highest brief voltage spike, such as from lightning, that the insulation can withstand without breaking down.'],
    ],
  },
  multimeter: {
    name: 'Multimeter',
    rows: [
      ['DC voltage', 'Up to 1000 V', 'We use it to measure the string Voc and polarity before connecting to the inverter. A qualified technician, or the trainee under their supervision, takes this measurement with insulated probes after opening the PV switch.'],
      ['AC voltage', 'Up to 750 V', 'To check the grid voltage and the inverter output voltage.'],
      ['Safety category', 'CAT III 1000 V', 'The CAT rating shows where the meter can be used safely and how much surge it can withstand: CAT III for distribution boards and fixed circuits, and CAT IV for the service entrance from the grid. 1000 V is the max working voltage. We make sure the probes carry the same rating, and never use a meter with a lower category.'],
      ['Continuity', 'Beeper', 'To check cables and connections while they are isolated from power.'],
    ],
  },
  clampMeter: {
    name: 'Clamp meter',
    rows: [
      ['DC current', 'Up to 400 A', 'We measure battery and PV current without breaking the circuit. Not every clamp meter measures DC: the ones that do use a Hall-effect sensor, and we press the zero button before measuring DC.'],
      ['AC current', 'Up to 400 A', 'To measure load current.'],
      ['How to measure', 'One conductor', 'We put only one conductor inside the jaw. If we put positive and negative in together, the reading is close to zero, because the current goes out in one conductor and comes back in the other by the same amount, so they cancel each other out.'],
      ['Safety category', 'CAT III 600 V', 'Suits house circuits. We never use it above 600 V, so we never use its probes on PV strings with a higher voltage.'],
    ],
  },
  powerAnalyzer: {
    name: 'Power analyzer',
    rows: [
      ['Measurements', 'V, A, kW, PF', 'Measures voltage, current, power and power factor together. A qualified technician installs it in the electrical board, and the trainee works under their supervision.'],
      ['Logging', 'Several days', 'Logs the site’s consumption for days, so we know the real loads before designing the system.'],
      ['Harmonics', 'THD', 'Reveals waveform distortion that can cause overheating or faults.'],
    ],
  },
  megger: {
    name: 'Insulation resistance tester',
    rows: [
      ['Test voltage', '500 / 1000 V', 'Applies a high voltage to reveal weak insulation in cables. We choose the test voltage by the circuit voltage: 500 V for house circuits (230 V) and 1000 V for PV cables up to 1000 V.'],
      ['Result', '≥ 1 MΩ', 'The result is in megohms (MΩ). The higher the resistance, the better the insulation; a low value means leakage. The lowest acceptable value is usually 1 MΩ.'],
      ['Warning', 'Isolate and prove dead', 'We disconnect the cable at both ends from the inverter, the equipment and any source, prove with a meter that it is dead, and disconnect the SPDs too. Testing a live circuit is dangerous for the technician, and the high test voltage can damage electronics.'],
      ['During the test', 'Do not touch the terminals', 'Nobody touches the terminals during the test, because the tester applies a high voltage. A qualified technician does the test, and the trainee works under their supervision.'],
      ['After the test', 'Discharge', 'A long cable holds a charge after the test, so we wait until the tester discharges it before touching the terminals.'],
    ],
  },
} satisfies Record<string, { name: string; note?: string; rows: [string, string, string][] }>;

/** Names of the room zones. */
export const zones = {
  power: 'Inverters and batteries',
  pv: 'Panels and wiring',
  mount: 'Mounting, protection and tools',
};

/** Sections: each stand shows one section, and we flip through its parts with the arrows. */
export const sections = {
  inverters: 'Inverters',
  batteries: 'Batteries',
  panels: 'PV modules',
  dcProtection: 'DC protection and connectors',
  cables: 'Cables',
  structure: 'Mounting structure',
  acProtection: 'AC protection and transfer',
  tools: 'Tools and meters',
};

/**
 * The old question bank, now built from the understanding checks in checks.ts (for compatibility with the current code).
 * reteach = the explanation of the card row that holds the answer, so we never re-teach with words Soly did not say.
 */
export const quiz: { q: string; o: string[]; a: number; item: string; why: string; reteach: string }[] = checks.map((c) => {
  const row = (items as Record<string, { rows: [string, string, string][] }>)[c.item]!.rows[c.row]!;
  return { q: c.q, o: c.o, a: c.a, item: c.item, why: c.why, reteach: `${row[0]} (${row[1]}): ${row[2]}` };
});
