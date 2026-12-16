import { useMemo } from 'react';
import * as THREE from 'three';
import { measure, mx, roundRect, RTL, text, useCanvasTexture, wrap } from '../canvasText';
import { Batch, onWall, type Wall } from './geo';
import { SIGNS } from './signs';

/**
 * Workshop fittings: whiteboard, safety signs (drawn here, generic, no logos),
 * fire extinguisher, first-aid box and a few potted plants. Small canvases,
 * few meshes, nothing clickable (raycast off) so taps reach the floor/stands.
 */

const none = () => null;
type Place = { wall: Wall; a: number; y: number };

function Mounted({ wall, a, y, off = 0, children }: Place & { off?: number; children: React.ReactNode }) {
  const { p, ry } = onWall(wall, a, y, off);
  return <group position={p} rotation={[0, ry, 0]}>{children}</group>;
}

const M = {
  alu: new THREE.MeshStandardMaterial({ color: '#c3c8cc', roughness: 0.35, metalness: 0.7 }),
  red: new THREE.MeshStandardMaterial({ color: '#c3231b', roughness: 0.3, metalness: 0.1 }),
  black: new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.55 }),
  green: new THREE.MeshStandardMaterial({ color: '#1f8a4c', roughness: 0.45 }),
  pot: new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.7 }),
  soil: new THREE.MeshStandardMaterial({ color: '#3b2f26', roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#3f6b3e', roughness: 0.55, side: THREE.DoubleSide }),
  white: new THREE.MeshStandardMaterial({ color: '#f2f3f3', roughness: 0.5 }),
};

/* ---------------- signs ---------------- */

function Panel({ w, h, tex }: { w: number; h: number; tex: THREE.Texture }) {
  return (
    <group>
      <mesh position={[0, 0, 0.004]} material={M.white} raycast={none}><boxGeometry args={[w + 0.01, h + 0.01, 0.008]} /></mesh>
      <mesh position={[0, 0, 0.0085]} raycast={none}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.5} /></mesh>
    </group>
  );
}

/**
 * Font size for a one-line label: English words run longer than the Arabic ones, so in English the
 * size shrinks until the line fits `max`. Arabic always keeps its own size (signs drawn as before).
 */
function fit(ctx: CanvasRenderingContext2D, t: string, size: number, max: number, weight = 700) {
  if (RTL) return size;
  let s = size;
  while (s > 12 && measure(ctx, t, s, weight) > max) s -= 1;
  return s;
}

function bodyText(ctx: CanvasRenderingContext2D, s: string, w: number, y: number, size: number, color = '#1d1f22') {
  const lines = wrap(ctx, s, size, w - 40, 600);
  lines.slice(0, 3).forEach((l, i) => text(ctx, l, w / 2, y + i * size * 1.25, size, { color, weight: 600, align: 'center' }));
}

/** Yellow warning triangle with a lightning bolt. */
function ShockSign(p: Place) {
  const tex = useCanvasTexture(256, 340, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 10, '#ffffff');
    ctx.fillStyle = '#f2c21b'; ctx.fillRect(0, 0, w, 54);
    text(ctx, SIGNS.shock.head, w / 2, 29, fit(ctx, SIGNS.shock.head, 34, w - 20), { color: '#1d1f22', weight: 700, align: 'center' });
    const cx = w / 2, top = 74, s = 150;
    ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx + s / 2, top + s * 0.87); ctx.lineTo(cx - s / 2, top + s * 0.87); ctx.closePath();
    ctx.fillStyle = '#f2c21b'; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#1d1f22'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 8, top + 36); ctx.lineTo(cx - 18, top + 88); ctx.lineTo(cx + 2, top + 88); ctx.lineTo(cx - 10, top + 122);
    ctx.lineTo(cx + 20, top + 76); ctx.lineTo(cx, top + 76); ctx.lineTo(cx + 14, top + 36); ctx.closePath();
    ctx.fillStyle = '#1d1f22'; ctx.fill();
    bodyText(ctx, SIGNS.shock.body, w, 270, 28);
    ctx.strokeStyle = '#d0d3d6'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  }, []);
  return <Mounted {...p}><Panel w={0.42} h={0.56} tex={tex} /></Mounted>;
}

