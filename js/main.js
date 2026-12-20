// A320 holographic viewer — application entry point. Wires the modules together.
import * as THREE from 'three';
import { settings } from './config/settings.js';
import { QUALITY, DEFAULT_QUALITY } from './config/quality.js';
import { createRenderer, applyRendererQuality } from './core/renderer.js';
import { createResize } from './core/resize.js';
import { startFrameLoop } from './core/frameLoop.js';
import { partGroups, pickables } from './core/registry.js';
import { refreshLook, setLineResolution, tickLook } from './materials/look.js';
import { buildAircraft } from './aircraft/aircraft.js';
import { tickDust } from './aircraft/dust.js';
import { Environments } from './environment/environmentManager.js';
import { ModeManager } from './modes/modeManager.js';
import { DEFAULT_ENV } from './modes/modeConfig.js';
import { Orbit } from './camera/orbit.js';
import { CameraTween } from './camera/flyTo.js';
import { CameraDirector, VIEWS } from './camera/paths.js';
import { Hud } from './ui/hud.js';
import { Panel } from './ui/panel.js';
import { Picker } from './ui/picking.js';
import { InfoPanel } from './ui/infoPanel.js';
import { StatusBar } from './ui/statusBar.js';
import { Loader } from './ui/loader.js';
import { LayerManager } from './layers/layerManager.js';
import { LayerPanel } from './ui/layerPanel.js';
import { loadGLB } from './loaders/glb.js';

const $ = (id) => document.getElementById(id);
const wait = () => new Promise((r) => setTimeout(r, 16));

