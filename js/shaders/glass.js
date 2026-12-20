// Clear-glass airframe surface: high transmission, fresnel-white silhouette, soft sky sheen.
// Tuned to read like the reference clip — the skin almost disappears face-on and lights up
// along curvature and edges, so internal structure stays readable through it.
export const glassVertex = /* glsl */ `
#include <clipping_planes_pars_vertex>
varying vec3 vN;
varying vec3 vV;
varying vec3 vW;

void main() {
  vec4 lp = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    lp = instanceMatrix * lp;
  #endif
  vec4 wp = modelMatrix * lp;
  vW = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  vV = mvPosition.xyz;
  vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;

export const glassFragment = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform vec3 uTint;
uniform vec3 uSkyLow;
uniform vec3 uSkyHigh;
uniform float uBody;
uniform float uRim;
uniform float uRefl;
uniform float uFrost;
uniform float uTime;
varying vec3 vN;
varying vec3 vV;
varying vec3 vW;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
  #include <clipping_planes_fragment>
  vec3 N = normalize(vN);
  vec3 V = normalize(-vV);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 3.2);

  // Reflection of the sky dome, used both for the broad sheen and the cool tint.
  vec3 R = reflect(-V, N);
  float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(uSkyLow, uSkyHigh, up);
  float sheen = pow(max(dot(R, normalize(vec3(0.35, 0.86, 0.36))), 0.0), 9.0);
  float broadSheen = pow(max(dot(R, normalize(vec3(-0.5, 0.55, -0.6))), 0.0), 4.0) * 0.45;

  // Frosted micro-variation keeps large panels from looking like flat cellophane.
  float grain = hash(floor(vW * 9.0)) - 0.5;
  float frost = grain * uFrost * (0.35 + 0.65 * fres);

  vec3 col = mix(uTint, vec3(1.0), fres * 0.9);
  col = mix(col, sky, 0.35);
  col += sky * (sheen + broadSheen) * uRefl;
  col += vec3(1.0) * fres * 1.15;
  col += vec3(0.85, 0.95, 1.0) * frost;

  float alpha = uBody + fres * uRim + (sheen + broadSheen) * uRefl * 0.38;
  alpha += frost * 0.5;
  alpha = clamp(alpha, 0.0, 0.97);

  // Hairline specular on the silhouette so the shell keeps a crisp glass edge.
  float edgeLine = smoothstep(0.58, 0.94, fres + sheen * 0.6);
  col += vec3(1.0) * edgeLine * 0.85;
  alpha = max(alpha, edgeLine * 0.72);

  gl_FragColor = vec4(col, alpha);
}`;
