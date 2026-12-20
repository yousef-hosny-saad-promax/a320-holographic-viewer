// Cinematic sunset environment: gradient sky dome, instanced clouds, engine contrails and a distant trail.
import * as THREE from 'three';
import { skyMaterial } from '../materials/skyMaterial.js';
import { cloudMaterial } from '../materials/cloudMaterial.js';
import { particleMaterial } from '../materials/particleMaterial.js';

export class SkyEnvironment {
  constructor(cloudCount = 60) {
    this.group = new THREE.Group();
    this.group.name = 'sky';
    this.group.userData.env = 'sky';

    this.sunDir = new THREE.Vector3(0.6, 0.12, -0.8).normalize();
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), skyMaterial(this.sunDir));
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -100;
    this.group.add(this.dome);

    this.cloudUniforms = {
      uTime: { value: 0 },
      uSpeed: { value: 38 },
      uCamPos: { value: new THREE.Vector3() },
      uSunView: { value: new THREE.Vector2(0.7, 0.2) },
      uSunCol: { value: new THREE.Color('#ffb56b') },
      uShadowCol: { value: new THREE.Color('#8f7aa8') },
      uDay: { value: 0.5 },
    };
    this.clouds = null;
    this.buildClouds(cloudCount);

    // contrail particles
    const n = 900;
    this.trail = {
      n,
      pos: new Float32Array(n * 3),
      age: new Float32Array(n).fill(99),
      size: new Float32Array(n),
      alpha: new Float32Array(n),
      head: 0,
      acc: 0,
    };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.trail.pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.trail.size, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.trail.alpha, 1));
    this.contrail = new THREE.Points(g, particleMaterial('#ffe9ef', 0.5));
    this.contrail.frustumCulled = false;
    this.group.add(this.contrail);

    // distant high-altitude trail
    const far = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 2.2),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffd9e6'), transparent: true, opacity: 0.75,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      }),
    );
    far.position.set(300, 480, -800);
    far.rotation.set(0, 0.3, 0.32);
    this.group.add(far);

    this.setTimeOfDay(17.7);
  }

  buildClouds(count) {
    if (this.clouds) {
      this.group.remove(this.clouds);
      this.clouds.geometry.dispose();
    }
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    g.setAttribute('uv', base.attributes.uv);

    const data = new Float32Array(count * 4);
    const seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const high = i < count * 0.1;
      const x = (Math.random() - 0.5) * 2400;
      const z = (Math.random() - 0.5) * 700;
      const y = high ? 120 + Math.random() * 260 : -75 + Math.random() * 40 - Math.abs(x) * 0.012;
      const s = high ? 420 + Math.random() * 520 : 140 + Math.random() * 260;
      data.set([x, y, z, s], i * 4);
      seed.set([Math.random() * 40, high ? 1 : 0], i * 2);
    }
    g.setAttribute('aData', new THREE.InstancedBufferAttribute(data, 4));
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 2));
    g.instanceCount = count;

    this.clouds = new THREE.Mesh(g, cloudMaterial(this.cloudUniforms));
    this.clouds.frustumCulled = false;
    this.clouds.renderOrder = -50;
    this.group.add(this.clouds);
    base.dispose();
  }

  setCloudCount(n) {
    this.buildClouds(n);
  }

  setTimeOfDay(hours) {
    const elev = Math.sin(((hours - 6) / 12) * Math.PI) * 70 * Math.PI / 180;
    const az = THREE.MathUtils.degToRad(210 + (hours - 12) * 4);
    this.sunDir.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)).normalize();

    const day = THREE.MathUtils.smoothstep(this.sunDir.y, -0.12, 0.35);
    const dusk = 1 - THREE.MathUtils.smoothstep(Math.abs(this.sunDir.y), 0.0, 0.45);
    this.cloudUniforms.uDay.value = day;
    this.cloudUniforms.uSunCol.value.set('#ffffff').lerp(new THREE.Color('#ff9b5e'), dusk);
    this.cloudUniforms.uShadowCol.value.set('#9fb3d6').lerp(new THREE.Color('#8a74a6'), dusk);
  }

  /** Per-frame update. engines: world positions of both exhausts. */
  update(t, dt, camera, engines, pxScale) {
    if (this.dome.material.uniforms) this.dome.material.uniforms.uTime.value = t;
    this.cloudUniforms.uTime.value = t;

    const v = this.sunDir.clone().transformDirection(camera.matrixWorldInverse);
    this.cloudUniforms.uSunView.value.set(v.x, v.y).normalize();
    this.cloudUniforms.uCamPos.value.copy(camera.position);

    const T = this.trail;
    T.acc += dt * 26;
    while (T.acc >= 1) {
      T.acc -= 1;
      for (const e of engines) {
        const i = T.head;
        T.head = (T.head + 1) % T.n;
        T.pos.set([e.x + (Math.random() - 0.5) * 0.15, e.y, e.z], i * 3);
        T.age[i] = 0;
      }
    }
    const speed = 38;
    for (let i = 0; i < T.n; i++) {
      if (T.age[i] > 20) { T.alpha[i] = 0; continue; }
      T.age[i] += dt;
      const a = T.age[i];
      T.pos[i * 3 + 2] -= speed * dt;
      T.pos[i * 3 + 1] += dt * 0.12 * Math.min(a, 6);
      T.pos[i * 3] += Math.sin(i * 12.9) * 0.2 * dt * Math.min(a, 8);
      T.size[i] = 0.55 + a * 0.12;
      T.alpha[i] = Math.min(1, a * 3) * Math.max(0, 1 - a / 20) * 0.75;
    }
    const g = this.contrail.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aAlpha.needsUpdate = true;
    this.contrail.material.uniforms.uScale.value = pxScale;
  }
}
