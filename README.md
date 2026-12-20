# A320 Holographic Viewer (light build)

A procedural Airbus A320 in a holographic technical viewer. No build step: static ES modules and
three.js loaded from a CDN import map. Open `index.html` from any static server.

## Performance profile

This build is a deliberate rewrite of the earlier viewer for low-end and integrated GPUs:

- **No post-processing.** The dual-composer selective bloom, GTAO, depth of field, grain and
  chromatic-aberration passes are gone. One forward render per frame.
- **Default quality `Medium`** — DPR capped at 1.0, 40 fps cap, 1024 shadow map, 60 cloud puffs,
  1024×2048 livery texture, reduced fuselage/loft tessellation.
- `MeshStandardMaterial` instead of `MeshPhysicalMaterial` (no clearcoat or transmission).
- No rectangle area lights and no lens flare; emissive strips plus a sun/hemisphere pair carry the light.
- Procedural textures are generated at quality-dependent sizes and re-generated only when quality changes.
- IBL is baked once per environment, and the studio/sky environments are built lazily on first use.
- Sky uses a 3-octave fbm cloud shader with a two-step sun march; no volumetric passes.
- Frame loop is capped per quality preset and pauses when the tab is hidden.

Quality presets: `Low` (no shadows, DPR 0.85, 30 fps), `Medium` (default), `High`, `Ultra`.

## Features

- Five render modes with a scan-plane wipe transition: Photoreal, Holo Wire, X-Ray, Cabin Tunnel, Cinematic.
- Procedural aircraft: lofted fuselage with frames, stringers, windows and doors; wings with sharklets;
  fin and horizontal stabilisers; CFM56-style engines with fan discs; landing gear; systems and cabin internals.
- Hover/click picking with a leader line and a component spec sheet.
- Scripted camera tours (engine, wing, cabin, orbit) and an explode slider.
- Environments: hangar with live production dashboards, black studio, cinematic sunset sky with
  clouds and engine contrails.
- Settings panel: wire density, line width, glow, explode, time of day, engine heat, flicker, quality.
- Optional GLB import (drag and drop, or press `U`).
- **Phase 2 structural layers:** a parts database and one module per component, 86 components
  across 133 layers (left/right instances are separate layers), browsable from a categorised
  side menu.

## Controls

| Input | Action |
| --- | --- |
| `1`–`5` | Switch render mode |
| Drag / wheel | Orbit / zoom |
| `R` | Reset the camera for the current mode |
| `H` | Toggle the engine heat core |
| `Esc` | Clear the selected component |
| `U` | Import a `.glb` model |
| `L` | Collapse or expand the layer menu |
| Drag and drop | Import a `.glb` model |

## Structure

```
index.html            import map, HUD skeleton
css/                  base, hud, panel, layers, info styles
js/main.js            application wiring and frame tick
js/config/            settings, quality presets
js/core/              uniforms, category registry, renderer, resize, frame loop
js/geometry/          airfoil, loft, mirror, grid lines, barycentric, shapes
js/shaders/           holo wire, heat, sky, cloud, particles, wipe (GLSL strings)
js/materials/         one module per material family, plus the shared look controller
js/livery/            palette, fuselage and fin liveries (canvas textures)
js/aircraft/          dimensions and one builder per airframe feature
js/environment/       hangar, studio, sky, IBL bake, dashboards, environment manager
js/modes/             mode categories and the wipe transition manager
js/camera/            orbit controls, camera tween, presets and tours
js/ui/                hud, settings panel, picking, info panel, status bar, loader
js/data/parts.js      component spec sheet content
js/data/partsDb.js    Phase 2 parts database (identity, category, sides, dimensions, material)
js/parts/<category>/  one geometry module per component, 86 files
js/layers/            layer manager: one group per part side, lazily built per module
js/ui/layerPanel.js   categorised layer menu with a dropdown per category
js/loaders/glb.js     optional GLB import
```

## Phase 2 — structural breakdown

The airframe is being rebuilt as an engineering-accurate assembly, one component at a time.
Everything is driven by `js/data/partsDb.js`:

```js
{ id: 'fus.radome', name: 'Radome', code: 'FUS-01', cat: 'fuselage', file: 'radome',
  sides: ['C'], structure: 'secondary',
  size: [1.90, 1.85, 1.50], pos: [0, 0.10, 17.90],
  material: 'GFRP / quartz laminate', note: '…' }
```

- `size` is the nominal envelope `[width x, height y, length z]` in metres; `pos` is its centre
  on the model datum (+Z nose, +Y up, origin on the fuselage centre line at mid-length).
  Side `L` layers mirror across `x = 0`.
- `structure` follows the primary/secondary classification of the structure breakdown figure.
- Values are nominal envelopes read off the procedural airframe datum; each is replaced with
  type-design/SRM values as its geometry module is built.

### Layer categories

| Category | Prefix | Scope |
| --- | --- | --- |
| Frame | `FRM` | Primary structure: frames, stringers, spars, ribs, skin panels |
| Fuselage | `FUS` | Shells, fairings and doors |
| Wings | `WNG` | Leading and trailing edge devices, tip |
| Engines | `ENG` | Inlet, fan, reverser, core modules, pylon |
| Landing Gears | `GER` | Nose and main gear assemblies and doors |
| Empennage | `EMP` | Fin, rudder, stabilisers, elevators, dorsal fin |
| Systems | `SYS` | Fuel, hydraulics, electrics, ECS |
| Interior | `INT` | Cabin, monuments and flight deck |

Each component has its own module, e.g. `js/parts/engines/fan-blades.js`, exporting `id` and
`build(ctx)`. `build` returns `null` while the geometry is still to be modelled, so the layer
bookkeeping works identically before and after a part is modelled. The layer manager imports a
module only when its layer is first selected, so 133 empty layers cost almost nothing at runtime.

Selecting a layer in the side menu shows its dimensions, material and structure class, draws its
envelope in the scene, and offers `FOCUS LAYER` to fly the camera to it.

Every feature lives in its own module; nothing is bundled or transpiled.
