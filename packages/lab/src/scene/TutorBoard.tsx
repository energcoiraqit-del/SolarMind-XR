import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { C } from '../content';
import { choose, useLab } from '../store';
import { mx, roundRect, text, useCanvasTexture, wrap } from './canvasText';
import { Button3D } from './Station';

/**
 * In the headset the HTML chat is not visible, so the tutor's latest message
 * floats in front of the trainee, with its answer buttons.
 */
export function TutorBoard() {
  const { camera } = useThree();
  const g = useRef<THREE.Group>(null);
  const msgs = useLab((s) => s.msgs);
  const last = [...msgs].reverse().find((m) => m.from === 'tutor');
  const open = last?.choices && last.picked === undefined ? last : undefined;
  // Same look as the spec card: dark header strip, white body, Cairo, RTL.
  const tex = useCanvasTexture(1024, 440, (ctx, w, h) => {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
    roundRect(ctx, 12, 12, w - 24, h - 24, 26, '#ffffff');
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(12, 12, w - 24, 76, [26, 26, 0, 0]); ctx.fillStyle = '#262d33'; ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#78d23b'; ctx.fillRect(12, 84, w - 24, 4);
    text(ctx, C.ui.chat.name, mx(w, w - 48), 51, 36, { color: '#ffffff', weight: 700 });
    const lines = wrap(ctx, last?.text ?? '', 36, w - 96);
    const shown = lines.slice(0, 6);
    if (lines.length > 6) shown[5] = `${shown[5]} …`;
    shown.forEach((l, i) => text(ctx, l, mx(w, w - 48), 136 + i * 50, 36, { color: '#262626' }));
  }, [last?.id]);
  const tmp = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    if (!g.current) return;
    const cam = camera.getWorldPosition(new THREE.Vector3());
    const dir = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    const left = new THREE.Vector3(dir.z, 0, -dir.x);
    tmp.current.copy(cam).addScaledVector(dir, 1.1).addScaledVector(left, 0.45).setY(cam.y - 0.35);
    g.current.position.lerp(tmp.current, Math.min(1, dt * 2));
    g.current.lookAt(cam.x, g.current.position.y, cam.z);
  });
  return (
    <group ref={g}>
      <mesh>
        <planeGeometry args={[0.7, 0.3]} />
        <meshBasicMaterial map={tex} toneMapped={false} transparent />
      </mesh>
      {open?.choices?.map((c, i) => (
        <Button3D key={`${open.id}-${i}`} label={c} pos={[0, -0.2 - i * 0.1, 0]} w={0.7} h={0.085} onPress={() => choose(open.id, i)} />
      ))}
    </group>
  );
}
