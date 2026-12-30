import * as THREE from "three";

/* The map is flat, but it is drawn as if it rolls away over a horizon. Every shader and the picking code share this one rule:
   d = distance in front of the camera, f = distance to the middle of the picture; whatever is farther than f sinks. */
export const DROP = 0.16;
export const BEND = `vec4 worldBend(vec4 v){ if(projectionMatrix[2][3]==0.) return v; vec3 up=vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]); float h=-dot(up,viewMatrix[3].xyz); if(h<1.5) return v; float f=h/max(.12,up.z); float e=max(0.,-v.z-f); v.xyz-=up*(${DROP}*e*e/f); return v; }`;
const chunk = THREE.ShaderChunk as Record<string, string>;
chunk.common = chunk.common + "\n#ifdef WORLD_BEND\n" + BEND + "\n#endif\n";
/* Soft light: a little more contrast than plain falloff. On skin the light reaches round the edge and turns warm there, as if it went a little way through. */
const NL = "vec3 irradiance = dotNL * directLight.color;"; if (!chunk.lights_physical_pars_fragment.includes(NL)) console.warn("toon light: the shader of three.js has changed");
chunk.lights_physical_pars_fragment = chunk.lights_physical_pars_fragment.replace(NL, "float toon = smoothstep(.0, .62, dotNL); vec3 irradiance = mix(dotNL, toon, .4) * directLight.color;\n#ifdef MATTER\n{ float raw = dot(geometryNormal, directLight.direction), w = clamp((raw + .42) / 1.42, 0., 1.); irradiance = mix(irradiance, vec3(w, w * w * .55 + w * .45, w * w) * directLight.color, gWrap); }\n#endif\n");
/* Whatever stands tall between the camera and the traveler is let through, dot by dot, so nobody is hidden. 0.2 is HAZE in stage.ts, which makes fogDensity a measure of the camera distance. */
chunk.fog_pars_vertex = chunk.fog_pars_vertex.replace("varying float vFogDepth;", "varying float vFogDepth; varying float vHi;"); chunk.fog_vertex = chunk.fog_vertex.replace("vFogDepth = - mvPosition.z;", "vFogDepth = - mvPosition.z; vHi = dot( viewMatrix[1].xyz, mvPosition.xyz - viewMatrix[3].xyz );");
chunk.fog_pars_fragment = chunk.fog_pars_fragment.replace("varying float vFogDepth;", "varying float vFogDepth; varying float vHi;"); chunk.clipping_planes_fragment = "#if defined(USE_FOG) && defined(FOG_EXP2) && !defined(NORIM)\n{ float at=vFogDepth*fogDensity/.2;\n#if defined(TALL) || defined(LEAFY)\n float gone=smoothstep(1.05,1.01,at);\n#else\n float gone=smoothstep(.67,.63,at)*smoothstep(.5,.62,vHi);\n#endif\n if(gone>.02 && fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<gone*1.05) discard; }\n#endif\n" + chunk.clipping_planes_fragment;
/* Morning mist lies low: it fills valleys and streets far away and leaves roofs and tree tops free. */
chunk.fog_fragment = chunk.fog_fragment.replace("gl_FragColor.rgb = mix(", "#ifdef FOG_EXP2\n{ float far=vFogDepth*fogDensity/.2; fogFactor=max(fogFactor,.62*smoothstep(1.05,3.4,far)*exp(-1.1*max(vHi,0.))); fogFactor=max(fogFactor,.96*smoothstep(3.5,11.,far)); }\n#endif\n\tgl_FragColor.rgb = mix(");
/* A thin warm light along the upper edges, as if the sun stood a little behind everything. Not on land and sea. */
chunk.opaque_fragment = "#if defined(STANDARD) && !defined(NORIM)\n{ float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2)*smoothstep(-.15,.7,normal.y); outgoingLight+=(diffuseColor.rgb*.7+.3)*vec3(1.,.93,.76)*rim*.55; }\n#endif\n" + chunk.opaque_fragment;
chunk.project_vertex = chunk.project_vertex.replace("gl_Position = projectionMatrix * mvPosition;", "#ifdef WORLD_BEND\nmvPosition = worldBend(mvPosition);\n#endif\ngl_Position = projectionMatrix * mvPosition;");
for (const k of Object.keys(THREE.ShaderLib)) { const s = (THREE.ShaderLib as Record<string, { vertexShader: string }>)[k]; if (/#include <project_vertex>/.test(s.vertexShader)) s.vertexShader = "#define WORLD_BEND\n" + s.vertexShader; else if (k === "sprite") s.vertexShader = "#define WORLD_BEND\n" + s.vertexShader.replace(/vec4 mvPosition = modelViewMatrix\[ 3 \];/, "vec4 mvPosition = worldBend(modelViewMatrix[ 3 ]);"); }
/** Where a point ends up in camera space */
export function bent(p: THREE.Vector3, cam: THREE.PerspectiveCamera) {
  if (cam.position.y < 1.5) return p.clone().applyMatrix4(cam.matrixWorldInverse); const e = cam.matrixWorldInverse.elements, up = new THREE.Vector3(e[4], e[5], e[6]), f = cam.position.y / Math.max(0.12, up.z), v = p.clone().applyMatrix4(cam.matrixWorldInverse), d = Math.max(0, -v.z - f); return v.addScaledVector(up, (-DROP * d * d) / f);
}
