import { useState } from 'react'
import { Html } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import type { AssetType } from '../../../types'

interface Props {
  type: AssetType
  name: string
  position: [number, number, number]
  color: string // rolled-up status color
  selected: boolean
  onSelect: () => void
}

// Neutral, industrial-looking machines. Status is shown by a glowing floor pad
// (readable from the top-down orbit camera) and the label dot — the body itself
// keeps a realistic material so the scene doesn't turn into colored blobs.
export function Machine({ type, name, position, color, selected, onSelect }: Props) {
  const [hover, setHover] = useState(false)

  const handlers = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      setHover(true)
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      setHover(false)
      document.body.style.cursor = ''
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      onSelect()
    },
  }

  const pad = PAD[type]
  const active = hover || selected

  return (
    <group position={position} {...handlers} scale={hover ? 1.04 : 1}>
      {/* status floor pad */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[pad[0], 0.08, pad[1]]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 1.0 : 0.7} roughness={0.5} />
      </mesh>
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
          <ringGeometry args={[pad[0] * 0.62, pad[0] * 0.62 + 0.2, 40]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} />
        </mesh>
      )}

      <Geometry type={type} />

      <Html position={[0, labelY(type), 0]} center distanceFactor={26} pointerEvents="none" zIndexRange={[20, 0]}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: active ? '4px 9px' : '2px 7px',
            borderRadius: 999,
            background: active ? '#fff' : 'rgba(255,255,255,0.88)',
            boxShadow: active ? '0 3px 10px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.2)',
            font: `600 ${active ? 12 : 10.5}px -apple-system,Inter,sans-serif`,
            color: '#1c1c1e',
            whiteSpace: 'nowrap',
            transition: 'all 0.12s',
          }}
        >
          <span style={{ width: active ? 8 : 6, height: active ? 8 : 6, borderRadius: 999, background: color }} />
          {name}
        </div>
      </Html>
    </group>
  )
}

// Footprint of the status pad per type [w, d].
const PAD: Record<AssetType, [number, number]> = {
  motor: [2.4, 2.0],
  conveyor: [4.0, 1.8],
  robot: [2.2, 2.2],
  press: [2.6, 2.6],
  forklift: [2.0, 3.0],
  cabinet: [1.8, 1.4],
  tempArea: [2.8, 2.8],
}

function labelY(type: AssetType): number {
  switch (type) {
    case 'press':
      return 3.0
    case 'robot':
      return 2.6
    case 'cabinet':
      return 2.4
    default:
      return 2.0
  }
}

const STEEL = '#7d8794'
const DARK = '#3d4450'

