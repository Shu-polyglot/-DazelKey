import { Color, MeshStandardMaterial } from 'three'
import { BEVEL_END, BEVEL_START, COAST_RANGE, GLOBE_RADIUS, LAND_HEIGHT } from './relief.js'

const f = (n) => n.toFixed(5)

// Matte clay land on a glossy enamel sea. Shoreline, foam and shallows are all
// drawn from the distance to the coast, so they stay crisp at any zoom.
export function createEarthMaterial(relief, paint) {
  const uniforms = {
    uRelief: { value: relief },
    uPaint: { value: paint },
    uTime: { value: 0 },
    uDeep: { value: new Color('#1f9fca') },
    uShallow: { value: new Color('#62d8d6') },
    uFoam: { value: new Color('#f2fffb') },
    uSand: { value: new Color('#ffe3a6') },
  }
  const material = new MeshStandardMaterial({ roughness: 0.75, metalness: 0 })
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGround;
        uniform mat3 normalMatrix;
        uniform sampler2D uRelief, uPaint;
        uniform float uTime;
        uniform vec3 uDeep, uShallow, uFoam, uSand;
        float gridLine(float degrees, float every, float width) {
          float d = abs(fract(degrees / every + 0.5) - 0.5) * every;
          return 1.0 - smoothstep(width, width + 0.12, d);
        }`)
      .replace('#include <map_fragment>', `
        vec3 dir = normalize(vGround);
        float lon = atan(dir.x, dir.z), lat = asin(clamp(dir.y, -1.0, 1.0));
        float u0 = lon / 6.2831853 + 0.5, u1 = fract(u0 + 0.5) - 0.5;
        vec2 globeUv = vec2(fwidth(u0) <= fwidth(u1) + 1e-5 ? u0 : u1, lat / 3.14159265 + 0.5);
        vec3 reliefTexel = texture2D(uRelief, globeUv).rgb;
        float coast = (reliefTexel.r - 0.5) * ${f(2 * COAST_RANGE)};
        float aa = max(fwidth(coast), 0.012);
        float isLand = smoothstep(-aa, aa, coast);

        vec3 land = texture2D(uPaint, globeUv).rgb;
        land = mix(uSand, land, smoothstep(0.3, 0.5, coast));
        land *= mix(0.84, 1.0, smoothstep(0.0, 0.35, coast));

        float wobble = sin(lon * 34.0 + uTime * 0.5) * sin(lat * 41.0 - uTime * 0.4);
        vec3 sea = mix(uDeep, uShallow, 0.85 * smoothstep(-2.9, -0.2, coast));
        float latDeg = degrees(lat), lonDeg = degrees(lon);
        float fade = smoothstep(80.0, 70.0, abs(latDeg));
        float grid = max(gridLine(latDeg, 15.0, 0.06), gridLine(lonDeg, 15.0, 0.06 / max(0.2, cos(lat))) * fade);
        sea = mix(sea, uFoam, grid * 0.2 * smoothstep(-0.9, -2.0, coast));
        float ring = -0.78 + 0.16 * sin(uTime * 0.9) + 0.07 * wobble;
        sea = mix(sea, uFoam, 0.6 * (1.0 - smoothstep(0.05, 0.05 + aa * 1.5, abs(coast - ring))));
        sea = mix(sea, uFoam, 0.9 * smoothstep(-0.28 - aa, -0.28 + aa, coast + 0.05 * wobble));
        diffuseColor.rgb = mix(sea, land, isLand);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.24, 0.78, isLand);')
      .replace('#include <normal_fragment_maps>', `
        float bevel = clamp((coast - ${f(BEVEL_START)}) / ${f(BEVEL_END - BEVEL_START)}, 0.0, 1.0);
        float slope = ${f((LAND_HEIGHT * 6) / ((BEVEL_END - BEVEL_START) * (Math.PI / 180) * GLOBE_RADIUS))} * bevel * (1.0 - bevel) * isLand;
        vec3 east = normalize(vec3(dir.z, 0.0, -dir.x) + vec3(1e-6, 0.0, 0.0));
        vec3 north = cross(dir, east);
        vec2 inland = (reliefTexel.gb - 0.50196) * 2.0;
        normal = normalize(normalMatrix * (dir - slope * (inland.x * east + inland.y * north)));`)
  }
  return material
}
