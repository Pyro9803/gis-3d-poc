import { useState } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import type { AssetType } from '../../../types'

interface Props {
  type: AssetType
  position: [number, number, number]
  color: string
  selected: boolean
  onSelect: () => void
}

// Stylized per-type primitive. Sizes are exaggerated (1 scene unit ≈ 10 m) so
// machines stay legible against the ~40-unit factory floor.
export function Machine({ type, position, color, selected, onSelect }: Props) {
  const [hover, setHover] = useState(false)
  const emissive = selected ? color : '#000000'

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

  const mat = (
    <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={selected ? 0.4 : 0} roughness={0.5} metalness={0.2} />
  )

  return (
    <group position={position} {...handlers} scale={hover ? 1.08 : 1}>
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[1.4, 1.7, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.8} />
        </mesh>
      )}
      <Geometry type={type} mat={mat} />
    </group>
  )
}

function Geometry({ type, mat }: { type: AssetType; mat: React.ReactNode }) {
  switch (type) {
    case 'motor':
      return (
        <mesh castShadow position={[0, 0.7, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.7, 0.7, 1.6, 24]} />
          {mat}
        </mesh>
      )
    case 'conveyor':
      return (
        <mesh castShadow position={[0, 0.5, 0]}>
          <boxGeometry args={[3.2, 0.5, 1.1]} />
          {mat}
        </mesh>
      )
    case 'robot':
      return (
        <group>
          <mesh castShadow position={[0, 0.4, 0]}>
            <boxGeometry args={[1.1, 0.8, 1.1]} />
            {mat}
          </mesh>
          <mesh castShadow position={[0.4, 1.2, 0]} rotation={[0, 0, -0.5]}>
            <boxGeometry args={[0.3, 1.4, 0.3]} />
            {mat}
          </mesh>
        </group>
      )
    case 'press':
      return (
        <group>
          <mesh castShadow position={[0, 0.6, 0]}>
            <boxGeometry args={[1.6, 1.2, 1.6]} />
            {mat}
          </mesh>
          <mesh castShadow position={[0, 1.6, 0]}>
            <boxGeometry args={[1.0, 0.8, 1.0]} />
            {mat}
          </mesh>
        </group>
      )
    case 'forklift':
      return (
        <group>
          <mesh castShadow position={[0, 0.5, 0]}>
            <boxGeometry args={[1.0, 0.9, 1.8]} />
            {mat}
          </mesh>
          <mesh castShadow position={[0, 0.2, 1.1]}>
            <boxGeometry args={[0.8, 0.1, 0.8]} />
            {mat}
          </mesh>
        </group>
      )
    case 'cabinet':
      return (
        <mesh castShadow position={[0, 1.0, 0]}>
          <boxGeometry args={[1.0, 2.0, 0.7]} />
          {mat}
        </mesh>
      )
    case 'tempArea':
      return (
        <mesh castShadow position={[0, 0.3, 0]}>
          <boxGeometry args={[1.8, 0.6, 1.8]} />
          {mat}
        </mesh>
      )
  }
}
