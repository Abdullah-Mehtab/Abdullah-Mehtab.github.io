# Play Asset Pipeline

This folder contains source assets for the `/play` world.

- `source/blender/export_sabre_turbo.py`: the Blender Python generator for the car.
- `source/blender/export_medieval_world.py`: the Blender Python generator for the protected FCC/S-block building.
- `source/blender/build_island.py`: the Blender Python generator for the island: its terrain, roads and street lamps. It reads the road and stop layout that `tools/export-layout.mjs` writes from `play-src/src/world/worldData.js`.
- `source/blender/stop_kit.py`: the shapes a stop is modelled from. `source/blender/stop_contact.py` is the Contact stop, written with it. `build_island.py` stands each built stop on its place from `worldData.js`, facing the nearest road.
- `source/js/create-sabre-turbo.mjs`: a Node/Three.js car generator that the build does not call.
- Exported runtime assets are written into `play-src/assets/` and bundled by Vite.

Run:

```powershell
npm run play:assets
```

By default, the asset builder reuses the committed GLB files so normal validation does not rewrite large binary assets. It stops with an error if any of them is missing, because only Blender can rebuild them: the protected car is the Blender export.

Set `PLAY_ASSETS_BLENDER=1` to regenerate the models with Blender. The builder checks `BLENDER`, the local portable Blender path at `C:\Tools\blender-4.5.0-windows-x64\blender.exe`, and then `blender` on `PATH`.

The page loads three model files: `sabre-turbo.glb` for the car, `runtime-props.glb` for the FCC/S-block building, and `island.glb` for the ground, roads, lamps and the built stops.
