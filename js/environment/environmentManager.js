// Environment manager: hangar / studio / sky. Owns lights, IBL and background/visibility per environment.
// Sky and studio IBL are built lazily on first use to keep startup light.
import * as THREE from 'three';
import { buildHangar } from './hangar.js';
import { buildStudio } from './studio.js';
import { Dashboard } from './dashboard.js';
import { SkyEnvironment } from './skyEnvironment.js';
import { IBLBaker } from './ibl.js';
import { DIM } from '../aircraft/dims.js';

export class Environments {
  constructor(scene, renderer, q) {
    this.scene = scene;
    this.renderer = renderer;
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.fill = new THREE.DirectionalLight(0x88aaff, 0.35);
    this.hemi = new THREE.HemisphereLight(0x8899bb, 0x080a10, 0.25);
    this.sunDir = new THREE.Vector3(0.6, 0.12, -0.8).normalize();

    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    const sc = this.sun.shadow.camera;
    sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 220;
    this.sun.target.position.set(0, -1, 0);

    this.hangar = buildHangar();
    this.studio = null;
    this.sky = null;
    this.dashboards = new Dashboard();
    this.dashGroup = this.dashboards.build();

    scene.add(this.hangar, this.dashGroup, this.sun, this.sun.target, this.fill, this.hemi);

    this.ibl = new IBLBaker(renderer);
    this.iblHangar = this.ibl.bakeHangar();
    this.iblStudio = null;
    this.iblSky = null;

    this.current = 'hangar';
    this.glassFloor = false;
    this.setShadowSize(q.shadow);
    this.set('hangar');
  }

  setGlassFloor(on) {
    this.glassFloor = !!on;
    this.applyFloorVisibility();
    if (this.current === 'hangar') {
      this.scene.fog = this.glassFloor ? null : new THREE.FogExp2(0x02050a, 0.0045);
    }
  }

  applyFloorVisibility() {
    if (this.hangar?.userData.floor) this.hangar.userData.floor.visible = !this.glassFloor;
    if (this.studio?.userData.floor) this.studio.userData.floor.visible = !this.glassFloor;
  }

  setShadowSize(n) {
    this.sun.castShadow = n > 0;
    if (n <= 0) return;
    this.sun.shadow.mapSize.set(n, n);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  set(env) {
    this.current = env;
    const sc = this.scene;

    this.hangar.visible = env === 'hangar';
    this.dashGroup.visible = env === 'hangar';

    if (!this.studio && env === 'studio') {
      this.studio = buildStudio();
      sc.add(this.studio);
    }
    if (this.studio) this.studio.visible = env === 'studio';

    if (env === 'sky') {
      if (!this.sky) {
        this.sky = new SkyEnvironment(this.cloudCount ?? 60);
        sc.add(this.sky.group);
      }
      this.sky.group.visible = true;
      if (!this.iblSky) {
        this.iblSky = this.ibl.bakeSky(this.sky.dome.material);
      }
    } else if (this.sky) {
      this.sky.group.visible = false;
    }

    if (env === 'hangar') {
      sc.background = new THREE.Color(0x02050a);
      sc.fog = this.glassFloor ? null : new THREE.FogExp2(0x02050a, 0.0045);
      sc.environment = this.iblHangar;
      sc.environmentIntensity = 0.95;
      this.sun.color.set(0xcfe0ff);
      this.sun.intensity = 1.9;
      this.sun.position.set(14, 32, 16);
      this.fill.intensity = 0.35;
      this.hemi.intensity = 0.25;
    } else if (env === 'studio') {
      if (!this.iblStudio) this.iblStudio = this.ibl.bakeStudio();
      sc.background = new THREE.Color(0x000000);
      sc.fog = null;
      sc.environment = this.iblStudio;
      sc.environmentIntensity = 0.65;
      this.sun.color.set(0xffffff);
      this.sun.intensity = 1.5;
      this.sun.position.set(20, 30, 24);
      this.fill.intensity = 0.2;
      this.hemi.intensity = 0.12;
    } else {
      sc.background = null;
      sc.fog = null;
      sc.environment = this.iblSky;
      sc.environmentIntensity = 1.0;
      this.applySun();
    }
    this.sun.target.position.set(0, -1, 0);
    this.applyFloorVisibility();
  }

  applySun() {
    if (this.current !== 'sky' || !this.sky) return;
    const d = this.sky.sunDir;
    this.sun.position.copy(d).multiplyScalar(90);
    const dusk = 1 - THREE.MathUtils.smoothstep(Math.abs(d.y), 0, 0.45);
    this.sun.color.set(0xffffff).lerp(new THREE.Color(0xff9a55), dusk);
    this.sun.intensity = 3.0 * THREE.MathUtils.smoothstep(d.y, -0.08, 0.15) + 0.15;
    this.hemi.intensity = 0.35;
  }

  setTimeOfDay(h) {
    if (!this.sky) return;
    this.sky.setTimeOfDay(h);
    this.applySun();
  }

  rebakeSky() {
    if (!this.sky) return;
    const old = this.iblSky;
    this.iblSky = this.ibl.bakeSky(this.sky.dome.material);
    old?.dispose();
    if (this.current === 'sky') this.scene.environment = this.iblSky;
  }

  update(t, camera, dt, pxScale) {
    if (this.current === 'hangar') this.dashboards.update(t);
    if (this.current === 'sky' && this.sky) {
      this.sky.update(t, dt, camera, [
        new THREE.Vector3(DIM.engineX, DIM.engineY, DIM.engineZ - 3.3),
        new THREE.Vector3(-DIM.engineX, DIM.engineY, DIM.engineZ - 3.3),
      ], pxScale);
    }
  }

  setQuality(q) {
    this.cloudCount = q.clouds;
    this.setShadowSize(q.shadow);
    if (this.sky) this.sky.setCloudCount(q.clouds);
  }
}
