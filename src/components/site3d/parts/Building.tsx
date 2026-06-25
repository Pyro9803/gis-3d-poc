import { useMemo } from 'react'
import { Text } from '@react-three/drei'
import type { ZoneKind, Status } from '../../../types'
import { statusColor } from '../../../lib/status'

interface Props {
  cx: number
  cz: number
  w: number
  d: number
  kind: ZoneKind
  status: Status
  name: string
}

const WALL_H: Record<ZoneKind, number> = { production: 3.6, warehouse: 4.6, operation: 2.8 }
const WALL_COLOR: Record<ZoneKind, string> = {
  production: '#c2cad4',
  warehouse: '#b7c1cd',
  operation: '#d4d9e0',
}

const T = 0.22 // wall thickness
const BASE = 0.45 // plinth height

// Open-top "dollhouse" factory shell, colored by material with a status-tinted
// trim band so the rolled-up zone status stays readable from the orbit camera.
export function Building({ cx, cz, w, d, kind, status, name }: Props) {
  const hw = w / 2
  const hd = d / 2
  const wallH = WALL_H[kind]
  const wallTop = BASE + wallH
  const wallMidY = BASE + wallH / 2
  const wall = WALL_COLOR[kind]
  const tint = statusColor[status]

  // Evenly spaced structural ribs along each facade.
  const ribsX = useMemo(() => spread(w, 2.4), [w])
  const ribsZ = useMemo(() => spread(d, 2.4), [d])

  return (
    <group position={[cx, 0, cz]}>
      {/* concrete floor pad */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[w - 0.1, 0.04, d - 0.1]} />
        <meshStandardMaterial color="#c6cad0" roughness={0.95} metalness={0} />
      </mesh>

      {/* dark perimeter plinth */}
      <mesh position={[0, BASE / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, BASE, d]} />
        <meshStandardMaterial color="#525b68" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* four walls (open top) */}
      <Wall args={[w, wallH, T]} pos={[0, wallMidY, hd - T / 2]} color={wall} />
      <Wall args={[w, wallH, T]} pos={[0, wallMidY, -hd + T / 2]} color={wall} />
      <Wall args={[T, wallH, d]} pos={[hw - T / 2, wallMidY, 0]} color={wall} />
      <Wall args={[T, wallH, d]} pos={[-hw + T / 2, wallMidY, 0]} color={wall} />

      {/* vertical ribs (front/back) */}
      {ribsX.map((x, i) => (
        <group key={`rx${i}`}>
          <mesh position={[x, wallMidY, hd + 0.02]} castShadow>
            <boxGeometry args={[0.16, wallH, T + 0.12]} />
            <meshStandardMaterial color="#8a93a0" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position={[x, wallMidY, -hd - 0.02]} castShadow>
            <boxGeometry args={[0.16, wallH, T + 0.12]} />
            <meshStandardMaterial color="#8a93a0" roughness={0.6} metalness={0.3} />
          </mesh>
        </group>
      ))}
      {/* vertical ribs (sides) */}
      {ribsZ.map((z, i) => (
        <group key={`rz${i}`}>
          <mesh position={[hw + 0.02, wallMidY, z]} castShadow>
            <boxGeometry args={[T + 0.12, wallH, 0.16]} />
            <meshStandardMaterial color="#8a93a0" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position={[-hw - 0.02, wallMidY, z]} castShadow>
            <boxGeometry args={[T + 0.12, wallH, 0.16]} />
            <meshStandardMaterial color="#8a93a0" roughness={0.6} metalness={0.3} />
          </mesh>
        </group>
      ))}

      {/* status trim band near the wall top — the at-a-glance signal */}
      <TrimBand hw={hw} hd={hd} y={wallTop - 0.35} color={tint} />

      {kind === 'production' && <ProductionRoof hw={hw} hd={hd} w={w} d={d} top={wallTop} />}
      {kind === 'warehouse' && <WarehouseRoof hw={hw} hd={hd} w={w} d={d} top={wallTop} />}
      {kind === 'operation' && <OperationRoof hw={hw} hd={hd} w={w} d={d} top={wallTop} mid={BASE + wallH * 0.55} />}

      <Text
        position={[0, wallTop + 1.4, -hd + 0.6]}
        fontSize={0.9}
        color="#1c1c1e"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.04}
        outlineColor="#ffffff"
      >
        {name}
      </Text>
    </group>
  )
}

function Wall({ args, pos, color }: { args: [number, number, number]; pos: [number, number, number]; color: string }) {
  return (
    <mesh position={pos} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.62} metalness={0.22} />
    </mesh>
  )
}

function TrimBand({ hw, hd, y, color }: { hw: number; hd: number; y: number; color: string }) {
  const mat = <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.42} roughness={0.4} metalness={0.1} />
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0, hd + 0.04]}>
        <boxGeometry args={[hw * 2 + 0.1, 0.34, T + 0.18]} />
        {mat}
      </mesh>
      <mesh position={[0, 0, -hd - 0.04]}>
        <boxGeometry args={[hw * 2 + 0.1, 0.34, T + 0.18]} />
        {mat}
      </mesh>
      <mesh position={[hw + 0.04, 0, 0]}>
        <boxGeometry args={[T + 0.18, 0.34, hd * 2 + 0.1]} />
        {mat}
      </mesh>
      <mesh position={[-hw - 0.04, 0, 0]}>
        <boxGeometry args={[T + 0.18, 0.34, hd * 2 + 0.1]} />
        {mat}
      </mesh>
    </group>
  )
}

