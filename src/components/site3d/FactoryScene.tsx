import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, OrbitControls } from '@react-three/drei'
import { EffectComposer, N8AO, SMAA, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { NoToneMapping, Vector3 } from 'three'
import { useStore } from '../../store/useStore'
import { SITE_CAMERA } from '../../config'
import { statusColor } from '../../lib/status'
import type { Zone } from '../../types'
import { Ground, GroundFallback } from './parts/Ground'
import { Machine } from './parts/Machine'
import { Building } from './parts/Building'

// Project [lng,lat] to local scene XZ, centered on the active site. 1 unit ≈ 10 m; north = -z.
const M_PER_DEG_LAT = 110574
const SCALE = 0.1
type ToLocal = (p: [number, number]) => [number, number]

function makeToLocal(center: [number, number]): ToLocal {
  const mPerDegLng = 111320 * Math.cos((center[1] * Math.PI) / 180)
  return ([lng, lat]) => [(lng - center[0]) * mPerDegLng * SCALE, -(lat - center[1]) * M_PER_DEG_LAT * SCALE]
}

function zoneBox(zone: Zone, toLocal: ToLocal) {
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
  const selectedSiteId = useStore((s) => s.selectedSiteId)
  const sites = useStore((s) => s.model.sites)
  const allZones = useStore((s) => s.model.zones)
  const allAssets = useStore((s) => s.model.assets)
  const selectedAssetId = useStore((s) => s.selectedAssetId)
  const selectAsset = useStore((s) => s.selectAsset)

  const center = useMemo<[number, number]>(() => {
    const site = sites.find((s) => s.id === selectedSiteId)
    return site ? [site.lng, site.lat] : SITE_CAMERA.center
  }, [sites, selectedSiteId])
  const [clng, clat] = center
  const toLocal = useMemo(() => makeToLocal([clng, clat]), [clng, clat])
  const zones = allZones.filter((z) => z.siteId === selectedSiteId)
  const assets = allAssets.filter((a) => a.siteId === selectedSiteId)

  return (
    <Canvas
      shadows
      camera={{ position: [34, 30, 42], fov: 36 }}
      dpr={[1, 2]}
      gl={{ antialias: false, toneMapping: NoToneMapping }}
    >
      <color attach="background" args={['#e8eef5']} />
      <fog attach="fog" args={['#e8eef5', 95, 210]} />

      <hemisphereLight args={['#eaf4ff', '#9aa3ad', 0.8]} />
      <ambientLight intensity={0.5} />
      {/* soft fill from the opposite side so building interiors aren't black */}
      <directionalLight position={[-22, 26, -16]} intensity={0.5} />
      <directionalLight
        position={[30, 42, 18]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />

      <Suspense fallback={null}>
        <Environment files="/hdr/venice_sunset_1k.hdr" environmentIntensity={0.55} />
      </Suspense>

      <Suspense fallback={<GroundFallback />}>
        <Ground />
      </Suspense>

      {/* Factory buildings, one per zone, with status-tinted trim */}
      {zones.map((z) => {
        const b = zoneBox(z, toLocal)
        return <Building key={z.id} cx={b.cx} cz={b.cz} w={b.w} d={b.d} kind={z.kind} status={z.status} name={z.name} />
      })}

      {/* Machines */}
      {assets.map((a) => {
        const [x, z] = toLocal([a.lng, a.lat])
        return (
          <Machine
            key={a.id}
            type={a.type}
            name={a.name}
            position={[x, 0, z]}
            color={statusColor[a.status]}
            selected={a.id === selectedAssetId}
            onSelect={() => selectAsset(a.id === selectedAssetId ? null : a.id)}
          />
        )
      })}

      <OrbitControls enablePan minDistance={8} maxDistance={110} maxPolarAngle={Math.PI / 2.1} makeDefault />
      <CameraRig clng={clng} clat={clat} />

      <EffectComposer enableNormalPass multisampling={0}>
        <N8AO aoRadius={1.4} intensity={1.0} distanceFalloff={1} quality="medium" />
        <SMAA />
        <Vignette eskil={false} offset={0.45} darkness={0.12} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  )
}

// Frames the double-clicked zone (or the whole site if none) by easing the
// camera + orbit target toward a computed vantage on mount / selection change.
function CameraRig({ clng, clat }: { clng: number; clat: number }) {
  const selectedZoneId = useStore((s) => s.selectedZoneId)
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as
    | {
        target: Vector3
        update: () => void
        addEventListener: (e: string, cb: () => void) => void
        removeEventListener: (e: string, cb: () => void) => void
      }
    | null

  const wantPos = useRef(new Vector3(34, 30, 42))
  const wantTarget = useRef(new Vector3(0, 0, 0))
  const animating = useRef(true)

  // Any user interaction immediately cancels the auto-framing.
  useEffect(() => {
    if (!controls) return
    const stop = () => (animating.current = false)
    controls.addEventListener('start', stop)
    return () => controls.removeEventListener('start', stop)
  }, [controls])

  // Re-frame only when the selected zone changes — not on the 1 Hz tick (which
  // rebuilds model.zones), so the user's own rotate/zoom is never overridden.
  useEffect(() => {
    const zone = useStore.getState().model.zones.find((z) => z.id === selectedZoneId)
    if (zone) {
      const b = zoneBox(zone, makeToLocal([clng, clat]))
      const span = Math.max(b.w, b.d)
      const dist = Math.min(60, Math.max(16, span * 1.7))
      wantTarget.current.set(b.cx, 1.5, b.cz)
      wantPos.current.set(b.cx + dist * 0.55, dist * 0.82, b.cz + dist * 0.62)
    } else {
      wantTarget.current.set(0, 0, 0)
      wantPos.current.set(34, 30, 42)
    }
    animating.current = true
  }, [selectedZoneId, clng, clat])

  useFrame(() => {
    if (!animating.current || !controls) return
    camera.position.lerp(wantPos.current, 0.09)
    controls.target.lerp(wantTarget.current, 0.09)
    controls.update()
    if (camera.position.distanceTo(wantPos.current) < 0.4) animating.current = false
  })
  return null
}
