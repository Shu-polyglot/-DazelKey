import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { createEarthGeometry } from './earthGeometry.js'
import { createEarthMaterial } from './earthMaterial.js'
import { useSurface } from './surface.js'

export function Earth({ relief, paint }) {
  const surface = useSurface()
  const geometry = useMemo(() => createEarthGeometry(surface, window.innerWidth < 700 ? 120 : 176), [surface])
  const material = useMemo(() => createEarthMaterial(relief, paint), [relief, paint])
  useEffect(() => () => { geometry.dispose(); material.dispose() }, [geometry, material])
  useFrame((_, dt) => { material.userData.uniforms.uTime.value += dt })
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}
