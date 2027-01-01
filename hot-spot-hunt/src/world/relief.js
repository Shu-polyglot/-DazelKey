// The one description of how high the land stands, used by the mesh, the
// shader and everything that is placed on the globe.
// "coast" is the signed distance to the shoreline in degrees: + on land, - at sea.

export const GLOBE_RADIUS = 10
export const LAND_HEIGHT = 0.3
export const COAST_RANGE = 3 // degrees stored either side of the shore
export const BEVEL_START = -0.3
export const BEVEL_END = 0.95

export function heightFromCoast(coast) {
  const t = Math.min(1, Math.max(0, (coast - BEVEL_START) / (BEVEL_END - BEVEL_START)))
  return LAND_HEIGHT * t * t * (3 - 2 * t)
}
