import * as THREE from 'three'

/** Millimetres to scene units (1 unit = 1 metre). */
export const mm = (v: number) => v / 1000

export type Radii = [tl: number, tr: number, br: number, bl: number]

/** Rounded rectangle centred on the origin. Sizes and radii in scene units. */
export function roundedShape(w: number, h: number, r: Radii): THREE.Shape {
  const [tl, tr, br, bl] = r
  const x = -w / 2
  const y = -h / 2
  const s = new THREE.Shape()
  s.moveTo(x + bl, y)
  s.lineTo(x + w - br, y)
  if (br) s.absarc(x + w - br, y + br, br, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - tr)
  if (tr) s.absarc(x + w - tr, y + h - tr, tr, 0, Math.PI / 2, false)
  s.lineTo(x + tl, y + h)
  if (tl) s.absarc(x + tl, y + h - tl, tl, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + bl)
  if (bl) s.absarc(x + bl, y + bl, bl, Math.PI, 1.5 * Math.PI, false)
  return s
}

/**
 * Rounded, bevelled slab with exact outer size (all inputs in mm).
 * The result spans x,y centred on the origin and z from 0 to depth.
 */
export function extrudeRounded(
  w: number,
  h: number,
  radii: Radii,
  depth: number,
  bevel: number,
): THREE.BufferGeometry {
  const inner = radii.map((r) => (r > bevel ? mm(r - bevel) : 0)) as Radii
  const shape = roundedShape(mm(w - 2 * bevel), mm(h - 2 * bevel), inner)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: mm(depth - 2 * bevel),
    bevelEnabled: true,
    bevelThickness: mm(bevel),
    bevelSize: mm(bevel),
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, mm(bevel))
  geo.computeVertexNormals()
  return geo
}

/** Black display frame: flat top with round corners, bottom edge bulging downwards. */
export function frameGeometry(
  w: number,
  top: number,
  bottom: number,
  cornerR: number,
  bulge: number,
  depth: number,
  bevel: number,
): THREE.BufferGeometry {
  const hw = w / 2 - bevel
  const t = top - bevel
  const b = bottom + bevel
  const r = cornerR - bevel
  const s = new THREE.Shape()
  s.moveTo(mm(-hw), mm(b))
  s.lineTo(mm(-hw), mm(t - r))
  s.absarc(mm(-hw + r), mm(t - r), mm(r), Math.PI, Math.PI / 2, true)
  s.lineTo(mm(hw - r), mm(t))
  s.absarc(mm(hw - r), mm(t - r), mm(r), Math.PI / 2, 0, true)
  s.lineTo(mm(hw), mm(b))
  s.quadraticCurveTo(0, mm(b - 2 * bulge), mm(-hw), mm(b))
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: mm(depth - 2 * bevel),
    bevelEnabled: true,
    bevelThickness: mm(bevel),
    bevelSize: mm(bevel),
    bevelSegments: 3,
    curveSegments: 24,
  })
  geo.translate(0, 0, mm(bevel))
  geo.computeVertexNormals()
  return geo
}
