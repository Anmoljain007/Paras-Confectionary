import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import SmartImage from "./SmartImage.jsx";

gsap.registerPlugin(ScrollTrigger);

const CAKE_MODEL_URL = "/models/paras-signature-chocolate-cake.glb";
const STATIC_CAKE_IMAGE = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=88";

function LoadedSignatureCake({ scrollProgress, onLoaded }) {
  const group = useRef(null);
  const elapsed = useRef(0);
  const revealProgress = useRef(0);
  const { scene } = useGLTF(CAKE_MODEL_URL);
  useEffect(() => {
    const intro = gsap.to(revealProgress, { current: 1, duration: 0.62, ease: "power3.out" });
    onLoaded?.();
    return () => intro.kill();
  }, [onLoaded]);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = false;
      object.receiveShadow = false;
      object.frustumCulled = true;
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          material.needsUpdate = true;
          if ("roughness" in material && material.name.toLowerCase().includes("ganache")) {
            material.roughness = Math.min(material.roughness, 0.22);
          }
        });
      }
    });
    return clone;
  }, [scene]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const safeDelta = Math.min(delta, 0.04);
    elapsed.current += safeDelta * 1.85;
    const time = elapsed.current;
    const pointer = state.pointer;
    const scroll = scrollProgress.current;
    const targetY = pointer.x * 0.34 + scroll * 1.18 + Math.sin(time * 0.78) * 0.09;
    const targetX = -pointer.y * 0.15 + 0.035 + Math.sin(time * 0.56) * 0.026;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, targetY, 5.8, safeDelta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, targetX, 5.1, safeDelta);
    group.current.rotation.z = Math.sin(time * 0.92) * 0.028;
    group.current.position.y = Math.sin(time * 1.92) * 0.052;
    group.current.position.x = Math.sin(time * 0.72) * 0.016;
    const reveal = 0.84 + revealProgress.current * 0.07;
    const pulse = 1 + Math.sin(time * 1.18) * 0.009;
    group.current.scale.setScalar(reveal * pulse);
  });

  return (
    <group ref={group} scale={0.91}>
      {/* The GLB is authored Y-up. Its centre is offset so the cake sits naturally in the hero frame. */}
      <primitive object={model} position={[0, -1.2, 0]} />
    </group>
  );
}

function CakeLighting() {
  return (
    <>
      <ambientLight intensity={0.72} color="#fff0dc" />
      <hemisphereLight intensity={0.48} color="#ffe0b7" groundColor="#160906" />
      <directionalLight position={[4, 6, 5]} intensity={2.05} color="#ffe5c4" />
      <pointLight position={[-3.8, 2.1, 2.8]} intensity={1.55} color="#f6a55d" distance={9} />
      <pointLight position={[2.3, 3.7, -3.2]} intensity={1.8} color="#ffd69a" distance={10} />
    </>
  );
}

class CakeModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // Keep the storefront usable if a browser cannot load the WebGL model.
    console.warn("Paras 3D cake model could not be loaded; using the static product image.", error);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function CakeScene({ className = "" }) {
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState !== "hidden");
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [contextLost, setContextLost] = useState(false);
  const [canvasElement, setCanvasElement] = useState(null);
  const [modelFailed, setModelFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const scrollProgress = useRef(0);
  const onModelLoaded = useCallback(() => setModelLoaded(true), []);

  useEffect(() => {
    const hero = containerRef.current?.closest(".hero-section");
    if (!hero) return undefined;
    const trigger = ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: "bottom top",
      scrub: 0.7,
      onUpdate: (self) => { scrollProgress.current = self.progress; }
    });
    return () => trigger.kill();
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "80px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event) => setReducedMotion(event.matches);
    media.addEventListener?.("change", updatePreference);
    return () => media.removeEventListener?.("change", updatePreference);
  }, []);

  const onCreated = useCallback(({ gl }) => {
    gl.setClearColor("#000000", 0);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.08;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    setCanvasElement(gl.domElement);
  }, []);

  useEffect(() => {
    if (!canvasElement) return undefined;
    const handleContextLost = (event) => {
      event.preventDefault();
      setContextLost(true);
    };
    canvasElement.addEventListener("webglcontextlost", handleContextLost, false);
    return () => {
      canvasElement.removeEventListener("webglcontextlost", handleContextLost);
    };
  }, [canvasElement]);

  const showFallback = contextLost || modelFailed;

  return (
    <div className={`cake-scene ${className}`} ref={containerRef}>
      {!showFallback && (
        <Canvas
            dpr={[1, 1.3]}
            frameloop={visible && pageVisible && !reducedMotion ? "always" : "demand"}
            camera={{ position: [0, 0.1, 5.85], fov: 36, near: 0.1, far: 50 }}
            gl={{ alpha: true, antialias: false, powerPreference: window.innerWidth <= 760 ? "low-power" : "high-performance", stencil: false, depth: true, preserveDrawingBuffer: false }}
            performance={{ min: 0.65, max: 1, debounce: 250 }}
            onCreated={onCreated}
          >
            <CakeLighting />
            <CakeModelErrorBoundary onError={() => setModelFailed(true)}>
              <Suspense fallback={null}>
                <LoadedSignatureCake scrollProgress={scrollProgress} onLoaded={onModelLoaded} />
              </Suspense>
            </CakeModelErrorBoundary>
          </Canvas>
      )}
      {(showFallback || !modelLoaded) && (
        <div className={`cake-scene-fallback ${modelLoaded && !showFallback ? "is-loading-poster" : ""}`} aria-hidden={modelLoaded && !showFallback}>
          <SmartImage src={STATIC_CAKE_IMAGE} alt="Chocolate celebration cake" />
          {showFallback && <span>Signature chocolate cake</span>}
        </div>
      )}
    </div>
  );
}

