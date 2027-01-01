import { useLayoutEffect, useRef } from 'react'

export function Instances({ geometry, matrices, children, castShadow = true, receiveShadow = true }) {
  const ref = useRef()
  useLayoutEffect(() => {
    matrices.forEach((m, i) => ref.current.setMatrixAt(i, m))
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [matrices])
  if (!matrices.length) return null
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, matrices.length]} castShadow={castShadow} receiveShadow={receiveShadow} raycast={() => null}>
      {children ?? <meshStandardMaterial vertexColors roughness={0.7} />}
    </instancedMesh>
  )
}
