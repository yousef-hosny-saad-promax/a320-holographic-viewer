// Fuel flow overlay shader: travelling pulses along a tube so the manifold ring and the
// pump feed lines read as carrying fuel. Runs additively over the solid gold plumbing.
export const fuelFlowVertex = /* glsl */ `
#include <clipping_planes_pars_vertex>
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewPos;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mvPosition.xyz;
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;

export const fuelFlowFragment = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uHot;
uniform float uAxis;
uniform float uCount;
uniform float uSpeed;
uniform float uDir;
uniform float uGain;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vViewPos;

void main() {
  #include <clipping_planes_fragment>
  // uAxis 0: flow runs along the geometry's u (tubes, rings). 1: along v (cylinder branches).
  float s = mix(vUv.x, vUv.y, step(0.5, uAxis));
  float phase = fract(s * uCount - uTime * uSpeed * uDir);

  // comet-like pulse: a bright head with a soft tail
  float head = smoothstep(0.62, 1.0, phase);
  float tail = smoothstep(0.0, 0.62, phase) * (1.0 - smoothstep(0.35, 0.62, phase));
  float pulse = head * 1.15 + tail * 0.3;

  // glowing sleeve: brighter at grazing angles so the tube edge lights up
  vec3 V = normalize(-vViewPos);
  float fres = 1.0 - abs(dot(normalize(vNormalV), V));
  float sleeve = 0.05 + 0.26 * pow(fres, 2.0);

  vec3 col = mix(uColor, uHot, head * 0.85);
  float lit = (sleeve + pulse * 1.25) * uGain;
  gl_FragColor = vec4(col * lit, 1.0);
}`;
