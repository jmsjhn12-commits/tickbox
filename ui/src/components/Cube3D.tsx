"use client";
// A dark machined 3×3 cube with a glowing core that leaks through the seams, two elliptical orbits with beads,
// pointer-parallax tilt and a slow float. Layers turn only when the cube is clicked.
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Edges, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { stage } from "@/lib/motion";

type Turn = { axis: "x" | "y" | "z"; layer: number; dir: number; t0: number };
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const TURN_MS = 950;
const kick = { n: 0, done: 0 }; // clicks queue a turn
const LIGHT = new Set([4, 10, 16, 22]); // a few lighter graphite cubies for contrast

// soft radial glow sprite for the core
function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,.85)"); r.addColorStop(0.45, "rgba(235,240,255,.25)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// an ellipse orbit: thin line + beads that travel along it
function Orbit({ rx, ry, rot, speed, beads, still }: { rx: number; ry: number; rot: [number, number, number]; speed: number; beads: number[]; still: boolean }) {
  const line = useMemo(() => {
    const pts = new THREE.EllipseCurve(0, 0, rx, ry, 0, Math.PI * 2).getPoints(160).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: "#111111", transparent: true, opacity: 0.85 }));
  }, [rx, ry]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    const t = still ? 0 : state.clock.elapsedTime * speed;
    beads.forEach((b, i) => { const m = refs.current[i]; if (m) m.position.set(Math.cos(t + b) * rx, Math.sin(t + b) * ry, 0); });
  });
  return (
    <group rotation={rot}>
      <primitive object={line} />
      {beads.map((b, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={[Math.cos(b) * rx, Math.sin(b) * ry, 0]}>
          <sphereGeometry args={[0.13, 24, 24]} /><meshPhysicalMaterial color="#0d0d0d" clearcoat={1} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}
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
  const glow = useRef<THREE.Sprite>(null);
  const core = useRef<THREE.PointLight>(null);
  const tex = useMemo(() => (typeof document === "undefined" ? null : glowTexture()), []);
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
    o.rotation.x = 0.5 + tilt.current.x + p * 0.15;
    o.rotation.z = 0;
    o.position.y = (still ? 0 : Math.sin(t * 1.1) * 0.12) + p * 0.6;
    o.scale.setScalar(1 - p * 0.28);
    // the core breathes
    const pulse = still ? 1 : 1 + Math.sin(t * 1.6) * 0.08;
    if (glow.current) glow.current.scale.setScalar(3.4 * pulse);
    if (core.current) core.current.intensity = 14 * pulse;
    o.rotation.y = 0.65 + tilt.current.y + p * 0.25;

    const now = t * 1000;
    // no automatic shuffling: a layer turns only when someone clicks the cube
    if (!turn.current && kick.n > kick.done) {
      kick.done = kick.n;
      // mostly horizontal turns (easy on the eye), now and then a vertical one
      const axis = Math.random() < 0.7 ? "y" : (lastAxis.current === "x" ? "z" : "x");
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
          <RoundedBox key={i} ref={(m) => { if (m) cubies.current[i] = m; }} args={[0.86, 0.86, 0.86]} radius={0.07} smoothness={3} position={p}>
            {LIGHT.has(i)
              ? <meshPhysicalMaterial color="#4a4a4f" metalness={0.75} roughness={0.28} clearcoat={1} clearcoatRoughness={0.15} />
              : <meshPhysicalMaterial color="#1a1a1d" metalness={0.8} roughness={0.24} clearcoat={1} clearcoatRoughness={0.12} />}
            <Edges threshold={20} color="#bdbdc4" />
          </RoundedBox>
        ))}
        {/* glowing core, visible through the seams */}
        <mesh><sphereGeometry args={[0.62, 32, 32]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <pointLight ref={core} position={[0, 0, 0]} intensity={14} distance={4.5} decay={1.6} color="#f2f5ff" />
      </group>
      {tex && (
        <sprite ref={glow} scale={3.4} renderOrder={10}>
          <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} opacity={0.5} blending={THREE.AdditiveBlending} />
        </sprite>
      )}
      <Orbit rx={3.1} ry={1.55} rot={[1.15, 0.35, 0.55]} speed={0.35} beads={[0.4, 3.6]} still={still} />
      <Orbit rx={2.9} ry={1.25} rot={[-0.9, -0.5, -0.35]} speed={-0.28} beads={[1.9, 5.0]} still={still} />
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
    <div ref={wrap} className="size-full cursor-pointer" title="Click to turn a layer" onPointerDown={() => { kick.n++; }}>
      {mounted && (
        <Canvas dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0, 10.4], fov: 34 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[4, 6, 5]} intensity={1.7} />
          <directionalLight position={[-5, -2, -4]} intensity={0.4} />
          <Cubies still={still} />
          <ContactShadows position={[0, -2.6, 0]} opacity={0.55} scale={11} blur={2.2} far={6} color="#000000" frames={still ? 1 : Infinity} />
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
