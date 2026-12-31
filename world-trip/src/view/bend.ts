import * as THREE from "three";

/* The map is flat, but it is drawn as if it rolls away over a horizon. Every shader and the picking code share this one rule:
   d = distance in front of the camera, f = distance to the middle of the picture; whatever is farther than f sinks. */
export const DROP = 0.16;
export const BEND = `vec4 worldBend(vec4 v){ if(projectionMatrix[2][3]==0.) return v; vec3 up=vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]); float h=-dot(up,viewMatrix[3].xyz); if(h<1.5) return v; float f=h/max(.12,up.z); float e=max(0.,-v.z-f); v.xyz-=up*(${DROP}*e*e/f); return v; }`;
const chunk = THREE.ShaderChunk as Record<string, string>;
chunk.common = chunk.common + "\n#ifdef WORLD_BEND\n" + BEND + "\n#endif\n";
/* Storybook light: the sun falls on everything in two clear steps instead of a soft ramp, so shapes read at a glance. */
const NL = "vec3 irradiance = dotNL * directLight.color;"; if (!chunk.lights_physical_pars_fragment.includes(NL)) console.warn("toon light: the shader of three.js has changed");
chunk.lights_physical_pars_fragment = chunk.lights_physical_pars_fragment.replace(NL, "float toon = .56 * smoothstep(.02, .09, dotNL) + .44 * smoothstep(.40, .50, dotNL); vec3 irradiance = mix(dotNL, toon, .82) * directLight.color;");
chunk.project_vertex = chunk.project_vertex.replace("gl_Position = projectionMatrix * mvPosition;", "#ifdef WORLD_BEND\nmvPosition = worldBend(mvPosition);\n#endif\ngl_Position = projectionMatrix * mvPosition;");
for (const k of Object.keys(THREE.ShaderLib)) { const s = (THREE.ShaderLib as Record<string, { vertexShader: string }>)[k]; if (/#include <project_vertex>/.test(s.vertexShader)) s.vertexShader = "#define WORLD_BEND\n" + s.vertexShader; else if (k === "sprite") s.vertexShader = "#define WORLD_BEND\n" + s.vertexShader.replace(/vec4 mvPosition = modelViewMatrix\[ 3 \];/, "vec4 mvPosition = worldBend(modelViewMatrix[ 3 ]);"); }
/** Where a point ends up in camera space */
export function bent(p: THREE.Vector3, cam: THREE.PerspectiveCamera) {
  if (cam.position.y < 1.5) return p.clone().applyMatrix4(cam.matrixWorldInverse); const e = cam.matrixWorldInverse.elements, up = new THREE.Vector3(e[4], e[5], e[6]), f = cam.position.y / Math.max(0.12, up.z), v = p.clone().applyMatrix4(cam.matrixWorldInverse), d = Math.max(0, -v.z - f); return v.addScaledVector(up, (-DROP * d * d) / f);
}
