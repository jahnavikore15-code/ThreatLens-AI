import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls, Sparkles, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import type { GlobeThreatNode, Severity } from '../../types/threat';

const GLOBE_RADIUS = 1.44;
const SOC_HUB = { lat: 17.385, lon: 78.4867, label: 'SOC Core' };

const BASELINE_NODES: GlobeThreatNode[] = [
  { ip: '185.220.101.42', location: 'Amsterdam (Tor)', lat: 52.37, lon: 4.9, count: 6, risk_score: 92, severity: 'critical', blocked: false },
  { ip: '45.155.205.93', location: 'Moscow', lat: 55.76, lon: 37.62, count: 4, risk_score: 84, severity: 'high', blocked: false },
  { ip: '198.51.100.77', location: 'New York', lat: 40.71, lon: -74.01, count: 2, risk_score: 22, severity: 'low', blocked: false },
  { ip: '203.0.113.18', location: 'Singapore', lat: 1.35, lon: 103.82, count: 3, risk_score: 18, severity: 'low', blocked: false },
  { ip: '91.240.118.172', location: 'East Asia Node', lat: 39.04, lon: 125.76, count: 5, risk_score: 89, severity: 'critical', blocked: false },
];

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function severityColor(sev: Severity): string {
  if (sev === 'critical') return '#f43f5e';
  if (sev === 'high') return '#f59e0b';
  if (sev === 'medium') return '#a855f7';
  return '#22d3ee';
}

function ConnectionArc({
  start,
  end,
  color,
  speed,
  offset,
  animate,
}: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: string;
  speed: number;
  offset: number;
  animate: boolean;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.Mesh>(null);

  const { curve, points } = useMemo(() => {
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const dist = start.distanceTo(end);
    mid.normalize().multiplyScalar(GLOBE_RADIUS + Math.min(0.8, dist * 0.36));
    const bezier = new THREE.QuadraticBezierCurve3(start, mid, end);
    return { curve: bezier, points: bezier.getPoints(36) };
  }, [start, end]);

  useFrame((state) => {
    if (!animate) return;
    const t = (state.clock.elapsedTime * speed + offset) % 1;
    if (pulseRef.current) pulseRef.current.position.copy(curve.getPoint(t));
    if (trailRef.current) trailRef.current.position.copy(curve.getPoint((t + 0.94) % 1));
  });

  return (
    <group>
      <Line points={points} color={color} lineWidth={1.35} transparent opacity={0.5} />
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.028, 8, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={trailRef}>
        <sphereGeometry args={[0.017, 8, 8]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function ThreatMarker({
  node,
  position,
  onHover,
  onSelect,
  animate,
}: {
  node: GlobeThreatNode;
  position: THREE.Vector3;
  onHover: (n: GlobeThreatNode | null) => void;
  onSelect?: (n: GlobeThreatNode) => void;
  animate: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const color = severityColor(node.severity);
  const isUrgent = node.severity === 'critical' || node.severity === 'high';

  const spikePos = useMemo(
    () => position.clone().normalize().multiplyScalar(GLOBE_RADIUS + (isUrgent ? 0.14 : 0.08)),
    [position, isUrgent]
  );

  useFrame((state) => {
    if (!ringRef.current) return;
    const pulse = animate && isUrgent ? 1 + Math.sin(state.clock.elapsedTime * 4 + node.lat) * 0.45 : 1;
    ringRef.current.scale.setScalar(hovered ? pulse * 1.45 : pulse);
    ringRef.current.lookAt(0, 0, 0);
  });

  return (
    <group>
      <Line
        points={[position.toArray(), spikePos.toArray()]}
        color={color}
        lineWidth={isUrgent ? 1.8 : 1}
        transparent
        opacity={0.75}
      />
      <group position={position.toArray()}>
        <mesh
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            onHover(node);
          }}
          onPointerOut={() => {
            setHovered(false);
            onHover(null);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(node);
          }}
        >
          <sphereGeometry args={[isUrgent ? 0.05 : 0.034, 12, 12]} />
          <meshBasicMaterial color={hovered ? '#ffffff' : color} />
        </mesh>
        <mesh ref={ringRef}>
          <ringGeometry args={[0.058, 0.086, 20]} />
          <meshBasicMaterial color={color} side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function GlobeMesh({
  threats,
  onHoverNode,
  onSelectNode,
  paused,
  animate,
}: {
  threats: GlobeThreatNode[];
  onHoverNode: (n: GlobeThreatNode | null) => void;
  onSelectNode?: (n: GlobeThreatNode) => void;
  paused: boolean;
  animate: boolean;
}) {
  const globeRef = useRef<THREE.Group>(null);
  const hubPos = useMemo(() => latLonToVec3(SOC_HUB.lat, SOC_HUB.lon, GLOBE_RADIUS + 0.03), []);
  const nodes = threats.length > 0 ? threats : BASELINE_NODES;

  const surfaceDots = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const total = 110;
    for (let i = 0; i < total; i++) {
      const phi = Math.acos(-1 + (2 * i) / total);
      const theta = Math.sqrt(total * Math.PI) * phi;
      pts.push([
        GLOBE_RADIUS * 1.005 * Math.cos(theta) * Math.sin(phi),
        GLOBE_RADIUS * 1.005 * Math.sin(theta) * Math.sin(phi),
        GLOBE_RADIUS * 1.005 * Math.cos(phi),
      ]);
    }
    return pts;
  }, []);

  const mappedNodes = useMemo(
    () =>
      nodes.slice(0, 14).map((node, idx) => ({
        node,
        pos: latLonToVec3(node.lat ?? 20, node.lon ?? 0, GLOBE_RADIUS + 0.03),
        color: severityColor(node.severity),
        speed: node.severity === 'critical' ? 0.44 : 0.25,
        offset: idx * 0.19,
      })),
    [nodes]
  );

  useFrame((_, delta) => {
    if (globeRef.current && animate && !paused) {
      globeRef.current.rotation.y += delta * 0.14;
    }
  });

  return (
    <group ref={globeRef}>
      <Sphere args={[GLOBE_RADIUS - 0.02, 36, 36]}>
        <meshStandardMaterial color="#051326" metalness={0.5} roughness={0.55} transparent opacity={0.92} />
      </Sphere>

      <Sphere args={[GLOBE_RADIUS, 28, 28]}>
        <meshBasicMaterial color="#0ea5e9" wireframe transparent opacity={0.22} />
      </Sphere>

      {surfaceDots.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.011, 6, 6]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
        </mesh>
      ))}

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[GLOBE_RADIUS + 0.22, 0.008, 8, 96]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 3, 0.4, 0]}>
        <torusGeometry args={[GLOBE_RADIUS + 0.28, 0.006, 8, 96]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.25} />
      </mesh>

      {/* SOC Hub Marker */}
      <mesh position={hubPos.toArray()}>
        <sphereGeometry args={[0.06, 14, 14]} />
        <meshBasicMaterial color="#10b981" />
      </mesh>

      {mappedNodes.map(({ node, pos, color, speed, offset }) => (
        <React.Fragment key={node.ip}>
          <ThreatMarker
            node={node}
            position={pos}
            onHover={onHoverNode}
            onSelect={onSelectNode}
            animate={animate}
          />
          <ConnectionArc
            start={pos}
            end={hubPos}
            color={color}
            speed={speed}
            offset={offset}
            animate={animate}
          />
        </React.Fragment>
      ))}
    </group>
  );
}