/** Blue mandatory circle; icon: insulated glove (ppe) or padlock (isolate). */
function MandatorySign({ kind, ...p }: Place & { kind: 'ppe' | 'isolate' }) {
  const s = SIGNS[kind];
  const tex = useCanvasTexture(256, 340, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 10, '#ffffff');
    ctx.fillStyle = '#1f5fa8'; ctx.fillRect(0, 0, w, 54);
    text(ctx, s.head, w / 2, 29, fit(ctx, s.head, 32, w - 20), { color: '#fff', weight: 700, align: 'center' });
    const cx = w / 2, cy = 142, r = 66;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#1f5fa8'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    if (kind === 'ppe') {
      // glove: palm + four fingers + thumb
      ctx.beginPath(); ctx.roundRect(cx - 24, cy - 6, 48, 50, 10); ctx.fill();
      [-18, -6, 6, 18].forEach((dx, i) => { ctx.beginPath(); ctx.roundRect(cx + dx - 5, cy - 40 + (i === 0 || i === 3 ? 8 : 0), 10, 44, 5); ctx.fill(); });
      ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(cx - 22, cy + 14); ctx.lineTo(cx - 40, cy - 4); ctx.stroke();
      ctx.fillRect(cx - 26, cy + 46, 52, 8);
    } else {
      ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy - 10, 20, Math.PI, 0); ctx.lineTo(cx + 20, cy + 4); ctx.moveTo(cx - 20, cy - 10); ctx.lineTo(cx - 20, cy + 4); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(cx - 32, cy + 2, 64, 46, 6); ctx.fill();
      ctx.fillStyle = '#1f5fa8'; ctx.beginPath(); ctx.arc(cx, cy + 20, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(cx - 3, cy + 22, 6, 14);
    }
    bodyText(ctx, s.body, w, 252, 25);
    ctx.strokeStyle = '#d0d3d6'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  }, [kind]);
  return <Mounted {...p}><Panel w={0.42} h={0.56} tex={tex} /></Mounted>;
}

/** Green emergency-exit sign with an arrow (lit from inside). */
function ExitSign(p: Place) {
  const tex = useCanvasTexture(512, 160, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 12, '#0f8a47');
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, w - 20, h - 20);
    text(ctx, SIGNS.exit, w / 2 + 50, h / 2 + 4, fit(ctx, SIGNS.exit, 60, w - 200), { color: '#fff', weight: 700, align: 'center' });
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(40, h / 2); ctx.lineTo(90, h / 2 - 40); ctx.lineTo(90, h / 2 - 16); ctx.lineTo(140, h / 2 - 16);
    ctx.lineTo(140, h / 2 + 16); ctx.lineTo(90, h / 2 + 16); ctx.lineTo(90, h / 2 + 40); ctx.closePath(); ctx.fill();
  }, []);
  return (
    <Mounted {...p}>
      <mesh position={[0, 0, 0.025]} material={M.white} raycast={none}><boxGeometry args={[0.62, 0.22, 0.05]} /></mesh>
      <mesh position={[0, 0, 0.051]} raycast={none}><planeGeometry args={[0.58, 0.18]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </Mounted>
  );
}

/** Small red location sign used above the extinguisher. */
function LabelSign({ label, color, ...p }: Place & { label: string; color: string }) {
  const tex = useCanvasTexture(256, 96, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 8, color);
    text(ctx, label, w / 2, h / 2 + 3, fit(ctx, label, 38, w - 24), { color: '#fff', weight: 700, align: 'center' });
  }, [label, color]);
  return <Mounted {...p}><Panel w={0.34} h={0.128} tex={tex} /></Mounted>;
}

/* ---------------- whiteboard ---------------- */

