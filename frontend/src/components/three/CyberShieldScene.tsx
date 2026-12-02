import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function createShieldShape(scale = 1): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.42 * scale);
  shape.lineTo(1.04 * scale, 0.98 * scale);
  shape.quadraticCurveTo(1.08 * scale, -0.18 * scale, 0, -1.42 * scale);
  shape.quadraticCurveTo(-1.08 * scale, -0.18 * scale, -1.04 * scale, 0.98 * scale);
  shape.closePath();
  return shape;
}

function ShieldNetworkRays({
  accentColor,
  animate,
}: {
  accentColor: string;
  animate: boolean;
}) {
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const rays = useMemo(() => {
    const dirs: Array<[number, number, number]> = [
      [2.1, 0.9, -0.5],
      [-2.1, 0.85, -0.4],
      [1.95, -0.95, 0.3],
      [-1.95, -0.9, 0.4],
      [0.3, 1.85, -0.6],
      [-0.4, -1.75, -0.5],
    ];
    return dirs.map((end, idx) => {
      const start = new THREE.Vector3(0, 0, 0);
      const target = new THREE.Vector3(...end);
      const mid = start.clone().lerp(target, 0.5).add(new THREE.Vector3(0, 0.25, 0.25));
      const curve = new THREE.QuadraticBezierCurve3(start, mid, target);
      return {
        curve,
        points: curve.getPoints(24),
        target: end,
        speed: 0.45 + idx * 0.08,
        offset: idx * 0.21,
      };
    });
  }, []);

  useFrame((state) => {
    if (!animate) return;
    const t = state.clock.elapsedTime;
    rays.forEach((ray, idx) => {
      const mesh = pulseRefs.current[idx];
      if (!mesh) return;
      const u = (t * ray.speed + ray.offset) % 1;
      mesh.position.copy(ray.curve.getPoint(u));
    });
  });

  return (
    <group>
      {rays.map((ray, idx) => (
        <React.Fragment key={idx}>
          <Line points={ray.points} color={accentColor} lineWidth={1.1} transparent opacity={0.35} />
          <mesh position={ray.target}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#22d3ee' : '#a855f7'} />
          </mesh>
          <mesh
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshBasicMaterial color="#67e8f9" />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
}

function ShieldAssembly({
  hovered,
  threatLevel,
  animate,
}: {
  hovered: boolean;
  threatLevel: 'normal' | 'elevated' | 'critical';
  animate: boolean;
}) {
  const shieldGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const midRingRef = useRef<THREE.Mesh>(null);
  const threatOrbRef = useRef<THREE.Group>(null);

  const primaryColor =
    threatLevel === 'critical' ? '#f43f5e' : threatLevel === 'elevated' ? '#f59e0b' : '#22d3ee';

  const { outerGeo, innerGeo, wireGeo, innerWireGeo } = useMemo(() => {
    const outer = new THREE.ExtrudeGeometry(createShieldShape(1), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    const inner = new THREE.ExtrudeGeometry(createShieldShape(0.68), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    return {
      outerGeo: outer,
      innerGeo: inner,
      wireGeo: new THREE.EdgesGeometry(outer, 15),
      innerWireGeo: new THREE.EdgesGeometry(inner, 15),
    };
  }, []);

  useFrame((state, delta) => {
    if (!animate) return;
    const t = state.clock.elapsedTime;
    if (shieldGroupRef.current) {
      shieldGroupRef.current.rotation.y += delta * (hovered ? 0.52 : 0.25);
      shieldGroupRef.current.rotation.x = Math.sin(t * 0.55) * 0.08 + state.pointer.y * 0.14;
      shieldGroupRef.current.rotation.z = state.pointer.x * -0.07;
    }
    if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.32;
    if (midRingRef.current) midRingRef.current.rotation.z -= delta * 0.48;
    if (threatOrbRef.current) threatOrbRef.current.rotation.y -= delta * 0.65;
  });

  return (
    <group>
      <ShieldNetworkRays accentColor={primaryColor} animate={animate} />

      <group ref={shieldGroupRef}>
        <Float speed={animate ? 1.8 : 0} rotationIntensity={0.12} floatIntensity={0.3}>
          {/* Outer cyber armor shell */}
          <mesh geometry={outerGeo} position={[0, 0, -0.08]}>
            <meshStandardMaterial
              color="#072f4a"
              emissive={hovered ? '#22d3ee' : '#0891b2'}
              emissiveIntensity={hovered ? 0.72 : 0.36}
              metalness={0.86}
              roughness={0.18}
              transparent
              opacity={0.8}
            />
          </mesh>

          <lineSegments geometry={wireGeo} position={[0, 0, -0.08]}>
            <lineBasicMaterial color={hovered ? '#a5f3fc' : '#22d3ee'} transparent opacity={0.95} />
          </lineSegments>

          {/* Inner shield crest */}
          <mesh geometry={innerGeo} position={[0, 0, -0.05]}>
            <meshStandardMaterial
              color="#1e1b4b"
              emissive="#7c3aed"
              emissiveIntensity={0.5}
              metalness={0.75}
              roughness={0.22}
              transparent
              opacity={0.75}
            />
          </mesh>

          <lineSegments geometry={innerWireGeo} position={[0, 0, -0.05]}>
            <lineBasicMaterial color="#c084fc" transparent opacity={0.9} />
          </lineSegments>

          {/* AI Neural Core */}
          <mesh position={[0, 0.08, 0.22]}>
            <icosahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial
              color={primaryColor}
              emissive={primaryColor}
              emissiveIntensity={hovered ? 2.4 : 1.6}
              wireframe
            />
          </mesh>

          <mesh position={[0, 0.08, 0.22]}>
            <sphereGeometry args={[0.14, 18, 18]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        </Float>
      </group>

      {/* Orbital radar & defense rings */}
      <mesh ref={outerRingRef} rotation={[Math.PI / 2.25, 0.18, 0]}>
        <torusGeometry args={[1.82, 0.015, 12, 96]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
      </mesh>
      <mesh ref={midRingRef} rotation={[-Math.PI / 3.1, -0.32, 0]}>
        <torusGeometry args={[1.56, 0.012, 12, 84]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.48} />
      </mesh>

      {/* Orbiting threat intercept indicators */}
      <group ref={threatOrbRef}>
        {[0, 2.1, 4.2].map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 1.72, Math.sin(angle * 2) * 0.32, Math.sin(angle) * 1.72]}
          >
            <octahedronGeometry args={[0.065, 0]} />
            <meshBasicMaterial color={i === 0 ? primaryColor : '#38bdf8'} />
          </mesh>
        ))}
      </group>

      <pointLight color="#22d3ee" intensity={hovered ? 20 : 14} distance={9} />
      <pointLight position={[0, -1.2, 1.5]} color="#a855f7" intensity={8} distance={7} />
    </group>
  );
}

export default function CyberShieldScene({
  height = 360,
  threatLevel = 'normal',
  animationsEnabled = true,
}: {
  height?: number;
  threatLevel?: 'normal' | 'elevated' | 'critical';
  animationsEnabled?: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="relative w-full cursor-grab active:cursor-grabbing"
      style={{ height }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Canvas camera={{ position: [0, 0.1, 4.85], fov: 42 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.65} />
        <directionalLight position={[4, 5, 5]} intensity={1.9} color="#7dd3fc" />
        <directionalLight position={[-4, -3, 3]} intensity={1.1} color="#c084fc" />
        <Sparkles
          count={animationsEnabled ? 64 : 18}
          scale={[5.2, 4.6, 3.2]}
          size={1.8}
          speed={animationsEnabled ? 0.38 : 0}
          color="#22d3ee"
          opacity={0.6}
        />
        <ShieldAssembly
          hovered={hovered}
          threatLevel={threatLevel}
          animate={animationsEnabled}
        />
        <OrbitControls enableZoom={false} enablePan={false} enableDamping dampingFactor={0.07} />
      </Canvas>
    </div>
  );
}