export default function ThreatGlobeScene({
  threats = [],
  height = 310,
  animationsEnabled = true,
  onSelectThreat,
}: {
  threats?: GlobeThreatNode[];
  height?: number;
  animationsEnabled?: boolean;
  onSelectThreat?: (node: GlobeThreatNode) => void;
}) {
  const [hoveredNode, setHoveredNode] = useState<GlobeThreatNode | null>(null);
  const [interacting, setInteracting] = useState(false);
  const isSimulated = threats.length === 0;

  return (
    <div className="relative w-full cursor-grab active:cursor-grabbing" style={{ height }}>
      <Canvas camera={{ position: [0, 0.4, 4.35], fov: 42 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 4, 5]} intensity={1.6} color="#38bdf8" />
        <pointLight position={[-4, -2, 3]} intensity={6} color="#a855f7" />
        <Sparkles
          count={animationsEnabled ? 60 : 15}
          scale={5.2}
          size={1.4}
          speed={animationsEnabled ? 0.25 : 0}
          color="#38bdf8"
          opacity={0.45}
        />
        <GlobeMesh
          threats={threats}
          onHoverNode={setHoveredNode}
          onSelectNode={onSelectThreat}
          paused={interacting || hoveredNode !== null}
          animate={animationsEnabled}
        />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          onStart={() => setInteracting(true)}
          onEnd={() => setInteracting(false)}
        />
      </Canvas>

      {hoveredNode && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-cyan-500/40 bg-slate-950/95 px-3 py-2 text-xs shadow-neon-cyan backdrop-blur">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: severityColor(hoveredNode.severity) }}
            />
            <span className="font-mono font-semibold text-cyan-200">{hoveredNode.ip}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-200">
              {hoveredNode.severity}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-300">
            {hoveredNode.location} · Risk {hoveredNode.risk_score}/100 · {hoveredNode.count} event(s)
          </div>
          {onSelectThreat && (
            <div className="mt-1 font-mono text-[10px] text-cyan-400">Click node to filter logs</div>
          )}
        </div>
      )}

      {isSimulated && (
        <div className="pointer-events-none absolute bottom-2 right-2 rounded border border-slate-700/80 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          BASELINE NODES (NO EVENTS YET)
        </div>
      )}
    </div>
  );
}