// Sawtooth roof trusses + north-light clerestory glazing (classic factory hall).
function ProductionRoof({ hw, hd, w, d, top }: { hw: number; hd: number; w: number; d: number; top: number }) {
  const bays = useMemo(() => spread(d, 3.2).slice(1, -1), [d])
  return (
    <group>
      {bays.map((z, i) => (
        <group key={i}>
          {/* truss beam across the span */}
          <mesh position={[0, top + 0.15, z]} castShadow>
            <boxGeometry args={[w - 0.3, 0.18, 0.18]} />
            <meshStandardMaterial color="#3a4250" roughness={0.5} metalness={0.6} />
          </mesh>
          {/* clerestory glazing strip */}
          <mesh position={[0, top + 0.7, z + 0.4]} rotation={[-0.5, 0, 0]}>
            <boxGeometry args={[w - 0.8, 0.9, 0.08]} />
            <meshStandardMaterial color="#a9c4d8" transparent opacity={0.32} roughness={0.1} metalness={0.1} />
          </mesh>
        </group>
      ))}
      {/* ridge beams along the length */}
      <RidgeBeams hw={hw} hd={hd} y={top + 0.12} />
    </group>
  )
}

// Enclosed warehouse: low translucent roof, rooftop HVAC, roller doors on the front.
function WarehouseRoof({ hw, hd, w, d, top }: { hw: number; hd: number; w: number; d: number; top: number }) {
  const doors = useMemo(() => spread(w, w / 3).slice(1, -1), [w])
  const units = useMemo(() => spread(w, w / 2).slice(1, -1), [w])
  return (
    <group>
      <RidgeBeams hw={hw} hd={hd} y={top + 0.1} />
      <mesh position={[0, top + 0.22, 0]} receiveShadow>
        <boxGeometry args={[w - 0.2, 0.12, d - 0.2]} />
        <meshStandardMaterial color="#b3bcc8" transparent opacity={0.55} roughness={0.5} metalness={0.2} />
      </mesh>
      {units.map((x, i) => (
        <mesh key={i} position={[x, top + 0.55, 0]} castShadow>
          <boxGeometry args={[1.3, 0.6, 1.6]} />
          <meshStandardMaterial color="#9aa2ad" roughness={0.7} metalness={0.3} />
        </mesh>
      ))}
      {/* roller doors on the front facade */}
      {doors.map((x, i) => (
        <mesh key={`d${i}`} position={[x, BASE + 1.2, hd + 0.06]}>
          <boxGeometry args={[1.6, 2.4, 0.12]} />
          <meshStandardMaterial color="#79808b" roughness={0.8} metalness={0.35} />
        </mesh>
      ))}
    </group>
  )
}

// Office block: parapet rim, flat roof, continuous window band.
function OperationRoof({ hw, hd, w, d, top, mid }: { hw: number; hd: number; w: number; d: number; top: number; mid: number }) {
  return (
    <group>
      <mesh position={[0, top + 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.1, 0.12, d - 0.1]} />
        <meshStandardMaterial color="#c0c6cf" roughness={0.85} metalness={0.05} />
      </mesh>
      {/* parapet */}
      <TrimBand hw={hw} hd={hd} y={top + 0.25} color="#aeb5bf" />
      {/* window band */}
      <group position={[0, mid, 0]}>
        <mesh position={[0, 0, hd + 0.02]}>
          <boxGeometry args={[w - 0.8, 0.7, 0.06]} />
          <meshStandardMaterial color="#5f7d96" transparent opacity={0.45} roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, -hd - 0.02]}>
          <boxGeometry args={[w - 0.8, 0.7, 0.06]} />
          <meshStandardMaterial color="#5f7d96" transparent opacity={0.45} roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[hw + 0.02, 0, 0]}>
          <boxGeometry args={[0.06, 0.7, d - 0.8]} />
          <meshStandardMaterial color="#5f7d96" transparent opacity={0.45} roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[-hw - 0.02, 0, 0]}>
          <boxGeometry args={[0.06, 0.7, d - 0.8]} />
          <meshStandardMaterial color="#5f7d96" transparent opacity={0.45} roughness={0.1} metalness={0.2} />
        </mesh>
      </group>
    </group>
  )
}

function RidgeBeams({ hw, hd, y }: { hw: number; hd: number; y: number }) {
  return (
    <group position={[0, y, 0]}>
      <mesh castShadow position={[hw * 0.5, 0, 0]}>
        <boxGeometry args={[0.16, 0.16, hd * 2 - 0.3]} />
        <meshStandardMaterial color="#3a4250" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh castShadow position={[-hw * 0.5, 0, 0]}>
        <boxGeometry args={[0.16, 0.16, hd * 2 - 0.3]} />
        <meshStandardMaterial color="#3a4250" roughness={0.5} metalness={0.6} />
      </mesh>
    </group>
  )
}

// Centered positions spaced ~step apart across a span of given length.
function spread(length: number, step: number): number[] {
  const n = Math.max(2, Math.round(length / step))
  const out: number[] = []
  for (let i = 0; i <= n; i++) out.push(-length / 2 + (length * i) / n)
  return out
}
