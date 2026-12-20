// Procedural sunset sky dome (gradient + sun disc + stars).
export const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

export const skyFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform float uTime;
varying vec3 vDir;

float hash3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }

void main() {
  vec3 d = normalize(vDir);
  float sunH = uSunDir.y;
  float day = smoothstep(-0.12, 0.35, sunH);
  float dusk = 1.0 - smoothstep(0.0, 0.45, abs(sunH + 0.02));

  float e = clamp(d.y, -0.2, 1.0);
  float h = pow(1.0 - clamp(e, 0.0, 1.0), 2.4);
  vec2 az = normalize(d.xz + 1e-5);
  vec2 saz = normalize(uSunDir.xz + 1e-5);
  float towardSun = pow(max(dot(az, saz), 0.0), 2.5);

  vec3 zenithNight = vec3(0.012, 0.018, 0.06);
  vec3 zenithDusk  = vec3(0.22, 0.30, 0.62);
  vec3 zenithDay   = vec3(0.16, 0.38, 0.80);
  vec3 zen = mix(zenithNight, mix(zenithDusk, zenithDay, smoothstep(0.1, 0.6, sunH)), day);

  vec3 horDay   = vec3(0.70, 0.82, 0.95);
  vec3 horDuskA = vec3(1.00, 0.60, 0.26);
  vec3 horDuskB = vec3(0.86, 0.56, 0.72);
  vec3 horNight = vec3(0.03, 0.04, 0.10);
  vec3 horDusk = mix(horDuskB, horDuskA, towardSun);
  vec3 hor = mix(horNight, mix(horDay, horDusk, dusk), day);

  vec3 col = mix(zen, hor, h);
  col += vec3(1.0, 0.45, 0.15) * towardSun * dusk * pow(h, 1.5) * 0.9;

  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col += vec3(1.0, 0.78, 0.45) * (pow(sd, 900.0) * 6.0 + pow(sd, 40.0) * 0.55 + pow(sd, 6.0) * 0.18) * smoothstep(-0.15, 0.05, sunH + 0.1);
  col = mix(col, mix(hor, vec3(0.45, 0.28, 0.30), 0.5), smoothstep(0.0, -0.2, d.y));

  vec3 cell = floor(d * 220.0);
  float r = hash3(cell);
  float star = step(0.9968, r) * (0.55 + 0.45 * sin(uTime * 2.0 + r * 80.0));
  float starVis = (1.0 - day * 0.9) * smoothstep(0.05, 0.5, d.y) + dusk * 0.35 * smoothstep(0.3, 0.8, d.y);
  col += vec3(0.85, 0.9, 1.0) * star * starVis * 1.5;
  gl_FragColor = vec4(col, 1.0);
}`;
