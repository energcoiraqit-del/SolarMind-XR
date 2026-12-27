import type { Gallery } from './types';

/** English mirror of ../../ar/gallery/batteries.ts (same files, same order). Drawings are SolarMind-XR own work (CC BY 4.0). */
export const gallery: Gallery = {
  lfp: [
    { file: 'lfp.jpg', credit: 'Photo: Project team — CC BY 4.0', caption: 'A 48 V wall-mounted LiFePO4 lithium battery: its front display shows the state of charge and alarms, and a light bar shows its status.' },
    { file: 'lfp-types.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Three common types: a 48 V 100 Ah rack module, a 48 V 200 Ah wall-mounted unit, and a 12.8 V 100 Ah battery. Sizes and weights are rough examples.' },
    { file: 'lfp-16s.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Inside a 48 V battery, sixteen cells in series: 16 × 3.2 V = 51.2 V, and the BMS reads each cell’s voltage through a thin wire.' },
    { file: 'bms-block.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'The inverter follows the BMS limits: we set its discharge limit to 90 A, below the BMS limit of 100 A.' },
  ],
  bms: [
    { file: 'bms-block.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'Where the BMS sits: between the cells and the disconnect device, linked to the inverter over CAN or RS485 to tell it the charge and discharge limits.' },
    { file: 'bms-flow.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'How it decides: it measures the temperature, each cell’s voltage and the current, then allows, limits or disconnects.' },
    { file: 'lfp-16s.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'The thin sense wires: one for each of the sixteen cells, so the BMS knows each cell’s voltage on its own and balances them.' },
  ],
  tubular: [
    { file: 'tubular-bank.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'A 48 V bank of four 12 V tubular batteries in series: the voltages add up, the capacity stays 200 Ah, and the charge current is about 20 A.' },
    { file: 'tubular-plates.jpg', credit: 'Project drawing — CC BY 4.0', caption: 'The secret of the tubular battery: the active material is held inside tubes of perforated fabric, so it does not shed as it does from the flat plate of a car battery.' },
  ],
};
