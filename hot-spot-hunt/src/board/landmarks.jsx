import { useMemo } from 'react'
import { DoubleSide, LatheGeometry, Shape, Vector2 } from 'three'
import { Ball, Block, Pill, Ring, Spike, Tube } from '../lib/shapes.jsx'

// Small toy landmarks. Each stands on y = 0, about 1 wide and up to 1.5 tall.

const Turned = ({ points, color, sides = 32, ...p }) => {
  const geometry = useMemo(() => new LatheGeometry(points.map((v) => new Vector2(...v)), sides), [points, sides])
  return <mesh geometry={geometry} castShadow receiveShadow {...p}><meshStandardMaterial color={color} roughness={0.5} side={DoubleSide} /></mesh>
}

const TOWER = [[0.1, 0.5], [0.085, 0.7], [0.06, 0.95], [0.035, 1.22], [0, 1.24]]
function IronTower() {
  const c = '#c98253'
  return <>
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => (
      <Tube key={`${x}${z}`} r={0.065} top={0.04} h={0.52} color={c} position={[x * 0.18, 0.24, z * 0.18]} rotation={[-z * 0.34, 0, x * 0.34]} />
    ))}
    <Block size={[0.42, 0.06, 0.42]} color="#e0a070" position={[0, 0.3, 0]} />
    <Block size={[0.27, 0.05, 0.27]} color="#e0a070" position={[0, 0.52, 0]} />
    <Turned points={TOWER} sides={4} color={c} rotation={[0, Math.PI / 4, 0]} />
    <Block size={[0.13, 0.05, 0.13]} color="#e0a070" position={[0, 1.08, 0]} />
    <Pill r={0.015} h={0.14} color={c} position={[0, 1.3, 0]} />
  </>
}

function Pyramids() {
  return <>
    <Spike r={0.44} h={0.66} sides={4} color="#eec274" position={[-0.08, 0.33, -0.1]} rotation={[0, 0.3, 0]} rough={0.8} />
    <Spike r={0.115} h={0.17} sides={4} color="#fff0c9" position={[-0.08, 0.585, -0.1]} rotation={[0, 0.3, 0]} />
    <Spike r={0.27} h={0.4} sides={4} color="#e3ae5d" position={[0.32, 0.2, 0.18]} rotation={[0, 0.3, 0]} rough={0.8} />
    <Spike r={0.17} h={0.25} sides={4} color="#eec274" position={[-0.25, 0.125, 0.34]} rotation={[0, 0.3, 0]} rough={0.8} />
  </>
}

const SLOPE = [[0.56, 0], [0.48, 0.1], [0.34, 0.36], [0.22, 0.62], [0.16, 0.74]]
const SNOW = [[0.3, 0.46], [0.235, 0.62], [0.175, 0.76], [0.09, 0.8], [0, 0.77]]
function SnowPeak() {
  return <>
    <Turned points={SLOPE} color="#8f7fa8" />
    <Turned points={SNOW} color="#ffffff" />
    {[0, 1, 2, 3, 4, 5].map((i) => <Pill key={i} r={0.045} h={0.07 + (i % 2) * 0.06} color="#ffffff" position={[Math.cos(i * 1.05) * 0.29, 0.46, Math.sin(i * 1.05) * 0.29]} />)}
  </>
}

const ONION = [[0.17, 0], [0.235, 0.09], [0.24, 0.18], [0.17, 0.3], [0.06, 0.39], [0.015, 0.48], [0, 0.49]]
function DomePalace() {
  const white = '#fff8ee'
  return <>
    <Block size={[0.96, 0.1, 0.96]} color="#f3d9c4" position={[0, 0.05, 0]} />
    <Block size={[0.56, 0.36, 0.5]} color={white} position={[0, 0.27, 0]} />
    <Block size={[0.2, 0.28, 0.04]} round={0.018} color="#7fb6d9" position={[0, 0.25, 0.25]} />
    <Turned points={ONION} color={white} position={[0, 0.44, 0]} />
    <Ball r={0.035} color="#ffc62e" position={[0, 0.95, 0]} />
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => (
      <group key={`${x}${z}`} position={[x * 0.4, 0.08, z * 0.4]}>
        <Tube r={0.045} top={0.035} h={0.54} color={white} position={[0, 0.27, 0]} />
        <Ball r={0.06} color="#ffd98a" position={[0, 0.57, 0]} />
      </group>
    ))}
  </>
}

