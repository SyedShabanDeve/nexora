import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { coreFragment, coreVertex } from "./coreShader";

const ICE = new THREE.Color("#16bfe4");
const VIOLET = new THREE.Color("#7c66f5");
const RIM = new THREE.Color("#9fefff");

/* ------------------------------------------------------------------ */
/* The core itself                                                     */
/* ------------------------------------------------------------------ */

function Core() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const mesh = useRef<THREE.Mesh>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.22 },
      uSpeed: { value: 0.35 },
      uColorA: { value: ICE },
      uColorB: { value: VIOLET },
      uColorRim: { value: RIM },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (mat.current) mat.current.uniforms.uTime.value += delta;
    if (mesh.current) {
      mesh.current.rotation.y += delta * 0.12;
      mesh.current.rotation.x += delta * 0.04;
    }
  });

  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[1.35, 64]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={coreVertex}
        fragmentShader={coreFragment}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Containment wireframe                                               */
/* ------------------------------------------------------------------ */

function Shell() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y -= delta * 0.06;
    ref.current.rotation.z += delta * 0.02;
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[2.05, 2]} />
      <meshBasicMaterial
        color="#7fe9ff"
        wireframe
        transparent
        opacity={0.075}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Orbital passes                                                      */
/* ------------------------------------------------------------------ */

function Ring({
  radius,
  tilt,
  speed,
  color,
  opacity,
}: {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  color: string;
  opacity: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z += delta * speed;
  });
  return (
    <mesh ref={ref} rotation={tilt}>
      <torusGeometry args={[radius, 0.004, 6, 200]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Dust field                                                          */
/* ------------------------------------------------------------------ */

function Dust({ count = 1400 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Shell distribution keeps the middle clear so the core stays readable.
      const r = 2.6 + Math.pow(Math.random(), 0.6) * 4.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.62;
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [count]);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.022;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.08;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.018}
        color="#8fd8ff"
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Pointer parallax                                                    */
/* ------------------------------------------------------------------ */

function Rig({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const { pointer } = useThree();

  useFrame((_, delta) => {
    if (!group.current) return;
    const k = 1 - Math.pow(0.001, delta); // frame-rate independent lerp
    group.current.rotation.y += (pointer.x * 0.28 - group.current.rotation.y) * k;
    group.current.rotation.x += (-pointer.y * 0.2 - group.current.rotation.x) * k;
  });

  return <group ref={group}>{children}</group>;
}

/* ------------------------------------------------------------------ */

export default function CoreScene({
  className,
  quality = "high",
}: {
  className?: string;
  /** "low" halves the dust count and pixel ratio for weaker GPUs. */
  quality?: "high" | "low";
}) {
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(true);
  const low = quality === "low";

  // A WebGL canvas keeps redrawing forever unless told otherwise. Freeze the
  // loop the moment the hero leaves the viewport or the tab is backgrounded —
  // this is the difference between an idle fan and a quiet one.
  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => setLive(entry.isIntersecting && !document.hidden),
      { threshold: 0.01 },
    );
    io.observe(el);

    const onVisibility = () => setLive(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div ref={host} className={className}>
      <Canvas
        frameloop={live ? "always" : "never"}
        dpr={low ? [1, 1.25] : [1, 1.75]}
        camera={{ position: [0, 0, 6.2], fov: 42 }}
        gl={{
          antialias: !low,
          alpha: true,
          powerPreference: "high-performance",
          stencil: false,
        }}
        performance={{ min: 0.5 }}
      >
        <Rig>
          <Core />
          <Shell />
          <Dust count={low ? 600 : 1400} />
          <Ring radius={2.75} tilt={[1.32, 0.2, 0]} speed={0.16} color="#45d9f8" opacity={0.5} />
          <Ring radius={3.35} tilt={[1.05, -0.5, 0.4]} speed={-0.1} color="#9c8dff" opacity={0.38} />
          {!low && (
            <Ring radius={4.1} tilt={[1.5, 0.6, -0.3]} speed={0.06} color="#7fe9ff" opacity={0.18} />
          )}
        </Rig>
      </Canvas>
    </div>
  );
}
