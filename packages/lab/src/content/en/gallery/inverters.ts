import type { Gallery } from './types';

/**
 * English mirror of ../../ar/gallery/inverters.ts (same files, same order). Drawings are own work (Python PIL, CC BY 4.0);
 * vfd-farm.jpg is a public-domain photo (USDA NRCS Montana, Wikimedia Commons).
 */
export const gallery: Gallery = {
  hybrid2: [
    {
      file: 'hybrid2-terminals.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Drawing of the second hybrid inverter: the PV switch on the left side, and the power button and display buttons on the front. At the bottom, four PV connectors, each with a + or − mark next to it, then the cable glands for the battery, grid, load and communication cables.',
    },
  ],
  offgrid: [
    {
      file: 'offgrid-terminals.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Drawing of a wall-mounted off-grid inverter with the wiring cover open. Its terminals form four groups: PV input (+ and −) to the MPPT tracker, the 48 V battery (+ and −), AC input from the grid or generator, and AC output to the house loads. We open the cover only after isolating every source.',
    },
    {
      file: 'offgrid-system.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'How the off-grid inverter connects: it takes power from the PV array and the battery, and from the grid or generator when needed, but sends no power back to them. When the battery is full and the loads are low, it cuts back the PV output.',
    },
  ],
  ongrid: [
    {
      file: 'ongrid.jpg', credit: 'Photo: Scott Ely, U.S. Department of Energy — Public domain',
      caption: 'A grid-tied inverter mounted under a PV array, with a protection box for the PV cables below it. There is no battery with it.',
    },
    {
      file: 'ongrid-terminals.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Drawing of the underside of the grid-tied inverter: a DC switch that isolates the PV array, then two string inputs (PV1, PV2), each with its own MPPT tracker, then the communication port, then the three-phase AC output (L1, L2, L3, N, PE). There is no battery port.',
    },
  ],
  vfd: [
    {
      file: 'vfd-front.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Drawing of a wall-mounted solar pump inverter: a keypad that shows the frequency, cooling fins on the side, and the cable glands at the bottom: PV input, an optional backup AC input, the three-phase motor output (U, V, W) and the sensor wires.',
    },
    {
      file: 'vfd-system.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'A solar pumping system with no batteries: the PV array, then a DC isolator, then the pump inverter, then the pump in the well. The dry-run sensor in the well stops the pump if the water drops, and the tank float switch stops it when the tank is full. The numbers are examples.',
    },
    {
      file: 'vfd-farm.jpg', credit: 'Photo: USDA NRCS Montana — Public domain',
      caption: 'A real photo: PV modules on poles running a water pump next to a pond on a farm. Our example system is much larger, but the idea is the same: the sun runs the pump directly.',
    },
  ],
};
