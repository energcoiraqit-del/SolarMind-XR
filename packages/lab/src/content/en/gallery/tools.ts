import type { Gallery } from './types';

/**
 * English mirror of ../../ar/gallery/tools.ts (same files, same order): meters, hand tools, structure and AC/DC protection.
 * Files whose name ends in "-drawing" are the project's own labelled drawings (CC BY 4.0).
 */
export const gallery: Gallery = {
  // Meters
  multimeter: [
    { file: 'multimeter.jpg', credit: 'Photo: Retired electrician — CC0', caption: 'A modern digital multimeter with its probes. We check that the meter and the probes carry the same safety category (CAT).' },
  ],
  clampMeter: [
    { file: 'clampMeter-acdc.jpg', credit: 'Photo: Pui108108 — CC BY 4.0', caption: 'A clamp meter that measures AC and DC. Note the ZERO button that we press before measuring DC current. This one is for small currents (up to 80 A); the card example goes up to 400 A.' },
    { file: 'clampMeter-one-conductor-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing: one conductor inside the jaw gives the right reading. If we put positive and negative in together, the reading is close to zero, because the two currents flow in opposite directions and cancel each other out.' },
    { file: 'clampMeter.jpg', credit: 'Photo: Redecke — Public domain', caption: 'An older clamp meter with a digital display. Before any measurement we read the safety category printed on it.' },
  ],
  megger: [
    { file: 'insulationTester-digital-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing of a modern digital insulation resistance tester: we choose the test voltage (500 V or 1000 V) and press TEST, and the result appears in megohms (MΩ). A qualified technician tests a cable disconnected at both ends.' },
    { file: 'insulationTester-analogue.jpg', credit: 'Photo: Сергин Владимир Александрович — Public domain', caption: 'An older type of tester (analogue, with a needle and scale) that also measures insulation resistance. Modern testers are digital, with a display and test probes.' },
  ],
  powerAnalyzer: [
    { file: 'powerAnalyzer-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing of a power analyzer installed in a three-phase board: a current clamp on each phase (L1, L2, L3) and on the neutral (N), and voltage leads on L1, L2, L3, N and PE. The arrow on each clamp points towards the loads. A qualified technician installs it.' },
  ],

  // Hand tools
  tools: [
    { file: 'tools-pv-connector-crimper-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing: a PV connector crimper with a jaw for 2.5, 4 and 6 mm², which only opens once the crimp is complete. Next to it are the two connector spanners; we disconnect connectors only when no current is flowing.' },
    { file: 'tools-insulated-screwdrivers-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing of insulated screwdrivers marked 1000 V. The insulation is an extra layer of protection, not permission to work on a live circuit: we isolate first and prove with a meter that there is no voltage.' },
    { file: 'tools-wire-stripper.jpg', credit: 'Photo: Varnav — CC0', caption: 'A wire stripper with a notch for each cross-section. We put the wire in the notch for its size, so the insulation comes off without nicking the copper.' },
    { file: 'tools-bolts-galvanized.jpg', credit: 'Photo: Рыбин ВВ — Public domain', caption: 'Hot-dip galvanized bolts, nuts and washers. For structures we choose galvanized or stainless steel bolts and tighten them to the stated torque.' },
    { file: 'tools-cable-tray.jpg', credit: 'Photo: MTA Capital Construction Mega Projects — CC BY 2.0', caption: 'A galvanized steel ladder-type cable tray, with a bend where it changes direction. It keeps the cables tidy, carries them and protects them.' },
    { file: 'tools-distribution-board.jpg', credit: 'Photo: Retired electrician — CC0', caption: 'An open distribution board: circuit breakers on DIN rails, and busbars for neutral (blue) and earth (green). The wire colours here are red for line and blue for neutral, unlike the IEC colours (brown for line), so we check with a meter. Only a qualified technician opens it.' },
    { file: 'tools.jpg', credit: 'Photo: Retired electrician — CC0', caption: 'A ferrule crimper. It looks like a PV connector crimper, but each has its own jaw, so we never use one in place of the other.' },
  ],

  // Structures
  galvanized: [
    { file: 'galvanized-spangle.jpg', credit: 'Photo: TMg — Public domain', caption: 'A hot-dip galvanized steel surface up close. The shiny crystal-like patches (spangle) are the zinc layer that protects the steel from rust.' },
    { file: 'galvanized-pv-structure.jpg', credit: 'Photo: TheMalsa — CC0', caption: 'A ground-mounted PV structure: galvanized steel posts and rails carrying the rows of modules.' },
    { file: 'tools-bolts-galvanized.jpg', credit: 'Photo: Рыбин ВВ — Public domain', caption: 'Hot-dip galvanized bolts and nuts to fix the structure parts, so the joints do not rust before the structure itself.' },
  ],
  meccano: [
    { file: 'slottedAngle-closeup-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing of a slotted angle up close: long slots to slide the bolt along and set the position, and round holes. We put a lock washer under the nut so wind vibration does not loosen it.' },
  ],
  clamps: [
    { file: 'clamps-mid-end-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing (side view): the mid clamp holds two neighbouring modules together, and the end clamp holds the last module at the end of the row. Both are tightened with a bolt into a nut inside the rail.' },
  ],

  // Protection
  acBreaker: [
    { file: 'acBreaker-mcb-rcd-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing that matches the card: a two-pole C32 circuit breaker (MCB) protects against overload and short circuit, and a two-pole 30 mA residual current device (RCD) protects people from electric shock. We press the T test button regularly to make sure it trips.' },
    { file: 'acBreaker-c32-2p-rcbo.jpg', credit: 'Photo: Wikimedia Commons user — CC0', caption: 'A two-pole C-curve 32 A breaker with built-in 30 mA earth leakage protection (called an RCBO). The breaking capacity printed on it is 4500 A (4.5 kA), lower than the card example of 6 kA, so we read the numbers on each breaker before choosing it.' },
    { file: 'acBreaker-rcd-2p.jpg', credit: 'Photo: Jimbob82 — Public domain', caption: 'A two-pole RCD with a T test button. Its printed sensitivity IΔn is 0.1 A (100 mA), but to protect people we choose 30 mA. The wave symbol on it means type AC; we choose the type the inverter maker requires.' },
  ],
  spd: [
    { file: 'spd-dc-pv-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing of a PV SPD (DC, Type 2) on a DIN rail: one module for positive, one for negative and one to protective earth PE. Each module has an indicator window: green means ready, and red means it needs replacing.' },
    { file: 'spd-ac-unit.jpg', credit: 'Photo: JoanTheSpark — CC0', caption: 'For comparison only: this is an AC SPD with Uc 385 V, so it is not suitable for the PV side. We can see a cartridge pulled out and opened, and the green indicator window.' },
  ],
  fuseHolder: [
    { file: 'fuseHolder.jpg', credit: 'Photo: VANOCE2022 — CC0', caption: 'A combiner box with fuse holders on a DIN rail; the cables enter through sealed glands.' },
    { file: 'fuseHolder-gpv-fuse-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Drawing of a 10×38 mm gPV fuse: the letter g means it breaks all fault currents, and PV means it is designed for the direct current of PV modules. We never open the holder while current is flowing.' },
  ],
  mc4: [
    { file: 'pvConnector-pair.jpg', credit: 'Photo: Orion Lawlor — CC0', caption: 'The two halves of a PV connector: male and female from the same maker and of the same type, with the polarity symbol visible on them.' },
    { file: 'tools-pv-connector-crimper-drawing.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'The connector’s special tools: a crimper with a jaw made for the metal contact, and two spanners that do not break its locks.' },
  ],
};
