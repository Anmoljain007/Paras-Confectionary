import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, RoundedBox, Text } from "@react-three/drei";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

function StoryChocolate({ groupRef }) {
  const pieces = [];

  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      pieces.push(
        <RoundedBox
          key={`${row}-${column}`}
          position={[(column - 1.5) * 0.95, (1 - row) * 0.62, 0]}
          args={[0.9, 0.55, 0.28]}
          radius={0.08}
          smoothness={5}
        >
          <meshStandardMaterial
            color="#4a1d12"
            roughness={0.2}
            metalness={0.04}
          />
        </RoundedBox>
      );
    }
  }

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.z +=
      (state.pointer.x * 0.08 - groupRef.current.rotation.z) * 0.025;
  });

  return <group ref={groupRef} scale={1.35}>{pieces}</group>;
}

function StoryScene({ groupRef }) {
  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[4, 5, 6]} intensity={3} />
      <pointLight position={[-4, 1, 3]} intensity={1.5} />
      <Environment preset="studio" />
      <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.35}>
        <StoryChocolate groupRef={groupRef} />
      </Float>
      <Text
        position={[0, -1.7, 0]}
        fontSize={0.18}
        color="#ec0870"
        anchorX="center"
        anchorY="middle"
      >
        PARAS CONFECTIONARY
      </Text>
    </>
  );
}

export default function ScrollStory3D() {
  const sectionRef = useRef(null);
  const sceneRef = useRef(null);
  const groupRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const group = groupRef.current;
    if (!section || !group) return;

    const ctx = gsap.context(() => {
      gsap.set(group.position, { x: 0, y: 0, z: 0 });
      gsap.set(group.rotation, { x: 0.18, y: -0.35, z: 0 });

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.2,
        },
      });

      timeline
        .to(group.rotation, { y: 0.65, x: -0.12, duration: 1 })
        .to(group.position, { x: 1.35, z: 0.6, duration: 1 }, "<")
        .to(group.rotation, { y: 2.2, z: 0.2, duration: 1 })
        .to(group.position, { x: -1.25, y: 0.35, z: 0.25, duration: 1 }, "<")
        .to(group.rotation, { y: 3.7, x: 0.22, z: -0.15, duration: 1 })
        .to(group.position, { x: 0, y: -0.1, z: 0, duration: 1 }, "<");
    }, section);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="scroll-story" aria-label="Paras confectionary story">
      <div className="scroll-story-sticky">
        <div ref={sceneRef} className="scroll-story-canvas">
          <Canvas camera={{ position: [0, 0, 6], fov: 38 }}>
            <StoryScene groupRef={groupRef} />
          </Canvas>
        </div>

        <div className="scroll-story-copy">
          <div className="story-step story-step-one">
            <span>01 · CRAFTED</span>
            <h2>Start with something special.</h2>
            <p>Premium ingredients, careful recipes and a little imagination.</p>
          </div>
          <div className="story-step story-step-two">
            <span>02 · MADE FRESH</span>
            <h2>Every layer tells a story.</h2>
            <p>From the first mix to the final finish, freshness stays at the center.</p>
          </div>
          <div className="story-step story-step-three">
            <span>03 · DELIVERED</span>
            <h2>Sweetness, ready for your moment.</h2>
            <p>Choose your favourite treat and bring a little celebration home.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