async function boot() {
  const loader = new Loader($('loading'));
  loader.set(0.05, 'INITIALISING RENDERER');

  settings.quality = settings.quality || DEFAULT_QUALITY;
  let q = QUALITY[settings.quality] ?? QUALITY[DEFAULT_QUALITY];

  const canvas = $('c');
  let renderer;
  try {
    renderer = createRenderer(canvas);
  } catch {
    loader.error('WEBGL2 UNAVAILABLE IN THIS BROWSER');
    return;
  }
  applyRendererQuality(renderer, q);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 3000);

  loader.set(0.25, 'GENERATING AIRFRAME');
  await wait();

  const aircraft = buildAircraft(q);
  scene.add(aircraft.root);

  loader.set(0.55, 'BAKING ENVIRONMENT');
  await wait();

  const envs = new Environments(scene, renderer, q);
  envs.setQuality(q);

  const modes = new ModeManager(scene);
  modes.initClipping();

  const orbit = new Orbit(camera, canvas, new THREE.Vector3(0, -1, 0));
  const tween = new CameraTween(camera);
  const director = new CameraDirector(camera, tween, orbit);
  director.jumpTo(VIEWS[1]);
  modes.snap(1);

  const info = new InfoPanel($('info'));
  const picker = new Picker({
    dom: canvas, camera, info, label: $('label'), leader: $('leader'),
  });
  picker.setActive(modes.active);
  picker.isDragging = () => orbit.dragging;

  const status = new StatusBar($('status'));
  const hud = new Hud({
    modes: $('modes'),
    paths: $('paths'),
    onMode: (n) => setMode(n),
    onPath: (id) => {
      if (director.name === id) director.stop();
      else director.play(id);
    },
  });
  hud.setMode(1);

  director.onChange = (name) => hud.setPath(name);
  orbit.onInteract = () => { if (director.playing) director.stop(); };

  // Phase 2 structural layers: one group per part side, driven from the parts database.
  const layers = new LayerManager(scene);
  const layerPanel = new LayerPanel($('layers'), {
    layers,
    onFocus: (part, side) => {
      const v = layers.focusTarget(part, side);
      director.goTo({ position: v.position, target: v.target, fov: 38 }, 1.2);
    },
  });

  const setQuality = (name) => {
    q = QUALITY[name];
    if (!q) return;
    settings.quality = name;
    const dpr = applyRendererQuality(renderer, q);
    loop.setFps(q.fps);
    envs.setQuality(q);
    aircraft.setLivery(q);
    onResize(window.innerWidth, window.innerHeight, dpr);
    panel.sync();
  };

  const setMode = (n) => {
    if (modes.mode === n && !modes.busy) return;
    modes.go(n, settings.heat);
    picker.setActive(modes.active);
    hud.setMode(n);
    director.goTo(VIEWS[n], 1.6);
    const env = DEFAULT_ENV[n] ?? 'hangar';
    if (env !== envs.current) envs.set(env);
  };

  const panel = new Panel($('panel'), {
    look: () => refreshLook(),
    heat: () => {
      modes.go(modes.mode, settings.heat);
      picker.setActive(modes.active);
    },
    time: () => {
      envs.setTimeOfDay(settings.timeOfDay);
      clearTimeout(panel._t);
      panel._t = setTimeout(() => envs.rebakeSky(), 450);
    },
    quality: setQuality,
    resetView: () => director.goTo(VIEWS[modes.mode], 1.2),
  });

  refreshLook();

  const basePos = new Map();
  for (const [name, g] of partGroups) basePos.set(name, g.position.clone());

  const tmp = new THREE.Vector2();
  const onResize = (w, h, dpr) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(tmp);
    setLineResolution(tmp.x, tmp.y);
  };
  createResize({ renderer, camera, onResize });
  onResize(window.innerWidth, window.innerHeight, renderer.getPixelRatio());

  // explode: offset each assembly along its authored direction
  const applyExplode = () => {
    for (const [name, g] of partGroups) {
      const base = basePos.get(name);
      const v = g.userData.explode;
      if (!base || !v) continue;
      g.position.set(base.x + v.x * settings.explode, base.y + v.y * settings.explode, base.z + v.z * settings.explode);
    }
  };

  let statusAcc = 0;
  let pxScale = 800;
  const updatePx = () => {
    renderer.getDrawingBufferSize(tmp);
    pxScale = tmp.y * 0.9;
  };
  updatePx();

  const tick = (dt, t) => {
    if (orbit.enabled) orbit.update(dt);
    director.update(dt);
    modes.update(dt);
    applyExplode();
    tickLook(t);
    tickDust(dt, pxScale);
    envs.update(t, camera, dt, pxScale);
    picker.update(dt);
    status.tick(dt);
    statusAcc += dt;
    if (statusAcc >= 0.5) {
      statusAcc = 0;
      status.render({ mode: modes.mode, quality: settings.quality, env: envs.current, tris: renderer.info.render.triangles });
    }
    renderer.render(scene, camera);
  };

  const loop = startFrameLoop({ tick, fps: q.fps });

  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 6) setMode(n);
    else if (e.key === 'r' || e.key === 'R') director.goTo(VIEWS[modes.mode], 1.2);
    else if (e.key === 'h' || e.key === 'H') { settings.heat = !settings.heat; modes.go(modes.mode, settings.heat); picker.setActive(modes.active); }
    else if (e.key === 'Escape') picker.deselect();
    else if (e.key === 'u' || e.key === 'U') fileInput.click();
    else if (e.key === 'l' || e.key === 'L') layerPanel.toggle();
  });

  // optional GLB import
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.glb,.gltf';
  fileInput.style.display = 'none';
  document.body.appendChild(fileInput);
  const importGLB = async (file) => {
    if (!file) return;
    try {
      const root = await loadGLB(file);
      scene.add(root);
      picker.setActive(modes.active);
      status.render({ mode: modes.mode, quality: settings.quality, env: envs.current, tris: renderer.info.render.triangles });
      hud.setMode(modes.mode);
    } catch {
      info.show('custom');
    }
  };
  fileInput.addEventListener('change', () => importGLB(fileInput.files[0]));
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    importGLB(e.dataTransfer?.files?.[0]);
  });

  // initial env + panel state
  envs.set(DEFAULT_ENV[1]);
  panel.sync();

  // Deep link: ?mode=1..6 opens the viewer directly in that render mode, skipping the wipe.
  const deepMode = Number(new URLSearchParams(location.search).get('mode'));
  if (deepMode >= 1 && deepMode <= 6) {
    modes.snap(deepMode, settings.heat);
    picker.setActive(modes.active);
    hud.setMode(deepMode);
    director.jumpTo(VIEWS[deepMode]);
    const deepEnv = DEFAULT_ENV[deepMode] ?? 'hangar';
    if (deepEnv !== envs.current) envs.set(deepEnv);
  }

  panel.sync();
  status.render({ mode: modes.mode, quality: settings.quality, env: envs.current, tris: null });

  loader.set(0.9, 'COMPILING SHADERS');
  await wait();
  renderer.compile(scene, camera);
  loader.done();

  window.__viewer = { scene, camera, renderer, modes, director, envs, settings, picker, aircraft, setMode, setQuality, pickables, layers, layerPanel };
}

boot().catch((err) => {
  console.error(err);
  const l = new Loader($('loading'));
  l.error('FAILED TO START — SEE CONSOLE');
});
