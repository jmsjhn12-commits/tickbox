"use client";
// A porcelain 3×3 cube that turns one layer per second, the way a session is billed.
// Idle spin, pointer-parallax tilt, a slow float, and scroll-linked rotation/scale as the hero leaves.
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { stage } from "@/lib/motion";

type Turn = { axis: "x" | "y" | "z"; layer: number; dir: number; t0: number };
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const TURN_MS = 640;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const SNAP = Math.PI / 2;

function Cubies({ still }: { still: boolean }) {
  const outer = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const pivot = useMemo(() => new THREE.Group(), []);
  const cubies = useRef<THREE.Object3D[]>([]);
  const turn = useRef<Turn | null>(null);
  const last = useRef(-1000);
  const lastAxis = useRef<string>("");
  const tilt = useRef({ x: 0, y: 0 });
  const positions = useMemo(() => {
    const p: [number, number, number][] = [];
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) p.push([x, y, z]);
    return p;
  }, []);
  const tmpE = useMemo(() => new THREE.Euler(), []);

  useEffect(() => { spin.current?.add(pivot); }, [pivot]);

  useFrame((state, dt) => {
    const o = outer.current, g = spin.current;
    if (!o || !g) return;
    const t = state.clock.elapsedTime;
    const p = stage.heroProgress;
    // pointer tilt, eased
    const k = 1 - Math.pow(0.001, dt);
    tilt.current.x += ((still ? 0 : stage.pointer.y * 0.28) - tilt.current.x) * k;
    tilt.current.y += ((still ? 0 : stage.pointer.x * 0.4) - tilt.current.y) * k;
    o.rotation.x = 0.5 + tilt.current.x + p * 0.9;
    o.rotation.z = p * 0.35;
    o.position.y = (still ? 0 : Math.sin(t * 1.1) * 0.12) + p * 0.6;
    o.scale.setScalar(1 - p * 0.28);
    g.rotation.y += dt * (still ? 0 : 0.16) + 0;
    o.rotation.y = 0.65 + tilt.current.y + p * 1.6;

    const now = t * 1000;
    if (!turn.current && now - last.current >= 1000) {
      const axes = (["x", "y", "z"] as const).filter((a) => a !== lastAxis.current);
      const axis = axes[Math.floor(Math.random() * axes.length)];
      const layer = [-1, 0, 1][Math.floor(Math.random() * 3)];
      lastAxis.current = axis;
      turn.current = { axis, layer, dir: Math.random() < 0.5 ? 1 : -1, t0: now };
      last.current = now;
      pivot.rotation.set(0, 0, 0);
      pivot.updateMatrixWorld();
      for (const c of cubies.current) if (Math.round(c.position[axis]) === layer) pivot.attach(c);
    }
    const tr = turn.current;
    if (!tr) return;
    const kk = Math.min(1, (now - tr.t0) / TURN_MS);
    pivot.setRotationFromAxisAngle(AXES[tr.axis], ease(kk) * SNAP * tr.dir);
    if (kk >= 1) {
      pivot.updateMatrixWorld();
      for (const c of [...pivot.children]) {
        g.attach(c);
        c.position.set(Math.round(c.position.x), Math.round(c.position.y), Math.round(c.position.z));
        tmpE.setFromQuaternion(c.quaternion);
        c.rotation.set(Math.round(tmpE.x / SNAP) * SNAP, Math.round(tmpE.y / SNAP) * SNAP, Math.round(tmpE.z / SNAP) * SNAP);
      }
      pivot.rotation.set(0, 0, 0);
      turn.current = null;
    }
  });

  return (
    <group ref={outer}>
      <group ref={spin}>
        {positions.map((p, i) => (
          <RoundedBox key={i} ref={(m) => { if (m) cubies.current[i] = m; }} args={[0.93, 0.93, 0.93]} radius={0.14} smoothness={5} position={p}>
            <meshPhysicalMaterial color={i % 7 === 3 ? "#e2e2e2" : "#f4f4f4"} roughness={0.38} clearcoat={0.55} clearcoatRoughness={0.32} sheen={0.3} sheenColor="#ffffff" />
          </RoundedBox>
        ))}
      </group>
    </group>
  );
}

export default function Cube3D({ still = false }: { still?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { setVisible(e.isIntersecting); if (e.isIntersecting) setMounted(true); }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap} className="size-full">
      {mounted && (
        <Canvas dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0, 9], fov: 34 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[4, 6, 5]} intensity={1.7} />
          <directionalLight position={[-5, -2, -4]} intensity={0.4} />
          <Cubies still={still} />
          <ContactShadows position={[0, -2.6, 0]} opacity={0.32} scale={10} blur={2.8} far={5} frames={still ? 1 : Infinity} />
          <Environment resolution={128} frames={1}>
            <Lightformer intensity={2.2} position={[0, 4, 3]} scale={[8, 3, 1]} />
            <Lightformer intensity={0.9} position={[-4, 0, 2]} scale={[3, 6, 1]} />
            <Lightformer intensity={0.6} position={[4, -1, -3]} scale={[3, 6, 1]} />
          </Environment>
        </Canvas>
      )}
    </div>
  );
}