function Whiteboard(p: Place) {
  const B = SIGNS.board;
  const tex = useCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#fbfcfc'; ctx.fillRect(0, 0, w, h);
    // faint ghosting of old marker
    ctx.fillStyle = 'rgba(120,130,140,0.05)';
    for (let i = 0; i < 6; i++) ctx.fillRect(80 + i * 140, 120 + (i % 3) * 90, 120, 20);
    text(ctx, B.title, mx(w, w - 60), 62, 46, { color: '#1c3f7a', weight: 700 });
    ctx.strokeStyle = '#1c3f7a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx(w, w - 60), 96); ctx.lineTo(mx(w, w - 470), 98); ctx.stroke();
    /** Diagram x, measured for the Arabic layout; mirrored in English. */
    const X = (x: number) => mx(w, x);
    const box = (cx: number, cy: number, label: string, col: string) => {
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(X(cx) - 95, cy - 42, 190, 84, 14); ctx.stroke();
      text(ctx, label, X(cx), cy + 2, fit(ctx, label, 36, 170, 600), { color: col, weight: 600, align: 'center' });
    };
    const arrow = (x1: number, y1: number, x2: number, y2: number, col: string) => {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 5;
      x1 = X(x1); x2 = X(x2);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      const a = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 20 * Math.cos(a - 0.4), y2 - 20 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 20 * Math.cos(a + 0.4), y2 - 20 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
    };
    // RTL reading: panels on the right flow left into the hybrid inverter. The grid connects
    // to the inverter both ways (import / export); the loads are fed only from the inverter.
    // English mirrors the whole diagram (panels on the left), as Stands.tsx does with its cards.
    box(850, 230, B.pv, '#1d1f22');
    box(520, 230, B.inverter, '#1c3f7a');
    box(520, 420, B.battery, '#1d1f22');
    box(190, 230, B.grid, '#1d1f22');
    box(190, 420, B.load, '#1d1f22');
    arrow(752, 230, 618, 230, '#c3231b');
    text(ctx, B.dc, X(686), 200, 26, { color: '#c3231b', align: 'center' });
    arrow(520, 372, 520, 276, '#c3231b'); arrow(540, 276, 540, 372, '#c3231b');
    // grid <-> inverter: two-way AC arrow (export above, import below)
    arrow(422, 218, 288, 218, '#1c6b3a'); arrow(288, 244, 422, 244, '#1c6b3a');
    text(ctx, B.exchange, X(356), 192, fit(ctx, B.exchange, 24, 130, 400), { color: '#1c6b3a', align: 'center' });
    // inverter AC output -> loads (the only feed to the loads)
    arrow(440, 274, 280, 380, '#1c6b3a');
    ctx.save(); ctx.translate(X(378), 346); ctx.rotate((RTL ? 1 : -1) * Math.atan2(274 - 380, 440 - 280));
    text(ctx, B.ac, 0, 0, 24, { color: '#1c6b3a', align: 'center' });
    ctx.restore();
  }, []);
  const W = 2.2, H = 1.1;
  return (
    <Mounted {...p}>
      <mesh position={[0, 0, 0.015]} material={M.alu} raycast={none}><boxGeometry args={[W + 0.06, H + 0.06, 0.03]} /></mesh>
      <mesh position={[0, 0, 0.031]} raycast={none}><planeGeometry args={[W, H]} /><meshStandardMaterial map={tex} roughness={0.18} /></mesh>
      <mesh position={[0, -H / 2 - 0.05, 0.05]} material={M.alu} raycast={none}><boxGeometry args={[W * 0.8, 0.03, 0.08]} /></mesh>
      {[['#1c3f7a', -0.6], ['#c3231b', -0.48], ['#1d1f22', -0.36]].map(([c, x]) => (
        <mesh key={c as string} position={[x as number, -H / 2 - 0.025, 0.06]} rotation={[0, 0, Math.PI / 2]} raycast={none}>
          <cylinderGeometry args={[0.009, 0.009, 0.12, 8]} /><meshStandardMaterial color={c as string} roughness={0.5} />
        </mesh>
      ))}
    </Mounted>
  );
}

/* ---------------- extinguisher & first aid ---------------- */

function Extinguisher(p: Place) {
  const g = useMemo(() => {
    const prof = [[0, 0], [0.075, 0], [0.082, 0.02], [0.082, 0.44], [0.07, 0.5], [0.04, 0.53], [0.022, 0.54], [0, 0.54]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.LatheGeometry(prof, 20);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.03, 0.58, 0.02), new THREE.Vector3(0.11, 0.5, 0.05), new THREE.Vector3(0.11, 0.2, 0.06), new THREE.Vector3(0.09, 0.08, 0.06)]);
    const hose = new THREE.TubeGeometry(curve, 16, 0.011, 6);
    const black = new Batch()
      .add(new THREE.CylinderGeometry(0.024, 0.026, 0.06, 10), [0, 0.57, 0])
      .box(0.12, 0.014, 0.03, [-0.02, 0.62, 0], 0)
      .box(0.11, 0.012, 0.03, [-0.03, 0.6, 0], 0)
      .add(new THREE.CylinderGeometry(0.016, 0.012, 0.08, 8), [0.09, 0.05, 0.06]);
    return { body, hose, black: black.build() };
  }, []);
  return (
    <Mounted {...p}>
      {/* wall bracket */}
      <mesh position={[0, 0.45, 0.01]} material={M.black} raycast={none}><boxGeometry args={[0.06, 0.12, 0.02]} /></mesh>
      <group position={[0, 0, 0.1]}>
        <mesh geometry={g.body} material={M.red} raycast={none} />
        <mesh geometry={g.hose} material={M.black} raycast={none} />
        <mesh geometry={g.black} material={M.black} raycast={none} />
        <mesh position={[0, 0.25, 0.083]} raycast={none}><planeGeometry args={[0.09, 0.14]} /><meshStandardMaterial color="#f3f0e6" roughness={0.6} /></mesh>
      </group>
    </Mounted>
  );
}