function Geometry({ type }: { type: AssetType }) {
  switch (type) {
    case 'motor':
      return (
        <group>
          <mesh castShadow position={[0, 0.35, 0]}>
            <boxGeometry args={[1.8, 0.5, 1.2]} />
            <meshStandardMaterial color={DARK} roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh castShadow position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.6, 0.6, 1.5, 28]} />
            <meshStandardMaterial color="#5f7388" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh castShadow position={[1.05, 0.95, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.18, 0.18, 0.7, 20]} />
            <meshStandardMaterial color="#b5733a" roughness={0.4} metalness={0.7} />
          </mesh>
        </group>
      )
    case 'conveyor':
      return (
        <group>
          <mesh castShadow position={[0, 0.55, 0]}>
            <boxGeometry args={[3.6, 0.3, 1.2]} />
            <meshStandardMaterial color={DARK} roughness={0.6} metalness={0.4} />
          </mesh>
          <mesh castShadow position={[0, 0.78, 0]}>
            <boxGeometry args={[3.4, 0.12, 1.0]} />
            <meshStandardMaterial color="#23262d" roughness={0.8} metalness={0.1} />
          </mesh>
          {[-1.7, 1.7].map((x) => (
            <mesh key={x} castShadow position={[x, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 1.1, 18]} />
              <meshStandardMaterial color={STEEL} roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          {[-0.7, 0.7].map((x) => (
            <mesh key={x} castShadow position={[x, 0.25, 0.5]}>
              <boxGeometry args={[0.16, 0.5, 0.16]} />
              <meshStandardMaterial color={STEEL} roughness={0.6} metalness={0.5} />
            </mesh>
          ))}
        </group>
      )
    case 'robot':
      return (
        <group>
          <mesh castShadow position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.7, 0.85, 0.5, 28]} />
            <meshStandardMaterial color={DARK} roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh castShadow position={[0, 0.7, 0]}>
            <boxGeometry args={[0.9, 0.6, 0.9]} />
            <meshStandardMaterial color="#e07b33" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh castShadow position={[0.25, 1.45, 0]} rotation={[0, 0, -0.6]}>
            <boxGeometry args={[0.32, 1.5, 0.34]} />
            <meshStandardMaterial color="#e07b33" roughness={0.45} metalness={0.3} />
          </mesh>
          <mesh castShadow position={[0.9, 1.9, 0]} rotation={[0, 0, 0.2]}>
            <boxGeometry args={[0.28, 0.9, 0.3]} />
            <meshStandardMaterial color="#2f343d" roughness={0.5} metalness={0.4} />
          </mesh>
        </group>
      )
    case 'press':
      return (
        <group>
          <mesh castShadow position={[0, 0.3, 0]}>
            <boxGeometry args={[2.0, 0.6, 1.8]} />
            <meshStandardMaterial color={DARK} roughness={0.6} metalness={0.5} />
          </mesh>
          {[-0.8, 0.8].map((x) => (
            <mesh key={x} castShadow position={[x, 1.4, 0]}>
              <boxGeometry args={[0.4, 2.0, 0.5]} />
              <meshStandardMaterial color="#4a5260" roughness={0.5} metalness={0.55} />
            </mesh>
          ))}
          <mesh castShadow position={[0, 2.4, 0]}>
            <boxGeometry args={[2.2, 0.6, 1.4]} />
            <meshStandardMaterial color="#565f6d" roughness={0.5} metalness={0.55} />
          </mesh>
          <mesh castShadow position={[0, 1.65, 0]}>
            <boxGeometry args={[1.0, 0.7, 1.0]} />
            <meshStandardMaterial color={STEEL} roughness={0.4} metalness={0.65} />
          </mesh>
        </group>
      )
    case 'forklift':
      return (
        <group>
          <mesh castShadow position={[0, 0.5, -0.3]}>
            <boxGeometry args={[1.1, 0.8, 1.8]} />
            <meshStandardMaterial color="#efb400" roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh castShadow position={[0, 1.15, -0.7]}>
            <boxGeometry args={[0.9, 0.7, 0.9]} />
            <meshStandardMaterial color="#2f343d" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh castShadow position={[0, 0.9, 0.7]}>
            <boxGeometry args={[0.14, 1.6, 0.14]} />
            <meshStandardMaterial color={STEEL} roughness={0.5} metalness={0.6} />
          </mesh>
          {[-0.3, 0.3].map((x) => (
            <mesh key={x} castShadow position={[x, 0.12, 1.0]}>
              <boxGeometry args={[0.12, 0.12, 0.9]} />
              <meshStandardMaterial color="#1c1c1e" roughness={0.7} />
            </mesh>
          ))}
        </group>
      )
    case 'cabinet':
      return (
        <group>
          <mesh castShadow position={[0, 1.0, 0]}>
            <boxGeometry args={[1.2, 2.0, 0.8]} />
            <meshStandardMaterial color="#9aa3af" roughness={0.55} metalness={0.4} />
          </mesh>
          <mesh castShadow position={[0.02, 1.0, 0.42]}>
            <boxGeometry args={[0.95, 1.7, 0.04]} />
            <meshStandardMaterial color="#7f8896" roughness={0.5} metalness={0.45} />
          </mesh>
          <mesh position={[0.32, 1.0, 0.46]}>
            <boxGeometry args={[0.06, 0.2, 0.04]} />
            <meshStandardMaterial color="#2f343d" roughness={0.6} />
          </mesh>
        </group>
      )
    case 'tempArea':
      return (
        <group>
          <mesh castShadow position={[0, 0.15, 0]}>
            <boxGeometry args={[2.4, 0.3, 2.4]} />
            <meshStandardMaterial color="#6f7a88" roughness={0.7} metalness={0.2} />
          </mesh>
          {[
            [-0.5, -0.5],
            [0.6, -0.4],
            [-0.3, 0.6],
          ].map(([x, z], i) => (
            <mesh key={i} castShadow position={[x, 0.6, z]}>
              <boxGeometry args={[0.7, 0.7, 0.7]} />
              <meshStandardMaterial color={i % 2 ? '#b08a52' : '#8aa0b3'} roughness={0.75} metalness={0.1} />
            </mesh>
          ))}
        </group>
      )
  }
}
