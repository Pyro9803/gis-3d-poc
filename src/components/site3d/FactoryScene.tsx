import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, OrbitControls, Text } from '@react-three/drei'
import { EffectComposer, N8AO, SMAA, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { NoToneMapping } from 'three'
import { useStore } from '../../store/useStore'
import { SITE_CAMERA } from '../../config'
import { statusColor } from '../../lib/status'
import type { Zone } from '../../types'
import { Ground, GroundFallback } from './parts/Ground'
import { Machine } from './parts/Machine'

// Project [lng,lat] to local scene XZ. 1 scene unit ≈ 10 m; north = -z.
const CENTER = SITE_CAMERA.center
const M_PER_DEG_LAT = 110574
const M_PER_DEG_LNG = 111320 * Math.cos((CENTER[1] * Math.PI) / 180)
const SCALE = 0.1

function toLocal([lng, lat]: [number, number]): [number, number] {
  return [(lng - CENTER[0]) * M_PER_DEG_LNG * SCALE, -(lat - CENTER[1]) * M_PER_DEG_LAT * SCALE]
}

function zoneBox(zone: Zone) {
  const pts = zone.polygon.map(toLocal)
  const xs = pts.map((p) => p[0])
  const zs = pts.map((p) => p[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minZ = Math.min(...zs)
  const maxZ = Math.max(...zs)
  return {
    cx: (minX + maxX) / 2,
    cz: (minZ + maxZ) / 2,
    w: Math.max(1, maxX - minX),
    d: Math.max(1, maxZ - minZ),
  }
}

export function FactoryScene() {
  const zones = useStore((s) => s.model.zones)
  const assets = useStore((s) => s.model.assets)
  const selectedAssetId = useStore((s) => s.selectedAssetId)
  const selectAsset = useStore((s) => s.selectAsset)

  return (
    <Canvas
      shadows
      camera={{ position: [34, 30, 42], fov: 36 }}
      dpr={[1, 2]}
      gl={{ antialias: false, toneMapping: NoToneMapping }}
    >
      <color attach="background" args={['#aab6c6']} />
      <fog attach="fog" args={['#aab6c6', 70, 140]} />

      <hemisphereLight args={['#dff0ff', '#54606e', 0.4]} />
      <directionalLight
        position={[30, 40, 18]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />

      <Suspense fallback={null}>
        <Environment files="/hdr/venice_sunset_1k.hdr" environmentIntensity={0.4} />
      </Suspense>

      <Suspense fallback={<GroundFallback />}>
        <Ground />
      </Suspense>

      {/* Extruded zone blocks, colored by rolled-up status */}
      {zones.map((z) => {
        const b = zoneBox(z)
        return (
          <group key={z.id} position={[b.cx, 0, b.cz]}>
            <mesh position={[0, 0.15, 0]} receiveShadow>
              <boxGeometry args={[b.w, 0.3, b.d]} />
              <meshStandardMaterial color={statusColor[z.status]} transparent opacity={0.35} roughness={0.9} />
            </mesh>
            <Text position={[0, 1.4, -b.d / 2 + 0.6]} fontSize={0.9} color="#1c1c1e" anchorX="center" anchorY="middle">
              {z.name}
            </Text>
          </group>
        )
      })}

      {/* Machines */}
      {assets.map((a) => {
        const [x, z] = toLocal([a.lng, a.lat])
        return (
          <Machine
            key={a.id}
            type={a.type}
            position={[x, 0, z]}
            color={statusColor[a.status]}
            selected={a.id === selectedAssetId}
            onSelect={() => selectAsset(a.id === selectedAssetId ? null : a.id)}
          />
        )
      })}

      <OrbitControls enablePan minDistance={12} maxDistance={90} maxPolarAngle={Math.PI / 2.1} makeDefault />

      <EffectComposer enableNormalPass multisampling={0}>
        <N8AO aoRadius={1.4} intensity={1.0} distanceFalloff={1} quality="medium" />
        <SMAA />
        <Vignette eskil={false} offset={0.4} darkness={0.3} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  )
}
