// Laser-wire hologram shader: translucent cyan volume with a hot fresnel edge, matching the
// wireframe hologram look used for the pilot figure (glowing wire cage over a faint body).
export const laserVertex = /* glsl */ `
#include <clipping_planes_pars_vertex>
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
void main() {
  vObj = position;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vV = mvPosition.xyz;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;

export const laserFragment = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform float uTime;
uniform vec3 uEdge;
uniform vec3 uCore;
uniform float uGain;
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;

void main() {
  #include <clipping_planes_fragment>
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(-vV))), 1.45);
  // slow vertical shimmer so the hologram feels alive without flickering
  float shimmer = 0.9 + 0.1 * sin(uTime * 2.1 + vObj.y * 4.0 + vObj.z * 1.5);
  vec3 col = mix(uCore, uEdge, fres);
  float a = (0.06 + 0.9 * fres) * uGain * shimmer;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
}`;
