import { useEffect } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping } from 'three'

// PBR factory-floor ground (reuses the asphalt CC0 maps). Suspends while textures
// load — render inside a <Suspense> with the plain fallback plane.
export function Ground({ size = 70 }: { size?: number }) {
  // Skip the (dark) diffuse map — keep only surface detail so a light concrete
  // color reads through, instead of dark asphalt swallowing the scene.
  const textures = useTexture({
    normalMap: '/textures/asphalt_nor_1k.jpg',
    roughnessMap: '/textures/asphalt_rough_1k.jpg',
  })

  useEffect(() => {
    Object.values(textures).forEach((t) => {
      t.wrapS = t.wrapT = RepeatWrapping
      t.repeat.set(size / 6, size / 6)
      t.anisotropy = 8
      t.needsUpdate = true
    })
  }, [textures, size])

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial {...textures} roughness={0.95} metalness={0} color="#c4c8ce" />
    </mesh>
  )
}

export function GroundFallback({ size = 70 }: { size?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color="#bcc0c6" roughness={1} />
    </mesh>
  )
}
