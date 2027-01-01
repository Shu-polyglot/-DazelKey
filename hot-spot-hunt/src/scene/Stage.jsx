import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { NeutralToneMapping } from 'three'
import { useStore } from '../state/useStore.js'
import { Globe } from './Globe.jsx'
import { GlobeControls } from './GlobeControls.jsx'
import { Lighting } from './Lighting.jsx'
import { Stand } from './Stand.jsx'

export function Stage() {
  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 36, near: 1, far: 120, position: [0, 9.5, 37] }}
      gl={{ antialias: true, alpha: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1 }}
      onPointerMissed={(e) => { if (e.type === 'click') useStore.getState().clearSelection() }}
      aria-label="Toy globe game board. Drag to turn, scroll or pinch to zoom.">
      <GlobeControls />
      <Lighting />
      <Stand />
      <Suspense fallback={null}><Globe /></Suspense>
    </Canvas>
  )
}
