import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Matrix4, Vector3 } from 'three'

const origin = new Vector3(), up = new Vector3(), toCamera = new Vector3()

// How directly a standing object points at the camera: 1 = seen from straight above.
export function facingCamera(matrixWorld, camera) {
  origin.setFromMatrixPosition(matrixWorld)
  up.setFromMatrixColumn(matrixWorld, 1).normalize()
  return up.dot(toCamera.copy(camera.position).sub(origin).normalize())
}

// In the middle of the globe we would only see the tops of things. Objects slide
// their upper part northwards as they face the camera, so you always see their
// front. The foot stays flat on the ground. Attach the ref to a child group.
export function useLean(amount) {
  const ref = useRef()
  useFrame(({ camera }) => {
    const group = ref.current
    const t = Math.min(1, Math.max(0, (facingCamera(group.parent.matrixWorld, camera) - 0.35) / 0.55))
    const k = amount * t * t * (3 - 2 * t)
    group.matrixAutoUpdate = false
    group.matrix = (group.userData.lean ??= new Matrix4()).set(1, 0, 0, 0, 0, 1, 0, 0, 0, -k, 1, 0, 0, 0, 0, 1)
    group.matrixWorldNeedsUpdate = true
  })
  return ref
}
