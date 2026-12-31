import * as THREE from "three";

/* The light and the surface of everything built for the world: brush strokes, wood and stone from a painted texture (src/art/surface.webp), small bumps, a rim of sky light. */
/** red = brush strokes, green = wood, blue = stone. The picture arrives later (models.ts). */
export const SURFACE = (() => { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
/** The kinds of surface that Blender wrote into the texture coordinates: 0 paint, 1 wood, 2 stone, 3 leaves, 4 roof */
export function painted<T extends THREE.MeshStandardMaterial>(m: T, amount = 1, scale = 1.5): T {
  m.onBeforeCompile = (s) => {
    s.uniforms.surface = { value: SURFACE };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 pp,pn;varying vec2 pk;").replace("#include <begin_vertex>", `#include <begin_vertex>
      pp=position;pn=normal;pk=vec2(floor(uv.x*8.),uv.y);
      #ifdef USE_INSTANCING
        pk.y=fract(dot(instanceMatrix[3].xyz,vec3(1.37,2.71,.93)));
      #endif`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D surface;varying vec3 pp,pn;varying vec2 pk;float tone;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        {vec3 w=pow(abs(normalize(pn)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=pp*${scale.toFixed(2)}+pk.y*5.;vec3 S=texture2D(surface,q.zy).rgb*w.x+texture2D(surface,q.xz).rgb*w.y+texture2D(surface,q.xy).rgb*w.z;
        float k=pk.x+.5,wood=step(1.,k)*step(k,2.),stone=step(2.,k)*step(k,3.),leaf=step(3.,k)*step(k,4.),roof=step(4.,k);tone=(wood>0.?S.g:stone>0.?S.b:S.r)-.5;
        float amp=(.30+wood*.4+stone*.24+leaf*.36+roof*.2)*${amount.toFixed(2)};diffuseColor.rgb*=1.+tone*amp;diffuseColor.rgb+=tone*vec3(.05,.025,-.03)*${amount.toFixed(2)};
        if(leaf>0.)diffuseColor.rgb*=mix(vec3(.84,.95,1.02),vec3(1.2,1.06,.72),pk.y);
        if(roof>0.){float r=pp.y*11.+tone*.35,o=fract(r),c=fract((pp.x+pp.z)*7.+floor(r)*.5);float l=smoothstep(0.,.22,o)*smoothstep(0.,.1,c);diffuseColor.rgb*=mix(.68,1.06,l);tone+=l*.5;}}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+tone*.3+step(1.,pk.x)*.08,.3,1.);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(tone)*r1+dFdy(tone)*r2);normal=normalize(abs(d)*normal-g*${(0.008 * amount).toFixed(4)});}`)
      .replace("#include <opaque_fragment>", `{float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*rim*vec3(.62,.78,.95)*.75*smoothstep(-.3,.6,normal.y);}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "painted" + amount + "/" + scale; return m;
}
