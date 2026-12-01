
import { useFrame, useThree } from '@react-three/fiber';
import { Scroll, ScrollControls, useScroll } from '@react-three/drei';

function CorridorScene() {
  const scroll = useScroll();
  const camera = useThree((state) => state.camera);

  useFrame(() => {
    const targetZ = 8 - scroll.offset * 35;

    const nextZ =
      camera.position.z +
      (targetZ - camera.position.z) * 0.06;

    camera.position.set(0, 2.2, nextZ);
  });

  return (
    <>
      {/* FLOOR */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -15]}
        receiveShadow
      >
        <planeGeometry args={[8, 60]} />
        <meshStandardMaterial
          color="#e9e9e9"
          roughness={0.7}
        />
      </mesh>

      {/* CEILING */}
      <mesh position={[0, 6, -15]}>
        <boxGeometry args={[8, 0.2, 60]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>

      {/* LEFT WALL */}
      <mesh position={[-4, 3, -15]}>
        <boxGeometry args={[0.2, 6, 60]} />
        <meshStandardMaterial color="#f4f4f4" />
      </mesh>

      {/* RIGHT WALL */}
      <mesh position={[4, 3, -15]}>
        <boxGeometry args={[0.2, 6, 60]} />
        <meshStandardMaterial color="#f4f4f4" />
      </mesh>

      {/* END WALL */}
      <mesh position={[0, 3, -45]}>
        <boxGeometry args={[8, 6, 0.2]} />
        <meshStandardMaterial color="#eeeeee" />
      </mesh>

      {/* CEILING LIGHTS */}
      {Array.from({ length: 12 }).map((_, i) => (
        <group key={i} position={[0, 5.7, 5 - i * 5]}>
          <mesh>
            <boxGeometry args={[2, 0.03, 0.5]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          <pointLight
            intensity={25}
            distance={12}
            decay={2}
          />
        </group>
      ))}
    </>
  );
}

export default function Corridor() {
  return (
    <ScrollControls pages={4} damping={0.2}>
      <CorridorScene />

      {/* Invisible scroll area */}
      <Scroll html>
        <div
          style={{
            width: '1px',
            height: '400vh',
            pointerEvents: 'none',
          }}
        />
      </Scroll>
    </ScrollControls>
  );
}
