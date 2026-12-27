import { Canvas } from '@react-three/fiber';
import { XR, type XRStore } from '@react-three/xr';
import * as THREE from 'three';
import { useLab } from '../store';
import { Player, walkTo } from './Player';
import { Lights, Room } from './Room';
import { Stands, ZoneSigns } from './Stands';
import { Soly } from './Soly';
import { Station } from './Station';
import { TutorBoard } from './TutorBoard';

export function Lab({ xr }: { xr: XRStore }) {
  const inXR = useLab((s) => s.inXR);
  return (
    <Canvas camera={{ fov: 70, near: 0.05, far: 60, position: [0, 1.6, 5.2] }} dpr={[1, 1.5]} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }}>
      <color attach="background" args={['#e9ecee']} />
      <XR store={xr}>
        <Lights />
        <Room onFloor={walkTo} onTeleport={walkTo} />
        <ZoneSigns />
        <Stands />
        <Station />
        <Player />
        <Soly />
        {inXR && <TutorBoard />}
      </XR>
    </Canvas>
  );
}