function FirstAid(p: Place) {
  const tex = useCanvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1f8a4c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(w / 2 - 18, 22, 36, 100); ctx.fillRect(w / 2 - 50, 54, 100, 36);
    text(ctx, SIGNS.firstAid, w / 2, 156, 32, { color: '#fff', weight: 700, align: 'center' });
  }, []);
  return (
    <Mounted {...p}>
      <mesh position={[0, 0, 0.06]} material={M.green} raycast={none}><boxGeometry args={[0.4, 0.3, 0.12]} /></mesh>
      <mesh position={[0, 0, 0.1205]} raycast={none}><planeGeometry args={[0.37, 0.27]} /><meshStandardMaterial map={tex} roughness={0.45} /></mesh>
      <mesh position={[0, 0.155, 0.08]} material={M.white} raycast={none}><boxGeometry args={[0.12, 0.015, 0.03]} /></mesh>
    </Mounted>
  );
}

/* ---------------- plants ---------------- */

const PLANTS: [number, number, number][] = [[-7.5, -5.5, 1], [7.55, -5.5, 0.9], [-4.75, 6.62, 1.05], [7.5, 6.55, 1]];

/** Upright snake-plant style leaves in a ceramic pot; all plants merged into 3 draw calls. */
function Plants() {
  const g = useMemo(() => {
    const leaves = new Batch(), pots = new Batch(), soil = new Batch();
    let seed = 5;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const [x, z, s] of PLANTS) {
      pots.add(new THREE.CylinderGeometry(0.17 * s, 0.13 * s, 0.4 * s, 18), [x, 0.2 * s, z]);
      soil.add(new THREE.CircleGeometry(0.155 * s, 16).rotateX(-Math.PI / 2), [x, 0.38 * s, z]);
      for (let i = 0; i < 11; i++) {
        const hgt = (0.55 + r() * 0.45) * s, wd = (0.05 + r() * 0.025) * s;
        const leaf = new THREE.PlaneGeometry(wd, hgt, 1, 5);
        const pos = leaf.getAttribute('position') as THREE.BufferAttribute;
        const bend = 0.08 + r() * 0.12;
        for (let k = 0; k < pos.count; k++) {
          const t = Math.min(1, Math.max(0, (pos.getY(k) + hgt / 2) / hgt));
          pos.setX(k, pos.getX(k) * (1 - Math.pow(t, 2.2) * 0.9));
          pos.setZ(k, bend * t * t + Math.abs(pos.getX(k)) * 0.6); // folded (V-shaped) leaf
          pos.setY(k, t * hgt);
        }
        leaf.computeVertexNormals();
        const ang = r() * Math.PI * 2, rad = r() * 0.07 * s;
        leaves.add(leaf, [x + Math.sin(ang) * rad, 0.36 * s, z + Math.cos(ang) * rad], [-(0.05 + r() * 0.18), ang, 0]);
      }
    }
    return { leaves: leaves.build(), pots: pots.build(), soil: soil.build() };
  }, []);
  return (
    <>
      <mesh geometry={g.pots} material={M.pot} raycast={none} />
      <mesh geometry={g.soil} material={M.soil} raycast={none} />
      <mesh geometry={g.leaves} material={M.leaf} raycast={none} />
      {/* soft shadows under the pots */}
      {PLANTS.map(([x, z, s]) => (
        <mesh key={`${x}${z}`} position={[x, 0.003, z]} rotation={[-Math.PI / 2, 0, 0]} raycast={none} renderOrder={1}>
          <circleGeometry args={[0.32 * s, 20]} /><meshBasicMaterial color="#000" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

export function Fixtures() {
  return (
    <group>
      <Whiteboard wall="back" a={-5.3} y={1.62} />
      <MandatorySign kind="isolate" wall="back" a={-3.2} y={1.72} />
      <ShockSign wall="back" a={3.65} y={1.72} />
      <MandatorySign kind="ppe" wall="back" a={4.4} y={1.72} />
      <ExitSign wall="back" a={6.6} y={2.42} />
      <Extinguisher wall="front" a={5.2} y={0.42} />
      <LabelSign wall="front" a={5.2} y={1.55} label={SIGNS.extinguisher} color="#c3231b" />
      <FirstAid wall="front" a={6.3} y={1.45} />
      <Plants />
    </group>
  );
}
