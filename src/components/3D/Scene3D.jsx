import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useRef } from "react";

function ChocolatePiece({ position }) {
  return (
    <RoundedBox
      position={position}
      args={[0.9, 0.55, 0.28]}
      radius={0.08}
      smoothness={4}
    >
      <meshStandardMaterial
        color="#3b160d"
        roughness={0.22}
        metalness={0.05}
      />
    </RoundedBox>
  );
}

function ChocolateBar() {
  const groupRef = useRef();

  useFrame((state) => {
    if (!groupRef.current) return;

    const mouseX = state.pointer.x;
    const mouseY = state.pointer.y;

    // Smooth mouse-follow rotation
    groupRef.current.rotation.y +=
      (mouseX * 0.65 - groupRef.current.rotation.y) * 0.05;

    groupRef.current.rotation.x +=
      (-mouseY * 0.35 - groupRef.current.rotation.x) * 0.05;

    // Floating animation
    groupRef.current.position.y =
      Math.sin(state.clock.elapsedTime * 1.4) * 0.12;
  });

  const pieces = [];

  // 3 rows × 4 columns
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      pieces.push(
        <ChocolatePiece
          key={`${row}-${column}`}
          position={[
            (column - 1.5) * 0.95,
            (1 - row) * 0.62,
            0,
          ]}
        />
      );
    }
  }

  return (
    <group
      ref={groupRef}
      rotation={[0.15, 0.25, 0]}
      scale={1.25}
    >
      {pieces}
    </group>
  );
}

export default function Scene3D() {
  return (
    <div
      style={{
        width: "100%",
        height: "500px",
      }}
    >
      <Canvas
        camera={{
          position: [0, 0, 6],
          fov: 42,
        }}
      >
        <ambientLight intensity={1.1} />

        <directionalLight
          position={[5, 5, 5]}
          intensity={3}
        />

        <pointLight
          position={[-4, 2, 4]}
          intensity={1.5}
        />

        <pointLight
          position={[4, -2, 2]}
          intensity={0.8}
        />

        <ChocolateBar />
      </Canvas>
    </div>
  );
}