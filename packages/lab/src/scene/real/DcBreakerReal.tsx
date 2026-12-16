import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { usePhotoTexture } from './usePhotoTexture';
import { DIN, DinRail, FacePlane, TerminalScrew } from './AtsReal';

const BRK = {
  W: 0.072, H: 0.085,          // 4 poles x 18 mm, 85 mm tall
  Dr: 0.054, Ds: 0.021,        // rear body depth, front shoulder projection (75 mm total)
  top: 0.0195, bot: 0.0195,    // terminal tiers; shoulder = 46 mm (the standard 45 mm cover cut-out)
};
const white = '#d4d1c8';
const body = new THREE.MeshStandardMaterial({ color: white, roughness: 0.55 });
const blue = new THREE.MeshStandardMaterial({ color: '#2f6cc8', roughness: 0.45 });
// Contact-position windows: red = contacts closed (ON, "I"), green = open (OFF, "O").
const indOn = new THREE.MeshStandardMaterial({ color: '#d0261c', roughness: 0.4 });
const indOff = new THREE.MeshStandardMaterial({ color: '#2f8a3c', roughness: 0.4 });

/**
 * 4-pole DC miniature circuit breaker (1000 V DC, In = 20 A) on a 35 mm DIN rail, from the team's photos.
 * Real size: 72 mm wide x 85 mm tall x 75 mm deep (+7.5 mm rail behind).
 * Origin = bottom centre, front faces +Z. Faces are cleaned photos; the 4 blue toggles, the steel tie bar
 * and the 8 terminal screws are geometry. `on` tilts the toggles up (ON) or down (OFF); `onToggle` fires on click.
 * The four contact-position windows are drawn over the photo so they always agree with the levers:
 * red when ON, green when OFF.
 */
export function DcBreakerReal({ on = true, onToggle }: { on?: boolean; onToggle?: () => void } = {}) {
  const { W, H, Dr, Ds, top, bot } = BRK;
  const D = Dr + Ds;
  const zBack = -D / 2, zRear = zBack + Dr, zFront = D / 2;
  const sh = H - top - bot;
  const tPanel = usePhotoTexture('textures/dcBreaker/front-panel.jpg');
  const tTop = usePhotoTexture('textures/dcBreaker/top-tier.jpg');
  const tBot = usePhotoTexture('textures/dcBreaker/bottom-tier.jpg');
  const tTopFace = usePhotoTexture('textures/dcBreaker/top.jpg');
  const tBotFace = usePhotoTexture('textures/dcBreaker/bottom.jpg');
  const e = 0.0002;
  const px = (u: number) => (u / 1024 - 0.5) * W;
  const yPanel = (v: number) => bot + sh * (1 - v / 654);
  const tw = (90 / 1024) * W;           // toggle width

  return (
    <group>
      <group position={[0, H / 2, zBack]}><DinRail length={W + 0.03} /></group>

      {/* rear body with the two terminal tiers */}
      <RoundedBox args={[W, H, Dr]} radius={0.0015} smoothness={2} position={[0, H / 2, zBack + Dr / 2]} material={body} />
      <FacePlane map={tTop} fallback={white} w={W - 0.001} h={top - 0.001} position={[0, H - top / 2, zRear + e]} />
      <FacePlane map={tBot} fallback={white} w={W - 0.001} h={bot - 0.001} position={[0, bot / 2, zRear + e]} />
      <FacePlane map={tTopFace} fallback={white} w={W - 0.001} h={Dr - 0.001} position={[0, H + e, zBack + Dr / 2]} rotation={[-Math.PI / 2, 0, 0]} />
      <FacePlane map={tBotFace} fallback={white} w={W - 0.001} h={Dr - 0.001} position={[0, -e, zBack + Dr / 2]} rotation={[Math.PI / 2, 0, 0]} />

      {/* front shoulder with toggles window and rating print */}
      <RoundedBox args={[W, sh, Ds + 0.002]} radius={0.0015} smoothness={2} position={[0, bot + sh / 2, zRear + Ds / 2 - 0.001]} material={body} />
      <FacePlane map={tPanel} fallback={white} w={W - 0.0008} h={sh - 0.0008} position={[0, bot + sh / 2, zFront + e]} />

      {/* screws: 4 line terminals on top, 4 load terminals below */}
      {[135, 385, 640, 890].map((u) => (
        <group key={`t${u}`} position={[px(u), H - (95 / 277) * top, zRear]}><TerminalScrew r={0.0031} hole={0.004} /></group>
      ))}
      {[130, 385, 640, 900].map((u) => (
        <group key={`b${u}`} position={[px(u), bot * (1 - 140 / 277), zRear]}><TerminalScrew r={0.003} hole={0.0039} /></group>
      ))}

      {/* contact-position windows, tinted to match the lever state */}
      {([[155, 526], [412, 529], [671, 532], [932, 533]] as const).map(([u, v]) => (
        <mesh key={`i${u}`} position={[px(u), yPanel(v), zFront + 2 * e]} material={on ? indOn : indOff}>
          <planeGeometry args={[(70 / 1024) * W, (24 / 654) * sh]} />
        </mesh>
      ))}

      {/* toggles: blue drum + lever per pole, ON = lever up */}
      <group onClick={onToggle ? (ev) => { ev.stopPropagation(); onToggle(); } : undefined}>
        {[120, 380, 640, 895].map((u) => (
          <group key={u} position={[px(u), yPanel(250), zFront - 0.0015]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={blue}><cylinderGeometry args={[0.0042, 0.0042, tw, 18]} /></mesh>
            <group rotation={[on ? -0.45 : 0.45, 0, 0]}>
              <RoundedBox args={[tw * 0.92, 0.0042, 0.0105]} radius={0.0012} smoothness={2} position={[0, 0, 0.0052]} material={blue} />
            </group>
          </group>
        ))}
        {/* steel tie bar that couples the four poles */}
        <mesh position={[0, yPanel(407), zFront + 0.0008]} rotation={[0, 0, Math.PI / 2]} material={DIN.steel}>
          <cylinderGeometry args={[0.0027, 0.0027, W - 0.002, 16]} />
        </mesh>
      </group>
    </group>
  );
}
