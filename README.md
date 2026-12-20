# A320 Holographic Viewer

An interactive procedural Airbus A320 in a holographic technical viewer with ATA 28 fuel system modeling, a live hover-to-inspect technical panel, six render modes (including a floorless Glass view), and scripted camera tours. Built with static ES modules and Three.js loaded from a CDN import map—no bundler or build step required.

## Running Locally

```bash
npm install
npm start
```

`server.js` serves the static viewer on `http://localhost:3000`. Use `npm run lint` to syntax-check `server.js` and all modules under `js/`.

## Render Modes

Switch modes with keys `1`–`6`, the bottom HUD bar, or deep-link directly via `?mode=1..6`:

| Key | Mode | Default Env | Description |
| --- | --- | --- | --- |
| `1` | Photoreal | Hangar | Lit procedural airframe and livery |
| `2` | Holo Wire | Hangar | Holographic wireframe with internal systems and optional heat core |
| `3` | X-Ray | Hangar | Translucent wireframe over solid internal tanks, cabin, heat core, and runs |
| `4` | Cabin Tunnel | Studio | Interior view of the 28-row cabin and overhead bins |
| `5` | Cinematic | Sky | Sunset sky environment with procedural clouds and engine contrails |
| `6` | Glass | Hangar (floorless) | Clear shell over detailed ATA 28 fuel hardware, engine internals, and runs |

In **Glass (`6`)** mode, the hangar floor, aircraft platform, edge strips, hazard brackets, floor-plane grid lines, and scene fog are hidden so you can orbit underneath the aircraft to inspect belly and lower-wing components unobstructed.

## Features

- **Procedural A320 Airframe**: lofted fuselage with frames, stringers, windows, and doors; swept supercritical wings with sharklets; vertical fin and horizontal stabiliser; CFM56-5B-style turbofans with internal discs; nose and main landing gear; cabin interior; tail-cone APU.
- **ATA 28 Fuel System (Glass View)**: full rib-referenced fuel architecture calibrated against official Airbus A320 Airframe Fuel System manual data (`STA` mm anchors from Rib 1 to Rib 26):
  - **Center Tank**: rectangular flat-walled CWB integral tank (`FR36–FR42`, `Rib 1 L–R`, `8,411.6 L` gross hull vs `6,476 kg` usable + 2% thermal expansion at JET A1 SG `0.785`), internal rib webs with cutouts, spanwise stringers, `FR40/FR41` frame ties, and two triangular wheel-well access panels.
  - **Wing Tanks & Vent Surge Tanks**: inner cells (`Rib 1–15`), outer cells (`Rib 15–22`), sealed collector boxes (`Rib 1–2`), and vent surge tanks (`Rib 22–26`, `50 USG / 190 L` each).
  - **Pumps & Distribution**: 4 wing booster pumps in collector boxes, 2 CT booster pumps on the CWB floor, integral sequence/check valves, suction feed valves, air release valves, 6 rear-spar pump pressure switches (`23/24/27/28/39/40QA`), APU fuel pump (`4QC/90M`), APU LP valve (`3QF/14QM`), engine LP fire shut-off valves (`12/13QM`), crossfeed valve (`10QM`), defuel/transfer valve (`11QM`), and 4 inter-cell transfer valves (`27–30QM`).
  - **Scavenge, Refuel, Venting & Protection**: 6 passive venturi jet pumps (`89/90QM`, `66–69QM`), RH pressure refuel coupling (`40QM`), wing/CT refuel valves (`7/8/10QU`) with outlet diffusers, overwing gravity refuel caps (`42/43QM`), refuel drain (`31/32QM`) & air inlet valves, wing/CT vent lines with `93QM` check valve, float vent valves (`15–18QM`), NACA intakes & vent protectors (`48/49QM`), over-pressure burst discs (`46/47QM`, `540/640PB`, `102/103QM`, `96QM`), CT relief valve (`97QM`), IDG recirculation loop (`FRV`, `122/123QM`, `124/125QM`), and 8 lowest-point water drain valves.
- **Live Technical Inspector (Right Panel)**: replaces the former layers menu with a docked inspector panel. Hover any component in 3D to see its ATA chapter, FIN, subsystem badge, summary, ratings/pressures/power buses, locations, and AMM notes; click to pin and press `Esc` or click `UNPIN` to release. Raycasting prioritizes internal systems (`fuelSys`, `coreMach`, `cables`, then `coreSolid`) so you can pick pumps, valves, pipes, and tanks straight through the glass skin.
- **Camera Tours**: scripted `orbit`, `engine`, `apu`, `wing`, and `cabin` paths.
- **Environments & Settings**: hangar with live dashboards, black studio, and sunset sky with procedural clouds; controls for wire density, line width, glow, explode offset, time of day, engine heat core, flicker, and quality.
- **Optional GLB Import**: drag and drop a `.glb`/`.gltf` file or press `U`.

## Controls

| Input | Action |
| --- | --- |
| `1`–`6` | Switch render mode (`6` = floorless Glass view) |
| Drag / wheel | Orbit (including underneath the aircraft) / zoom |
| Hover | Inspect component in the right-hand Tech Inspector and highlight it in 3D |
| Click | Pin the hovered component's specs (click empty space to unpin) |
| `Esc` | Release the pinned component |
| `R` | Reset the camera for the current mode |
| `H` | Toggle the engine heat core |
| `U` / Drag & drop | Import a `.glb`/`.gltf` model |

## Performance Profile

Built for smooth playback on integrated GPUs with a single forward render pass per frame (no post-processing bloom/AO/DoF), `MeshStandardMaterial` surfaces, lazily initialized studio/sky environments, baked IBL per environment, a 3-octave fbm sky cloud shader, and a frame cap that pauses when the tab is hidden.

| Preset | DPR Cap | FPS Cap | Shadow Map | Clouds |
| --- | --- | --- | --- | --- |
| Low | `0.85` | `30` | Off | `36` |
| **Medium** *(default)* | `1.0` | `40` | `1024` | `60` |
| High | `1.5` | `60` | `1536` | `96` |
| Ultra | `2.0` | `60` | `2048` | `140` |

## Project Structure

```text
server.js             Express static server (port 3000)
index.html            import map, HUD layout, Tech Inspector container
css/                  base, hud, panel, info styles (layers.css unused)
js/main.js            application wiring, render modes, floor toggling, input handling
js/config/            runtime settings and quality presets
js/core/              uniforms, category registry, pickables, renderer, resize, frame loop
js/geometry/          airfoil, loft, mirror, grid lines, barycentric, shapes
js/shaders/           holo wire, laser wire, heat, sky, cloud, particles, wipe (GLSL)
js/materials/         material families and shared highlight/look controller
js/livery/            palette and procedural fuselage/fin canvas textures
js/aircraft/          airframe builders: fuselage, wing, fin, hStab, engine, engineInternals,
                      landingGear, pylon, cabin, windows, skin, internals, centerTank,
                      fuelSystem, apu, dust, dims
js/environment/       hangar (separable floorGroup), studio, sky, IBL bake, dashboards
js/modes/             mode category definitions and wipe transition manager
js/camera/            damped orbit controls, tweening, presets, and scripted tours
js/ui/                hud, settings panel, prioritized 3D picker, deep-tech info panel,
                      status bar, loader
js/data/parts.js      ATA 28 fuel system and airframe technical specs database
js/loaders/glb.js     optional GLB/GLTF import
```

> Note: `js/layers/`, `js/ui/layerPanel.js`, `css/layers.css`, `js/parts/`, and `js/data/partsDb.js` remain on disk from the earlier Phase 2 layers prototype and are no longer loaded by the app.
