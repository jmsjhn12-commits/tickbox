"use client";
// The Tickbox agent in 3D: a glossy black android head with a dark glass visor. Its LED row sweeps when idle,
// fills like a seconds meter while working, and turns into happy eyes when the receipt lands.
// Chrome ear discs, a glowing antenna, ringed neck and dark shoulders. The head turns toward the pointer.
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { reduced } from "@/lib/motion";

export type Mood = "idle" | "work" | "happy";
const GREEN = new THREE.Color("#2fd683");
const LEDS = 11;

const pointer = { x: 0, y: 0 }; // shared, normalised to the robot's own box

function Bot({ mood, still }: { mood: Mood; still: boolean }) {
  const head = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const leds = useRef<(THREE.Mesh | null)[]>([]);
  const eyes = useRef<THREE.Group>(null);
  const tip = useRef<THREE.MeshStandardMaterial>(null);
  const ear = useRef<(THREE.Mesh | null)[]>([]);
  const look = useRef({ x: 0, y: 0 });
  const blink = useRef({ next: 2, until: 0 });
  const mats = useMemo(() => ({
    shell: new THREE.MeshPhysicalMaterial({ color: "#121215", metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#020203", metalness: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: "#d4d4da", metalness: 1, roughness: 0.18, clearcoat: 1 }),
    gunmetal: new THREE.MeshPhysicalMaterial({ color: "#7c7c86", metalness: 1, roughness: 0.32, clearcoat: 0.6 }),
    dark: new THREE.MeshStandardMaterial({ color: "#1b1b1f", metalness: 0.6, roughness: 0.35 }),
    fabric: new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.92, metalness: 0 }),
  }), []);
  const ledMats = useMemo(() => Array.from({ length: LEDS }, () => new THREE.MeshStandardMaterial({ color: "#0a1a12", emissive: GREEN, emissiveIntensity: 0 })), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const k = 1 - Math.pow(0.002, dt);
    // look toward the pointer; rest pose faces the box on the right
    look.current.x += ((still ? 0 : pointer.y * -0.22) - look.current.x) * k;
    look.current.y += ((still ? 0.38 : 0.38 + pointer.x * 0.5) - look.current.y) * k;
    if (head.current) {
      head.current.rotation.x = look.current.x + (mood === "happy" && !still ? Math.sin(t * 6) * 0.05 : 0);
      head.current.rotation.y = look.current.y;
      head.current.position.y = 0.55 + (still ? 0 : Math.sin(t * (mood === "work" ? 3 : 1.4)) * 0.03);
    }
    if (body.current) body.current.rotation.y = look.current.y * 0.25;

    // blink: the whole LED row dims briefly
    if (t > blink.current.next) { blink.current.until = t + 0.13; blink.current.next = t + 3 + Math.random() * 3; }
    const dim = t < blink.current.until ? 0.08 : 1;

    const showEyes = mood === "happy";
    if (eyes.current) eyes.current.visible = showEyes;
    ledMats.forEach((m, i) => {
      let v = 0;
      if (showEyes) v = 0;
      else if (mood === "work") v = (Math.floor(t * 5) % (LEDS + 2)) >= i ? 1.5 : 0.18;          // fills like a meter
      else { const p = (Math.sin(t * 1.8) * 0.5 + 0.5) * (LEDS - 1); v = Math.max(0.12, 1.5 - Math.abs(p - i) * 0.8); } // sweep
      m.emissiveIntensity = still ? 1.2 : v * dim;
    });
    if (tip.current) tip.current.emissiveIntensity = mood === "work" ? 1.5 + Math.sin(t * 10) * 1.2 : mood === "happy" ? 2.2 : 0.6;
    ear.current.forEach((e) => { if (e) e.rotation.y += dt * (mood === "work" ? 4 : 0.8); });
  });

  return (
    <group position={[0, -0.25, 0]}>
      {/* shoulders */}
      <group ref={body}>
        <RoundedBox args={[2.9, 1.25, 1.5]} radius={0.55} smoothness={6} position={[0, -1.55, 0]} material={mats.fabric} />
        <mesh position={[0, -0.96, 0.05]} material={mats.fabric}><torusGeometry args={[0.52, 0.17, 16, 40]} /></mesh>
      </group>
      {/* neck with chrome rings */}
      <mesh position={[0, -0.62, 0]} material={mats.dark}><cylinderGeometry args={[0.27, 0.32, 0.6, 32]} /></mesh>
      {[-0.42, -0.58, -0.74].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}><torusGeometry args={[0.31, 0.028, 12, 48]} /></mesh>)}

      <group ref={head} position={[0, 0.55, 0]}>
        <mesh material={mats.shell} scale={[1, 1, 0.98]}><capsuleGeometry args={[0.74, 0.32, 24, 64]} /></mesh>
        {/* crown seam */}
        <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}><torusGeometry args={[0.3, 0.016, 10, 48]} /></mesh>
        <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gunmetal}><torusGeometry args={[0.735, 0.012, 8, 96]} /></mesh>
        {/* visor: dark glass slab on the face, LED row behind its surface */}
        <RoundedBox args={[1.38, 0.46, 0.42]} radius={0.19} smoothness={8} position={[0, 0.06, 0.56]} material={mats.glass} />
        <pointLight position={[0, 0.06, 1.1]} color="#5ee0a0" intensity={mood === "idle" ? 0.6 : 1.4} distance={1.6} decay={2} />
        {Array.from({ length: LEDS }, (_, i) => (
          <mesh key={i} ref={(m) => { leds.current[i] = m; }} position={[-0.475 + i * 0.095, 0.06, 0.775]} material={ledMats[i]}>
            <boxGeometry args={[0.05, 0.17, 0.01]} />
          </mesh>
        ))}
        <group ref={eyes} position={[0, 0.03, 0.78]} visible={false}>
          {[-0.24, 0.24].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.13, 0.03, 8, 24, Math.PI]} />
              <meshStandardMaterial color="#0a1a12" emissive={GREEN} emissiveIntensity={1.6} />
            </mesh>
          ))}
        </group>
        {/* mouth grille */}
        {[-0.15, -0.05, 0.05, 0.15].map((x) => <mesh key={x} position={[x, -0.4, 0.7]} rotation={[-0.3, 0, 0]} material={mats.gunmetal}><boxGeometry args={[0.045, 0.14, 0.03]} /></mesh>)}
        {/* ear discs */}
        {[-1, 1].map((s, i) => (
          <group key={s} position={[s * 0.74, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh material={mats.gunmetal}><cylinderGeometry args={[0.28, 0.3, 0.12, 48]} /></mesh>
            <mesh position={[0, s * 0.062, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}><torusGeometry args={[0.25, 0.014, 8, 48]} /></mesh>
            <mesh ref={(m) => { ear.current[i] = m; }} position={[0, s * 0.055, 0]} material={mats.dark}><cylinderGeometry args={[0.17, 0.17, 0.03, 6]} /></mesh>
            <mesh position={[0, s * 0.075, 0]}><cylinderGeometry args={[0.06, 0.06, 0.02, 20]} /><meshStandardMaterial color="#0a1a12" emissive={GREEN} emissiveIntensity={1.4} /></mesh>
          </group>
        ))}
        {/* antenna */}
        <mesh position={[0.3, 1.08, -0.12]} material={mats.chrome}><cylinderGeometry args={[0.02, 0.028, 0.4, 12]} /></mesh>
        <mesh position={[0.3, 1.31, -0.12]}><sphereGeometry args={[0.075, 24, 24]} /><meshStandardMaterial ref={tip} color="#0a1a12" emissive={GREEN} emissiveIntensity={0.6} /></mesh>
      </group>
    </group>
  );
}

export function Robot({ mood = "idle", size = 220, chest, className = "" }: { mood?: Mood; size?: number; chest?: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(false);
  useEffect(() => {
    setStill(reduced());
    const el = wrap.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { setVisible(e.isIntersecting); if (e.isIntersecting) setOn(true); }, { rootMargin: "200px" });
    io.observe(el);
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 600));
      pointer.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.35)) / 400));
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { io.disconnect(); removeEventListener("pointermove", move); };
  }, []);
  return (
    <div ref={wrap} className={`relative ${className}`} style={{ width: size, height: size * 1.15 }}>
      {on && (
        <Canvas dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0.1, 6.4], fov: 32 }} gl={{ antialias: true, alpha: true }}>
          <ambientLight intensity={0.35} />
          <directionalLight position={[3, 4, 5]} intensity={1.6} />
          <directionalLight position={[-4, 2, -3]} intensity={2.2} color="#ffffff" />{/* rim */}
          <Bot mood={mood} still={still} />
          <ContactShadows position={[0, -2.45, 0]} opacity={0.35} scale={6} blur={2.4} far={3} />
          <Environment resolution={128} frames={1}>
            <Lightformer intensity={2.4} position={[0, 4, 3]} scale={[6, 2, 1]} />
            <Lightformer intensity={1.4} position={[-4, 1, 1]} scale={[2, 5, 1]} />
            <Lightformer intensity={2} position={[4, 0, -2]} scale={[2, 5, 1]} />
            <Lightformer intensity={0.8} position={[0, -3, 2]} scale={[5, 1, 1]} />
          </Environment>
        </Canvas>
      )}
      {chest && (
        <span className="absolute right-[14%] bottom-[16%] flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0a0a0b] px-2 py-1 font-mono text-[10px] text-[#5ee0a0] shadow-lift">
          <span className={`size-1.5 rounded-full bg-[#5ee0a0] ${mood === "work" ? "animate-pulse" : ""}`} />{chest}
        </span>
      )}
    </div>
  );
}
