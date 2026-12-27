import { useMemo } from 'react'
import * as THREE from 'three'
import { FONT, useFontsReady } from './canvasText'
import { extrudeRounded, frameGeometry, mm } from './inverterGeometry'

/**
 * Hybrid inverter body, built in code to the real cabinet size (310 x 460 x 218 mm).
 *
 * Coordinates: metres. X is left/right, Y up with the body centred on y = 0, Z points
 * out of the wall (the wall plane is z = 0, the front face is z = 0.218).
 *
 * Brand-neutral: no logo, no real rating label (a blank panel stands in for it).
 * Node names are GLB friendly so an optional `inverter.glb` can replace this later:
 * cover_front, frame_black, frame_accent, lcd_glass, btn_esc, btn_up, btn_down, btn_enter,
 * led_red, led_blue, dc_switch, btn_power, terminal_cover, screw_1..4, glands, fins,
 * wall_bracket.
 */
export interface Inverter3DProps {
  /** Rotary PV/DC switch position. */
  dcOn?: boolean
  /** ON/OFF button state: lights the blue indicator and rim. */
  powered?: boolean
  /** Red fault indicator. */
  fault?: boolean
  /** Live screen texture. */
  screenTexture?: THREE.Texture | null
  /** Name of the part currently pressed (btn_up, btn_power ...), for the press-in animation. */
  pressed?: string | null
  onDcClick?: () => void
  onPowerClick?: () => void
  onKeyPress?: (key: 'esc' | 'up' | 'down' | 'enter') => void
  /** Tap on the glass in logical screen coordinates (480 x 272). */
  onScreenTap?: (x: number, y: number) => void
  /** Click on a part that has no action of its own (indicators, cable glands, frame). */
  onPartClick?: (name: string) => void
}

const hover = (on: boolean) => {
  document.body.style.cursor = on ? 'pointer' : ''
}

const p = (x: number, y: number, z: number): [number, number, number] => [mm(x), mm(y), mm(z)]

// Z layout in mm from the wall
const Z = {
  bracket: 4,
  finsEnd: 45,
  chassisFront: 138,
  coverFront: 218,
  lowerFront: 215,
  lidFront: 219,
  frameFront: 222,
}

