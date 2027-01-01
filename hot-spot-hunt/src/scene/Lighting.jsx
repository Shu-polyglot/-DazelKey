import { Environment, Lightformer } from '@react-three/drei'

// A bright room: warm key light with soft shadows, sky fill from above, and a few
// soft boxes that only exist as reflections in the sea and the plastic.
export function Lighting() {
  return <>
    <hemisphereLight args={['#eaf7ff', '#ffd9a8', 1.15]} />
    <directionalLight position={[-13, 21, 19]} intensity={2.5} color="#fff1d8" castShadow
      shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.045}
      shadow-camera-left={-17} shadow-camera-right={17} shadow-camera-top={16} shadow-camera-bottom={-18} shadow-camera-near={4} shadow-camera-far={58} />
    <directionalLight position={[16, 5, 10]} intensity={0.45} color="#cfe6ff" />
    <Environment resolution={128} frames={1} environmentIntensity={0.55}>
      <color attach="background" args={['#cfe9f2']} />
      <Lightformer form="rect" intensity={3.2} color="#fff6e6" position={[-6, 9, 7]} scale={[6, 4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[8, 6, 4]} scale={[2, 6, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.9} color="#ffd9a8" position={[0, -8, 2]} scale={[14, 10, 1]} target={[0, 0, 0]} />
    </Environment>
  </>
}
