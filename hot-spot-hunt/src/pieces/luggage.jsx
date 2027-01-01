import { Ball, Block, Pill, Ring, Tube } from '../lib/shapes.jsx'

// Four travellers, all luggage. Each stands on y = 0, about 1 tall, facing +z.

const INK = '#43302a', CREAM = '#fff3da', BRASS = '#ffd774'

function Face({ y, z, gap = 0.13 }) {
  return <group position={[0, y, z]}>
    {[-gap, gap].map((x) => <group key={x} position={[x, 0, 0]}>
      <Ball r={0.052} color={INK} rough={0.15} scale={[0.85, 1.15, 0.5]} />
      <Ball r={0.017} color="#ffffff" position={[0.015, 0.025, 0.022]} />
    </group>)}
    <Ring r={0.055} t={0.014} arc={Math.PI} color={INK} position={[0, -0.05, 0.005]} rotation={[0, 0, Math.PI]} />
    {[-1, 1].map((s) => <Ball key={s} r={0.042} color="#ffa594" scale={[1, 0.7, 0.3]} position={[s * (gap + 0.085), -0.065, 0]} />)}
  </group>
}
const Feet = ({ color, x = 0.15 }) => [-x, x].map((v) => <Ball key={v} r={0.095} color={color} scale={[1, 0.7, 1.25]} position={[v, 0.06, 0.03]} />)

function Trolley({ color, dark }) {
  return <>
    {[-0.19, 0.19].map((x) => <Tube key={x} r={0.075} h={0.07} color={INK} position={[x, 0.075, 0]} rotation={[0, 0, Math.PI / 2]} />)}
    <Block size={[0.6, 0.68, 0.34]} round={0.11} color={color} position={[0, 0.47, 0]} rough={0.35} />
    {[-0.2, 0, 0.2].map((x) => <Block key={x} size={[0.05, 0.56, 0.36]} round={0.02} color={dark} position={[x, 0.47, -0.02]} />)}
    <Block size={[0.5, 0.32, 0.06]} round={0.028} color={CREAM} position={[0, 0.5, 0.165]} />
    <Face y={0.53} z={0.2} />
    {[-0.12, 0.12].map((x) => <Tube key={x} r={0.02} h={0.26} color="#d5dde2" position={[x, 0.92, -0.06]} />)}
    <Pill r={0.04} h={0.24} color={dark} position={[0, 1.06, -0.06]} rotation={[0, 0, Math.PI / 2]} />
  </>
}
function Hatbox({ color, dark }) {
  return <>
    <Feet color={dark} />
    <Tube r={0.34} h={0.48} sides={40} color={CREAM} position={[0, 0.34, 0]} />
    <Tube r={0.345} h={0.1} sides={40} color={color} position={[0, 0.17, 0]} />
    <Tube r={0.38} h={0.17} sides={40} color={color} position={[0, 0.64, 0]} rough={0.35} />
    <Ring r={0.365} t={0.022} color={dark} position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} />
    <Face y={0.4} z={0.335} gap={0.12} />
    {[-1, 1].map((s) => <Ball key={s} r={0.12} color={dark} scale={[1.15, 0.7, 0.55]} position={[s * 0.12, 0.8, 0]} rotation={[0, 0, s * 0.5]} />)}
    <Ball r={0.055} color={BRASS} position={[0, 0.77, 0.02]} />
  </>
}
function Backpack({ color, dark }) {
  return <>
    <Feet color={dark} />
    <Block size={[0.58, 0.72, 0.4]} round={0.17} color={color} position={[0, 0.46, 0]} rough={0.5} />
    <Block size={[0.6, 0.24, 0.44]} round={0.1} color={dark} position={[0, 0.75, 0.01]} />
    <Block size={[0.4, 0.2, 0.12]} round={0.05} color={CREAM} position={[0, 0.25, 0.19]} />
    <Ball r={0.032} color={BRASS} position={[0, 0.3, 0.26]} />
    <Face y={0.51} z={0.2} />
    <Ring r={0.08} t={0.026} arc={Math.PI} color={dark} position={[0, 0.86, 0]} />
    {[-1, 1].map((s) => <Pill key={s} r={0.07} h={0.16} color={dark} position={[s * 0.33, 0.36, 0]} />)}
    <Pill r={0.085} h={0.4} color="#ffb06b" position={[0, 0.93, -0.12]} rotation={[0, 0, Math.PI / 2]} />
  </>
}
function Duffel({ color, dark }) {
  return <>
    <Feet color={dark} x={0.19} />
    <Pill r={0.28} h={0.28} color={color} position={[0, 0.38, 0]} rotation={[0, 0, Math.PI / 2]} rough={0.5} />
    {[-0.19, 0.19].map((x) => <Ring key={x} r={0.275} t={0.03} color={CREAM} position={[x, 0.38, 0]} rotation={[0, Math.PI / 2, 0]} />)}
    <Face y={0.43} z={0.275} gap={0.09} />
    <Ring r={0.19} t={0.032} arc={Math.PI} color={dark} position={[0, 0.63, 0]} scale={[1, 0.85, 1]} />
    <Block size={[0.13, 0.17, 0.03]} round={0.014} color={BRASS} position={[0.3, 0.63, 0.13]} rotation={[0, 0, -0.35]} />
  </>
}

export const LUGGAGE = { trolley: Trolley, hatbox: Hatbox, backpack: Backpack, duffel: Duffel }
