import { useMemo } from 'react'
import { LatheGeometry, Vector2 } from 'three'
import { Ball, Ring, Tube } from '../lib/shapes.jsx'

const PEGS = ['#ee5a4f', '#f7b52c', '#3a9be0', '#4fb866']
const MAT = [[0, 0], [15.4, 0], [15.8, -0.12], [16, -0.4], [15.8, -0.75], [15.2, -0.9], [0, -0.9]]

// The globe rests in a wooden ring on a round play mat.
export function Stand() {
  const mat = useMemo(() => new LatheGeometry(MAT.map((p) => new Vector2(...p)).reverse(), 96), [])
  return (
    <group position={[0, -12.4, 0]}>
      <mesh geometry={mat} receiveShadow><meshStandardMaterial color="#ffd9a0" roughness={0.9} /></mesh>
      {[[14.2, '#fff4dc'], [9.6, '#ffc98a']].map(([r, color]) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
          <ringGeometry args={[r - 0.22, r, 96]} /><meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
      <Ring r={7.35} t={0.62} color="#d9965a" rotation={[Math.PI / 2, 0, 0]} position={[0, 4.5, 0]} rough={0.45} />
      <Ring r={7.35} t={0.5} color="#c27f46" rotation={[Math.PI / 2, 0, 0]} position={[0, 0.5, 0]} rough={0.45} />
      {PEGS.map((color, i) => {
        const a = Math.PI / 4 + (i * Math.PI) / 2
        return <group key={color} position={[Math.cos(a) * 7.35, 0, Math.sin(a) * 7.35]}>
          <Tube r={0.55} top={0.42} h={4.2} color="#d9965a" position={[0, 2.4, 0]} rough={0.45} />
          <Ball r={0.78} color={color} position={[0, 4.7, 0]} rough={0.25} />
        </group>
      })}
    </group>
  )
}