function Label({
  text,
  pos,
  size,
  fontMm,
  color = '#e9e9e9',
  rot = [0, 0, 0],
  opacity = 1,
}: {
  text: string
  pos: [number, number, number]
  size: [number, number]
  fontMm: number
  color?: string
  rot?: [number, number, number]
  opacity?: number
}) {
  const fontsReady = useFontsReady()
  const tex = useMemo(() => {
    const k = 12
    const c = document.createElement('canvas')
    c.width = Math.round(size[0] * k)
    c.height = Math.round(size[1] * k)
    const g = c.getContext('2d')!
    g.clearRect(0, 0, c.width, c.height)
    g.fillStyle = color
    g.font = `700 ${fontMm * k}px ${FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, c.width / 2, c.height / 2 + fontMm * k * 0.04)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [text, size, fontMm, color, fontsReady])
  return (
    <mesh position={pos} rotation={rot}>
      <planeGeometry args={[mm(size[0]), mm(size[1])]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** Soft pill-shaped alpha mask for the generic indicator bar. */
function usePillMask() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 40
    const g = c.getContext('2d')!
    g.fillStyle = '#000'
    g.fillRect(0, 0, 256, 40)
    g.filter = 'blur(2px)'
    g.fillStyle = '#fff'
    g.beginPath()
    g.roundRect(8, 8, 240, 24, 12)
    g.fill()
    return new THREE.CanvasTexture(c)
  }, [])
}

const GLAND_R = 11
// Bottom cable entries, positions measured from photo 2 (x from centre, z from wall).
const GLANDS: { name: string; x: number; z: number }[] = [
  { name: 'gland_com1', x: -64, z: 160 },
  { name: 'gland_com2', x: -7, z: 160 },
  { name: 'gland_batt_pos', x: -26, z: 190 },
  { name: 'gland_batt_neg', x: 23, z: 190 },
  { name: 'gland_ac_1', x: 63, z: 170 },
  { name: 'gland_ac_2', x: 97, z: 150 },
  { name: 'gland_ac_3', x: 128, z: 185 },
]
// PV connectors: polarity is shown by the printed + / − mark beside each one (as on the card),
// not by cap colour, so all caps are the same neutral black.
const MC4: { name: string; x: number; sign: '+' | '−' }[] = [
  { name: 'pv_conn_1_pos', x: -143, sign: '+' },
  { name: 'pv_conn_1_neg', x: -131, sign: '−' },
  { name: 'pv_conn_2_pos', x: -108, sign: '+' },
  { name: 'pv_conn_2_neg', x: -96, sign: '−' },
]

export function Inverter3D({
  dcOn = false,
  powered = false,
  fault = false,
  screenTexture = null,
  pressed = null,
  onDcClick,
  onPowerClick,
  onKeyPress,
  onScreenTap,
  onPartClick,
}: Inverter3DProps) {
  const geo = useMemo(
    () => ({
      cover: extrudeRounded(310, 268, [46, 46, 4, 4], Z.coverFront - Z.chassisFront, 5),
      lower: extrudeRounded(310, 192, [2, 2, 22, 22], Z.lowerFront - Z.chassisFront, 4),
      lid: extrudeRounded(292, 150, [14, 14, 14, 14], Z.lidFront - Z.lowerFront + 3, 1.4),
      chassis: extrudeRounded(304, 440, [10, 10, 10, 10], Z.chassisFront - Z.finsEnd + 6, 4),
      frame: frameGeometry(140, 163, 29, 15, 13, Z.frameFront - Z.coverFront + 1, 0.9),
      accent: new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(mm(-66), mm(28.2), mm(Z.frameFront + 0.2)),
          new THREE.Vector3(0, mm(28.2 - 26), mm(Z.frameFront + 0.2)),
          new THREE.Vector3(mm(66), mm(28.2), mm(Z.frameFront + 0.2)),
        ),
        48,
        mm(1.2),
        8,
        false,
      ),
    }),
    [],
  )

  const pill = usePillMask()
  const white = { color: '#f1f1ee', roughness: 0.5, metalness: 0 } as const
  const glowBlue = powered ? 1.5 : 0
  const glowRed = fault ? 2.4 : 0
  const power = powered ? 1 : 0

  return (
    <group name="inverter">
      {/* ---- back: wall bracket, heat-sink fins, black chassis ---- */}
      <group name="wall_bracket">
        <mesh position={p(0, 190, Z.bracket / 2)}>
          <boxGeometry args={[mm(250), mm(46), mm(Z.bracket)]} />
          <meshStandardMaterial color="#151517" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={p(0, -196, Z.bracket / 2)}>
          <boxGeometry args={[mm(110), mm(34), mm(Z.bracket)]} />
          <meshStandardMaterial color="#151517" roughness={0.6} metalness={0.5} />
        </mesh>
      </group>

      <group name="fins">
        {Array.from({ length: 21 }, (_, i) => (
          <mesh key={i} position={p(-140 + i * 14, 0, (Z.bracket + Z.finsEnd) / 2)}>
            <boxGeometry args={[mm(3), mm(404), mm(Z.finsEnd - Z.bracket)]} />
            <meshStandardMaterial color="#1b1b1d" roughness={0.5} metalness={0.6} />
          </mesh>
        ))}
      </group>

      <mesh name="chassis" geometry={geo.chassis} position={p(0, 0, Z.finsEnd - 6)}>
        <meshStandardMaterial color="#1d1d20" roughness={0.55} metalness={0.45} />
      </mesh>

      {/* ---- white shell: upper cover, lower body, terminal cover ---- */}
      <mesh name="cover_front" geometry={geo.cover} position={p(0, 96, Z.chassisFront)}>
        <meshPhysicalMaterial {...white} clearcoat={0.15} clearcoatRoughness={0.6} />
      </mesh>
      <mesh name="cover_lower" geometry={geo.lower} position={p(0, -134, Z.chassisFront)}>
        <meshPhysicalMaterial {...white} clearcoat={0.15} clearcoatRoughness={0.6} />
      </mesh>
      <mesh name="terminal_cover" geometry={geo.lid} position={p(0, -115, Z.lowerFront - 3)}>
        <meshPhysicalMaterial {...white} clearcoat={0.15} clearcoatRoughness={0.6} />
      </mesh>

      {/* four screws on the terminal cover */}
      {(
        [
          [-134, -50],
          [134, -50],
          [-134, -180],
          [134, -180],
        ] as const
      ).map(([x, y], i) => (
        <mesh
          key={i}
          name={`screw_${i + 1}`}
          position={p(x, y, Z.lidFront + 0.6)}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[mm(4.2), mm(4.2), mm(2.2), 24]} />
          <meshStandardMaterial color="#b9bcc2" roughness={0.35} metalness={1} />
        </mesh>
      ))}
      {/* generic placeholder panel where the manufacturer's rating label would be */}
      <mesh name="info_panel_generic" position={p(98, -156, Z.lidFront + 0.2)}>
        <boxGeometry args={[mm(40), mm(42), mm(0.6)]} />
        <meshStandardMaterial color="#dcdcd8" roughness={0.7} />
      </mesh>

      {/* ---- display frame, glass, accent ---- */}
      <mesh
        name="frame_black"
        geometry={geo.frame}
        position={p(0, 0, Z.coverFront - 1)}
        onClick={(e) => {
          if (!onPartClick) return
          e.stopPropagation()
          onPartClick('frame_black')
        }}
      >
        <meshPhysicalMaterial color="#08080a" roughness={0.14} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      <mesh name="frame_accent" geometry={geo.accent}>
        <meshStandardMaterial
          color="#10131c"
          emissive="#2a5bff"
          emissiveIntensity={powered ? 1.8 : 0}
          toneMapped={false}
        />
      </mesh>

      <mesh
        name="lcd_glass"
        position={p(0, 113, Z.frameFront + 0.15)}
        onClick={(e) => {
          if (!e.uv || !onScreenTap) return
          e.stopPropagation()
          onScreenTap(e.uv.x * 480, (1 - e.uv.y) * 272)
        }}
      >
        <planeGeometry args={[mm(76), mm(43)]} />
        <meshPhysicalMaterial
          color="#030406"
          roughness={0.04}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.02}
          envMapIntensity={0.9}
          emissive="#ffffff"
          emissiveMap={screenTexture ?? undefined}
          emissiveIntensity={screenTexture ? 1.55 : 0}
          toneMapped={!screenTexture}
        />
      </mesh>

      {/* indicators (generic glow bar where the logo sits on the real unit, plus a red dot) */}
      <mesh
        name="led_blue"
        position={p(0, 150, Z.frameFront + 0.3)}
        onClick={(e) => {
          if (!onPartClick) return
          e.stopPropagation()
          onPartClick('led_blue')
        }}
      >
        <planeGeometry args={[mm(28), mm(4.5)]} />
        <meshStandardMaterial
          color="#0d1424"
          emissive="#2f66ff"
          emissiveIntensity={glowBlue}
          toneMapped={false}
          transparent
          alphaMap={pill}
          opacity={powered ? 1 : 0.35}
        />
      </mesh>
      <mesh
        name="led_red"
        position={p(31, 150, Z.frameFront + 0.3)}
        onClick={(e) => {
          if (!onPartClick) return
          e.stopPropagation()
          onPartClick('led_red')
        }}
      >
        <circleGeometry args={[mm(2.2), 24]} />
        <meshStandardMaterial
          color="#1a0909"
          emissive="#ff2a1f"
          emissiveIntensity={glowRed}
          toneMapped={false}
        />
      </mesh>

      {/* four function buttons in a diamond below the glass */}
      {(
        [
          ['btn_up', 'up', 0, 70, 'Up', [0, 61, 14]],
          ['btn_down', 'down', 0, 42, 'Down', [0, 33, 14]],
          ['btn_esc', 'esc', -25, 56, 'Esc', [-25, 47, 14]],
          ['btn_enter', 'enter', 25, 56, 'Enter', [25, 47, 14]],
        ] as const
      ).map(([name, key, x, y, label, l]) => (
        <group key={name}>
          <mesh
            name={name}
            position={p(x, y, Z.frameFront + 0.2 - (pressed === name ? 1.4 : 0))}
            rotation={[Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation()
              onKeyPress?.(key)
            }}
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
          >
            <cylinderGeometry args={[mm(6), mm(6.4), mm(2.2), 32]} />
            <meshPhysicalMaterial color="#17171b" roughness={0.25} metalness={0.2} clearcoat={1} clearcoatRoughness={0.1} />
          </mesh>
          <Label text={label} pos={p(l[0], l[1], Z.frameFront + 0.1)} size={[22, 6]} fontMm={3.4} color="#40527f" opacity={0.7} />
        </group>
      ))}

      {/* ---- left side: ON/OFF button and rotary PV (DC) switch, per photo 3 ---- */}
      <group position={p(-152, 0, 0)}>
        <group
          name="btn_power"
          position={p(pressed === 'btn_power' ? 1.6 : 0, -72, 118)}
          onClick={(e) => {
            e.stopPropagation()
            onPowerClick?.()
          }}
          onPointerOver={() => hover(true)}
          onPointerOut={() => hover(false)}
        >
          <mesh rotation={[0, 0, Math.PI / 2]} position={p(-1.5, 0, 0)}>
            <cylinderGeometry args={[mm(10.5), mm(10.5), mm(4), 40]} />
            <meshStandardMaterial color="#c9ccd1" roughness={0.3} metalness={1} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={p(-3.6, 0, 0)}>
            <cylinderGeometry args={[mm(7.2), mm(7.2), mm(0.6), 40]} />
            <meshStandardMaterial
              color="#10151f"
              emissive="#3b78ff"
              emissiveIntensity={power * 1.6}
              toneMapped={false}
            />
          </mesh>
        </group>

        <group
          name="dc_switch"
          position={p(0, -130, 118)}
          onClick={(e) => {
            e.stopPropagation()
            onDcClick?.()
          }}
          onPointerOver={() => hover(true)}
          onPointerOut={() => hover(false)}
        >
          {/* generous invisible hit area */}
          <mesh position={p(-6, 0, 0)}>
            <sphereGeometry args={[mm(24), 12, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={p(-1, 0, 0)}>
            <cylinderGeometry args={[mm(17), mm(17), mm(3), 40]} />
            <meshStandardMaterial color="#0a0a0c" roughness={0.7} />
          </mesh>
          <group rotation={[dcOn ? Math.PI / 2 : 0, 0, 0]} position={p(-3, 0, 0)}>
            <mesh rotation={[0, 0, Math.PI / 2]} position={p(-5, 0, 0)}>
              <cylinderGeometry args={[mm(8.5), mm(9.5), mm(10), 32]} />
              <meshStandardMaterial color="#0c0c0e" roughness={0.45} metalness={0.2} />
            </mesh>
            <mesh position={p(-9, 11, 0)}>
              <boxGeometry args={[mm(7), mm(26), mm(9)]} />
              <meshStandardMaterial color="#0c0c0e" roughness={0.45} metalness={0.2} />
            </mesh>
          </group>
        </group>

        {/* printed legends on the side plate (face points to -x) */}
        <Label text="ON/OFF" pos={p(-0.2, -50, 118)} size={[26, 7]} fontMm={4.6} rot={[0, -Math.PI / 2, 0]} />
        <Label text="OFF" pos={p(-0.2, -108, 105)} size={[16, 6]} fontMm={4.2} rot={[0, -Math.PI / 2, 0]} />
        <Label text="ON" pos={p(-0.2, -130, 138)} size={[12, 6]} fontMm={4.2} rot={[0, -Math.PI / 2, 0]} />
        <Label text="PV SWITCH" pos={p(-0.2, -158, 118)} size={[40, 7]} fontMm={4.6} rot={[0, -Math.PI / 2, 0]} />
      </group>

      {/* ---- bottom: cable glands, PV connectors, earth bolt ---- */}
      <group name="glands">
        {GLANDS.map((g) => (
          <group
            key={g.name}
            name={g.name}
            position={p(g.x, -230, g.z)}
            onClick={(e) => {
              if (!onPartClick) return
              e.stopPropagation()
              onPartClick(g.name)
            }}
          >
            <mesh position={p(0, -9, 0)}>
              <cylinderGeometry args={[mm(GLAND_R - 1.5), mm(GLAND_R - 1.5), mm(18), 32]} />
              <meshStandardMaterial color="#111113" roughness={0.75} />
            </mesh>
            <mesh position={p(0, -3, 0)}>
              <cylinderGeometry args={[mm(GLAND_R + 1.5), mm(GLAND_R + 1.5), mm(6), 6]} />
              <meshStandardMaterial color="#17171a" roughness={0.6} />
            </mesh>
            <mesh position={p(0, -18.1, 0)} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[mm(6.5), 24]} />
              <meshBasicMaterial color="#000000" side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
        {MC4.map((c) => (
          <group
            key={c.name}
            name={c.name}
            position={p(c.x, -230, 165)}
            onClick={(e) => {
              if (!onPartClick) return
              e.stopPropagation()
              onPartClick(c.name)
            }}
          >
            <mesh position={p(0, -12, 0)}>
              <boxGeometry args={[mm(10.5), mm(24), mm(10.5)]} />
              <meshStandardMaterial color="#121214" roughness={0.6} />
            </mesh>
            <mesh position={p(0, -27, 0)}>
              <cylinderGeometry args={[mm(5), mm(5), mm(10), 20]} />
              <meshStandardMaterial color="#0d0d0f" roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* printed polarity marks on the underside, in front of each connector, and the string names */}
        {MC4.map((c) => (
          <Label key={`${c.name}_mark`} text={c.sign} pos={p(c.x, -230.4, 190)} size={[11, 11]} fontMm={9} color="#1a1a1c" rot={[Math.PI / 2, 0, 0]} />
        ))}
        <Label text="PV1" pos={p(-137, -230.4, 148)} size={[24, 8]} fontMm={5.5} color="#1a1a1c" rot={[Math.PI / 2, 0, 0]} />
        <Label text="PV2" pos={p(-102, -230.4, 148)} size={[24, 8]} fontMm={5.5} color="#1a1a1c" rot={[Math.PI / 2, 0, 0]} />
        <mesh name="earth_bolt" position={p(-100, -233, 195)}>
          <cylinderGeometry args={[mm(3.4), mm(3.4), mm(6), 20]} />
          <meshStandardMaterial color="#b9bcc2" roughness={0.35} metalness={1} />
        </mesh>
      </group>
    </group>
  )
}
