import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import gsap from 'gsap'
import { NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import { HotSpots } from '../board/HotSpots.jsx'
import { Roads } from '../board/Roads.jsx'
import { Spaces } from '../board/Spaces.jsx'
import { Travellers } from '../pieces/Travellers.jsx'
import { reducedMotion, useStore } from '../state/useStore.js'
import { Clouds } from '../world/Clouds.jsx'
import { Earth } from '../world/Earth.jsx'
import { Scenery } from '../world/Scenery.jsx'
import { createSurface, SurfaceContext } from '../world/surface.js'
import { view } from './view.js'

const MAPS = ['relief.png', 'paint.webp'].map((f) => `${import.meta.env.BASE_URL}earth/${f}`)

// The globe and everything that turns with it.
export function Globe() {
  const ref = useRef()
  const [relief, paint] = useLoader(TextureLoader, MAPS)
  const surface = useMemo(() => {
    for (const t of [relief, paint]) { t.wrapS = RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true }
    relief.colorSpace = NoColorSpace
    paint.colorSpace = SRGBColorSpace
    return createSurface(relief.image)
  }, [relief, paint])

  useEffect(() => {
    useStore.getState().setReady()
    if (reducedMotion) return
    const tween = gsap.fromTo(ref.current.scale, { x: 0.72, y: 0.72, z: 0.72 }, { x: 1, y: 1, z: 1, duration: 1.3, ease: 'back.out(1.5)' })
    return () => tween.revert()
  }, [])
  useFrame(() => { ref.current.rotation.set(view.pitch, view.yaw, 0, 'XYZ') })

  return (
    <SurfaceContext.Provider value={surface}>
      <group ref={ref}>
        <Earth relief={relief} paint={paint} />
        <Scenery />
        <Clouds />
        <Roads />
        <Spaces />
        <HotSpots />
        <Travellers />
      </group>
    </SurfaceContext.Provider>
  )
}
