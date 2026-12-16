import type { Gallery } from './types';

/** English mirror of ../../ar/gallery/cables.ts (same files, same order). Drawings are own work (Python PIL, CC BY 4.0). */
export const gallery: Gallery = {
  dcCable: [
    {
      file: 'dcCable.jpg', credit: 'Photo: Veikk0.ma — CC BY 4.0',
      caption: 'Two PV cables coming out of a module junction box, each with a PV connector at its end. The black sheath resists the sun.',
    },
    {
      file: 'dcCable-cross-section.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Cross-section of a 6 mm² PV cable: in the middle, very fine tinned copper strands, around them the inner insulation, then the outer sheath. Together, insulation and sheath form double insulation rated 1500 V DC. Red for positive and black for negative.',
    },
    {
      file: 'dcCable-layers.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'The cable layers from the side. The outer sheath resists ultraviolet rays, ozone and water on the roof. We remove the sheath and insulation with a stripper set for the cross-section, without nicking the strands, because a nicked strand breaks and heats up.',
    },
    {
      file: 'dcCable-tinned.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Tinned copper is coated with a thin layer of tin that keeps out air and moisture, so it stays bright. Untinned copper oxidizes with the heat and moisture on the roof, so the resistance of the connection point rises and it heats up.',
    },
    {
      file: 'dcCable-string-vs-battery.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'A PV cable (4 or 6 mm²) and a battery cable (25, 35 or 50 mm²) at the same scale. The battery voltage is low, so its current is high, and its cable needs more copper. The battery cable is very flexible, with a lug at its end crimped with the right crimper, and its bolt is then tightened to the torque the maker specifies.',
    },
  ],
  acCable: [
    {
      file: 'acCable.jpg', credit: 'Photo: Erik Wannee — CC0',
      caption: 'AC cable conductors inside a junction box: brown for line, blue for neutral, green-yellow for protective earth, and black as a second phase in a three-phase cable.',
    },
    {
      file: 'acCable-1phase.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Cross-section of a single-phase cable: brown for line L, blue for neutral N and green-yellow for protective earth PE (per IEC). In older buildings in Iraq we may find other colours, such as red for line and black for neutral, so we never rely on colour, and a qualified technician checks with a meter.',
    },
    {
      file: 'acCable-3phase.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Cross-section of a five-core three-phase cable: brown L1, black L2, grey L3, blue for neutral N and green-yellow for protective earth PE. We never use green-yellow for anything but earth.',
    },
    {
      file: 'acCable-sizes.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Copper cross-sections from 1.5 to 120 mm², drawn to the same scale by area. A 120 mm² conductor has 80 times the area of 1.5 mm², but only about 9 times the diameter.',
    },
    {
      file: 'acCable-uses.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Examples of where each size is used: lighting, socket outlets, inverter output and main supply. These are examples; the real choice depends on the current, the distance, the temperature and the installation method, and an engineer or qualified technician works it out.',
    },
    {
      file: 'acCable-cu-al.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: '16 mm² copper and 25 mm² aluminium have about the same resistance. Aluminium is lighter and cheaper, but it needs about 1.6 times the cross-section and bimetallic terminals, and is never joined directly to copper, because the contact between them corrodes and heats up.',
    },
    {
      file: 'acCable-pvc-xlpe.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'The hotter the air, the less current a cable can carry. At 50 °C a PVC cable keeps about 71% of its rating, and an XLPE cable about 82%. Example: a 6 mm² PVC cable carries about 41 A at 30 °C, but only about 29 A at 50 °C, which is less than a 32 A breaker.',
    },
  ],
};
