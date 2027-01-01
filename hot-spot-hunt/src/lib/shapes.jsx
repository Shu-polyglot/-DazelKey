import { RoundedBox } from '@react-three/drei'

// Building blocks for toy models: one plastic-like finish, always casting shadows.
const Finish = ({ color, rough = 0.5 }) => <meshStandardMaterial color={color} roughness={rough} />
const lit = { castShadow: true, receiveShadow: true }

export const Ball = ({ r, color, rough, ...p }) => <mesh {...lit} {...p}><sphereGeometry args={[r, 24, 16]} /><Finish color={color} rough={rough} /></mesh>
export const Tube = ({ r, top = r, h, sides = 24, color, rough, ...p }) => <mesh {...lit} {...p}><cylinderGeometry args={[top, r, h, sides]} /><Finish color={color} rough={rough} /></mesh>
export const Spike = ({ r, h, sides = 24, color, rough, ...p }) => <mesh {...lit} {...p}><coneGeometry args={[r, h, sides]} /><Finish color={color} rough={rough} /></mesh>
export const Ring = ({ r, t, arc = Math.PI * 2, color, rough, ...p }) => <mesh {...lit} {...p}><torusGeometry args={[r, t, 10, 32, arc]} /><Finish color={color} rough={rough} /></mesh>
export const Pill = ({ r, h, color, rough, ...p }) => <mesh {...lit} {...p}><capsuleGeometry args={[r, h, 6, 16]} /><Finish color={color} rough={rough} /></mesh>
export const Block = ({ size, round = 0.03, color, rough, ...p }) => <RoundedBox args={size} radius={round} smoothness={3} {...lit} {...p}><Finish color={color} rough={rough} /></RoundedBox>