const EAVES = [[0.42, 0], [0.4, 0.035], [0.22, 0.12], [0.13, 0.19], [0, 0.19]]
function Pagoda() {
  return <>
    <Block size={[0.72, 0.09, 0.72]} color="#d8d0c4" position={[0, 0.045, 0]} />
    {[1, 0.84, 0.68].map((s, i) => (
      <group key={s} position={[0, 0.09 + i * 0.35, 0]}>
        <Block size={[0.4 * s, 0.24, 0.4 * s]} color="#fff3df" position={[0, 0.12, 0]} />
        {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => <Tube key={`${x}${z}`} r={0.026} h={0.24} color="#d9473c" position={[x * 0.2 * s, 0.12, z * 0.2 * s]} />)}
        <Turned points={EAVES} sides={4} color="#d9473c" scale={[s, 1, s]} position={[0, 0.22, 0]} rotation={[0, Math.PI / 4, 0]} />
      </group>
    ))}
    <Pill r={0.022} h={0.2} color="#ffc62e" position={[0, 1.24, 0]} />
  </>
}

const HULL = [[0, 0], [0.16, 0.01], [0.26, 0.09], [0.31, 0.22], [0.27, 0.22], [0, 0.2]]
const sail = (w, h) => { const s = new Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w * 0.95, h * 0.35, 0, h); s.lineTo(0, 0); return s }
const SAILS = [[sail(0.62, 1), '#fffaf0', 1], [sail(0.44, 0.78), '#ff8b5e', -1]]
function Sailboat() {
  return <group rotation={[0, 0.25, 0]}>
    <Turned points={HULL} color="#2f78c8" scale={[1.6, 1, 0.9]} position={[0, 0.02, 0]} />
    <Ring r={0.295} t={0.025} color="#ffffff" scale={[1.6, 0.9, 1]} position={[0, 0.23, 0]} rotation={[Math.PI / 2, 0, 0]} />
    <Tube r={0.025} h={1.15} color="#b57a48" position={[0, 0.78, 0]} />
    {SAILS.map(([shape, color, side]) => (
      <mesh key={color} castShadow position={[side * 0.035, 0.34, -0.02]} scale={[side, 1, 1]}>
        <extrudeGeometry args={[shape, { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }]} />
        <meshStandardMaterial color={color} roughness={0.6} side={DoubleSide} />
      </mesh>
    ))}
    <Ball r={0.04} color="#ffc62e" position={[0, 1.37, 0]} />
  </group>
}

function PalmIsland() {
  const palm = (x, z, h, lean) => <group position={[x, 0.12, z]} rotation={[0, 0, lean]}>
    <Tube r={0.055} top={0.035} h={h} color="#b57a48" position={[0, h / 2, 0]} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <group key={i} position={[0, h, 0]} rotation={[0, i * 1.047, 0]}>
        <Ball r={0.2} color={i % 2 ? '#3fae5c' : '#5cc46a'} scale={[1, 0.22, 0.42]} position={[0.17, -0.03, 0]} rotation={[0, 0, -0.45]} />
      </group>
    ))}
    <Ball r={0.05} color="#8a5a34" position={[0.05, h - 0.06, 0.05]} />
  </group>
  return <>
    <Ball r={0.5} color="#ffe3a6" scale={[1, 0.3, 1]} position={[0, 0.02, 0]} rough={0.9} />
    {palm(-0.12, -0.05, 0.85, 0.16)}
    {palm(0.16, 0.06, 0.58, -0.24)}
  </>
}

function RedBridge() {
  const c = '#e0503a'
  return <group rotation={[0, 0.35, 0]}>
    <Block size={[1.26, 0.07, 0.22]} color="#f0795c" position={[0, 0.34, 0]} />
    {[-0.34, 0.34].map((x) => <group key={x} position={[x, 0, 0]}>
      {[-0.11, 0.11].map((z) => <Block key={z} size={[0.08, 1, 0.06]} round={0.02} color={c} position={[0, 0.5, z]} />)}
      {[0.6, 0.9].map((y) => <Block key={y} size={[0.07, 0.07, 0.26]} round={0.02} color={c} position={[0, y, 0]} />)}
    </group>)}
    {[-0.11, 0.11].map((z) => <group key={z} position={[0, 0, z]}>
      <Ring r={0.34} t={0.018} arc={Math.PI} color={c} scale={[1, 1.55, 1]} position={[0, 0.94, 0]} rotation={[0, 0, Math.PI]} />
      {[-1, 1].map((s) => <Tube key={s} r={0.018} h={0.64} color={c} position={[s * 0.485, 0.66, 0]} rotation={[0, 0, s * 0.47]} />)}
    </group>)}
  </group>
}

