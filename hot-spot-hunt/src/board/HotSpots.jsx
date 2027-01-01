import { useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { ExtrudeGeometry, Shape } from 'three'
import { Block, Tube } from '../lib/shapes.jsx'
import { placeOnGlobe } from '../lib/props.js'
import { facingCamera, useLean } from '../scene/useLean.js'
import { focusOn } from '../scene/view.js'
import { reducedMotion, useStore } from '../state/useStore.js'
import { useSurface } from '../world/surface.js'
import { LANDMARKS } from './landmarks.jsx'
import { layout } from './layout.js'

const PAD = 0.64

// Wavy-edged seal, like the postmark on a travel card.
function createSeal(radius, waves, depth) {
  const s = new Shape()
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2, r = radius * (1 + 0.035 * Math.cos(a * waves))
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
  }
  return new ExtrudeGeometry(s, { depth, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }).rotateX(-Math.PI / 2)
}

export function HotSpots() {
  const seal = useMemo(() => createSeal(PAD, 16, 0.38).translate(0, -0.3, 0), [])
  const star = useMemo(() => {
    const s = new Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.05 : 0.1
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    return new ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }).translate(0, 0, -0.035)
  }, [])
  return layout.hotSpots.map((spot, i) => <HotSpot key={spot.id} spot={spot} seal={seal} star={star} phase={i * 1.7} />)
}

function HotSpot({ spot, seal, star, phase }) {
  const surface = useSurface()
  const { gl } = useThree()
  const root = useRef(), card = useRef(), model = useRef(), label = useRef()
  const lean = useLean(0.75)
  const matrix = useMemo(() => placeOnGlobe(spot.dir, surface.footingAt(spot.dir, PAD)), [spot, surface])
  const active = useStore((s) => s.selected?.id === spot.id)
  const Landmark = LANDMARKS[spot.model]

  useFrame(({ camera, clock }, dt) => {
    const t = clock.elapsedTime + phase
    if (!reducedMotion) {
      card.current.position.y = 1.86 + Math.sin(t * 2) * 0.06
      card.current.rotation.y = Math.sin(t * 0.9) * 0.6
    }
    const s = model.current.scale.x + ((active ? 1.18 : 1) - model.current.scale.x) * Math.min(1, dt * 9)
    model.current.scale.setScalar(s)
    // Name plates fade out as their place turns away from the camera.
    if (label.current) {
      label.current.style.opacity = Math.min(1, Math.max(0, (facingCamera(root.current.matrixWorld, camera) - 0.12) * 5))
    }
  })

  const open = (e) => {
    e.stopPropagation()
    if (e.delta > 6) return // that was a drag, not a tap
    useStore.getState().select('hotSpot', spot.id)
    focusOn(spot.dir)
  }
  return (
    <group ref={root} matrixAutoUpdate={false} matrix={matrix} onClick={open}
      onPointerOver={(e) => { e.stopPropagation(); gl.domElement.style.cursor = 'pointer' }}
      onPointerOut={() => { gl.domElement.style.cursor = '' }}>
      <mesh geometry={seal} castShadow receiveShadow><meshStandardMaterial color="#ff7f6b" roughness={0.38} /></mesh>
      <Tube r={PAD - 0.1} h={0.05} sides={48} color="#fff6e3" position={[0, 0.115, 0]} />
      <group ref={lean}>
      <group ref={model} position={[0, 0.14, 0]}><Landmark /></group>
      <group ref={card} position={[0, 1.86, 0]}>
        <Block size={[0.44, 0.31, 0.05]} round={0.024} color="#fffaf0" />
        <Block size={[0.37, 0.24, 0.058]} round={0.02} color={active ? '#ff7f6b' : '#27a9a0'} />
        <mesh geometry={star}><meshStandardMaterial color="#ffd23f" roughness={0.3} /></mesh>
      </group>
      </group>
      <Html center position={[0, -0.12, PAD + 0.2]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span ref={label} className={`name-plate ${active ? 'is-active' : ''}`}>{spot.name}</span>
      </Html>
    </group>
  )
}
