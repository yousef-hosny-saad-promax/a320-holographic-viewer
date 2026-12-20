// Barycentric holographic wireframe shader (fill + pixel-width edges + fresnel + scanlines).
export const holoWireVertex = /* glsl */ `
#include <clipping_planes_pars_vertex>
attribute vec3 aBary;
varying vec3 vBary;
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vWorldPos;

void main() {
  vBary = aBary;
  vec4 lp = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    lp = instanceMatrix * lp;
    n = mat3(instanceMatrix) * n;
  #endif
  vec4 wp = modelMatrix * lp;
  vWorldPos = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  vViewPos = mvPosition.xyz;
  vNormalV = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;

export const holoWireFragment = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform float uTime;
uniform vec3 uCore, uGlowC, uDeep;
uniform float uGlow, uFill, uScan, uLineW, uEdge, uHi;
uniform vec3 uTint;
uniform float uTintMix;
uniform vec2 uFade;
varying vec3 vBary;
varying vec3 vNormalV;
varying vec3 vViewPos;
varying vec3 vWorldPos;

void main() {
  #include <clipping_planes_fragment>
  vec3 d = fwidth(vBary);
  vec3 a = smoothstep(vec3(0.0), d * uLineW, vBary);
  float edge = (1.0 - min(min(a.x, a.y), a.z)) * uEdge;

  vec3 V = normalize(-vViewPos);
  float fres = pow(1.0 - abs(dot(normalize(vNormalV), V)), 2.5);

  float scan = 0.5 + 0.5 * sin(vWorldPos.y * 5.0 - uTime * 2.2);
  scan = mix(1.0, 0.68 + 0.32 * scan, uScan);
  float flick = 0.95 + 0.05 * sin(uTime * 37.0 + vWorldPos.z * 0.7) * sin(uTime * 11.0);

  float dist = length(vViewPos);
  float fade = 1.0 - smoothstep(uFade.x, uFade.y, dist) * 0.8;

  vec3 core = mix(uCore, uTint, uTintMix);
  vec3 glow = mix(uGlowC, uTint * 0.7, uTintMix);
  vec3 deep = mix(uDeep, uTint * 0.25, uTintMix);

  vec3 col = deep * uFill * 2.0;
  col += glow * fres * 0.55 * uGlow;
  col += mix(glow, core, edge) * edge * 1.8 * uGlow;
  col = mix(col, vec3(1.0, 0.95, 0.7) * (edge + fres * 0.5) * 1.8, uHi);
  col *= scan * flick * fade;

  float alpha = clamp(uFill + edge * 0.95 + fres * 0.28 + uHi * 0.2, 0.0, 1.0) * fade;
  gl_FragColor = vec4(col, alpha);
}`;
