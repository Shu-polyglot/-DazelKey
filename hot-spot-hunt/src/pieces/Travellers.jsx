import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { layout } from '../board/layout.js'
import { SPACE_TOP } from '../board/Spaces.jsx'
import { placeOnGlobe } from '../lib/props.js'
import { Spike } from '../lib/shapes.jsx'
import { useLean } from '../scene/useLean.js'
import { focusOn } from '../scene/view.js'
import { reducedMotion, useStore } from '../state/useStore.js'
import { useSurface } from '../world/surface.js'
import { LUGGAGE } from './luggage.jsx'

const SIZE = 1.3

export const Travellers = () => layout.travellers.map((t, i) => <Traveller key={t.id} traveller={t} phase={i * 0.8} />)

export function focusTraveller(id) {
  useStore.getState().select('traveller', id)
  focusOn(layout.travellers.find((t) => t.id === id).space.dir)
}

function Traveller({ traveller, phase }) {
  const surface = useSurface()
  const { gl } = useThree()
  const body = useRef(), marker = useRef()
  const lean = useLean(0.95)
  const active = useStore((s) => s.selected?.id === traveller.id)
  const matrix = useMemo(
    () => placeOnGlobe(traveller.space.dir, surface.footingAt(traveller.space.dir, 0.31) + SPACE_TOP, { scale: SIZE }),
    [traveller, surface],
  )
  const Body = LUGGAGE[traveller.body]

  useFrame(({ clock }) => {
    if (reducedMotion) return
    const t = clock.elapsedTime * (active ? 7 : 3) + phase
    // Breathing when idle, happy little hops when chosen. Volume is kept while it stretches.
    const hop = active ? Math.abs(Math.sin(t)) : 0
    const stretch = active ? 1 + 0.12 * (hop - 0.35) : 1 + 0.022 * Math.sin(t)
    body.current.position.y = hop * 0.28
    body.current.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch))
    body.current.rotation.z = Math.sin(t * 0.5) * 0.045
    marker.current.position.y = 1.5 + hop * 0.2 + Math.sin(clock.elapsedTime * 3 + phase) * 0.05
    marker.current.rotation.y = clock.elapsedTime * 1.6
  })

  return (
    <group matrixAutoUpdate={false} matrix={matrix}
      onClick={(e) => { e.stopPropagation(); if (e.delta <= 6) focusTraveller(traveller.id) }}
      onPointerOver={(e) => { e.stopPropagation(); gl.domElement.style.cursor = 'pointer' }}
      onPointerOut={() => { gl.domElement.style.cursor = '' }}>
      <group ref={lean}>
      <group ref={body}><Body color={traveller.color} dark={traveller.dark} /></group>
      <group ref={marker} position={[0, 1.5, 0]}>
        <Spike r={0.13} h={0.2} sides={4} color={traveller.color} rotation={[Math.PI, 0, 0]} rough={0.3} />
      </group>
      </group>
    </group>
  )
}