function Skyscraper() {
  const Tower = ({ tiers, color, glass, ...p }) => {
    let y = 0
    return <group {...p}>{tiers.map(([w, h], i) => {
      y += h
      return <group key={i} position={[0, y - h / 2, 0]}>
        <Block size={[w, h, w]} round={0.02} color={color} />
        {[-0.25, 0.25].map((k) => <Block key={k} size={[w * 0.18, h * 0.78, w + 0.012]} round={0.004} color={glass} position={[k * w, 0, 0]} />)}
      </group>
    })}</group>
  }
  return <>
    <Tower tiers={[[0.4, 0.55], [0.3, 0.35], [0.2, 0.22]]} color="#f2dcb8" glass="#6fa9d8" position={[0, 0, -0.08]} />
    <Spike r={0.06} h={0.34} color="#ffc62e" position={[0, 1.28, -0.08]} />
    <Tower tiers={[[0.25, 0.62]]} color="#ef8f6b" glass="#ffe7b0" position={[-0.36, 0, 0.14]} />
    <Tower tiers={[[0.25, 0.42]]} color="#7cc4c0" glass="#f4fffd" position={[0.35, 0, 0.16]} />
  </>
}

const DOME_HILL = [[0.34, 0], [0.335, 0.3], [0.29, 0.6], [0.2, 0.82], [0.09, 0.92], [0, 0.94]]
function CableCar() {
  return <>
    <Turned points={DOME_HILL} color="#7e9a68" position={[-0.2, 0, -0.08]} />
    <Turned points={DOME_HILL} color="#98b376" position={[0.38, 0, 0.1]} scale={[0.66, 0.5, 0.66]} />
    <Tube r={0.012} h={0.75} color="#6b5b50" position={[0.1, 0.77, 0.02]} rotation={[0, -0.25, 0.94]} />
    <group position={[0.12, 0.6, 0.03]}>
      <Tube r={0.014} h={0.16} color="#6b5b50" position={[0, 0.07, 0]} />
      <Block size={[0.24, 0.17, 0.17]} round={0.05} color="#ffc62e" position={[0, -0.06, 0]} />
      <Block size={[0.19, 0.07, 0.18]} round={0.02} color="#dff4ff" position={[0, -0.035, 0]} />
    </group>
  </>
}

function StepTemple() {
  return <>
    {[0.94, 0.74, 0.54, 0.35].map((w, i) => <Block key={w} size={[w, 0.2, w]} color={i % 2 ? '#dcc9a2' : '#c8b186'} position={[0, 0.1 + i * 0.19, 0]} rough={0.85} />)}
    <Block size={[0.2, 0.66, 0.5]} color="#efe0bd" position={[0, 0.3, 0.2]} rotation={[-0.62, 0, 0]} />
    <Block size={[0.3, 0.17, 0.26]} color="#e7d6b0" position={[0, 0.84, 0]} />
    <Block size={[0.4, 0.06, 0.36]} color="#5fb04f" position={[0, 0.95, 0]} />
  </>
}

const CONE = [[0.54, 0], [0.46, 0.1], [0.3, 0.42], [0.2, 0.66], [0.15, 0.7], [0.12, 0.62], [0, 0.58]]
function Volcano() {
  return <>
    <Turned points={CONE} color="#6d6580" />
    <Ball r={0.13} color="#ff7a3c" scale={[1, 0.5, 1]} position={[0, 0.64, 0]} />
    {[[0.2, 0.5], [2.1, 0.42], [3.9, 0.52]].map(([a, y]) => <Pill key={a} r={0.045} h={0.16} color="#ff7a3c" position={[Math.cos(a) * 0.245, y, Math.sin(a) * 0.245]} rotation={[Math.sin(a) * -0.4, 0, Math.cos(a) * 0.4]} />)}
    {[[0, 0.86, 0.12], [0.1, 1.02, 0.15], [-0.05, 1.2, 0.18]].map(([x, y, r]) => <Ball key={y} r={r} color="#fff6ee" position={[x, y, 0]} rough={1} />)}
  </>
}

export const LANDMARKS = {
  ironTower: IronTower, pyramids: Pyramids, snowPeak: SnowPeak, domePalace: DomePalace, pagoda: Pagoda, sailboat: Sailboat,
  palmIsland: PalmIsland, redBridge: RedBridge, skyscraper: Skyscraper, cableCar: CableCar, stepTemple: StepTemple, volcano: Volcano,
}
