# Play Asset Pipeline

This folder contains source assets for the `/play` world.

- `source/blender/export_sabre_turbo.py`: the Blender Python generator for the car.
- `source/blender/export_medieval_world.py`: the Blender Python generator for the protected FCC/S-block building.
- `source/blender/build_island.py`: the Blender Python generator for the island: its terrain, roads, street lamps, stops and scenery. It reads the road and stop layout that `tools/export-layout.mjs` writes from `play-src/src/world/worldData.js`.
- `source/blender/stop_kit.py`: the shapes a stop is modelled from. Each built stop is one file written with it: `stop_contact.py`, `stop_awards.py`, `stop_career.py`, `stop_security.py`, `stop_projects.py`, `stop_todo.py`, `stop_circuit.py`, `stop_potato.py`. `stop_fcc.py` is the grounds of the university only; its building is the FCC model, which the game stands on that plot with its entrance to the road. `build_island.py` stands each built stop on its place from `worldData.js`, facing the nearest road.
- `source/blender/landscape.py`: the land inside the loop, described once: the down, the knolls, the lagoon, the path, and where the wood and the olive grove stand. `build_island.py` shapes and paints the terrain from it and `scenery.py` plants on it.
- `source/blender/scenery.py`: the trees, palms and shore rocks, and the rules that place them: an avenue down the boulevard, trees behind each stop, groves near the roads, palms along the top of the beach, rocks at the waterline. Nothing is placed by hand, and the seeds are fixed, so every build gives the same island.
- `source/js/create-sabre-turbo.mjs`: a Node/Three.js car generator that the build does not call.
- Exported runtime assets are written into `play-src/assets/` and bundled by Vite.

Run:

```powershell
npm run play:assets
```

By default, the asset builder reuses the committed GLB files so normal validation does not rewrite large binary assets. It stops with an error if any of them is missing, because only Blender can rebuild them: the protected car is the Blender export.

Set `PLAY_ASSETS_BLENDER=1` to regenerate the models with Blender. The builder checks `BLENDER`, the local portable Blender path at `C:\Tools\blender-4.5.0-windows-x64\blender.exe`, and then `blender` on `PATH`.

`island.glb` records the Python sources and layout it was built from. The tests fail when a source or the layout no longer matches. Rebuild with Blender using `PLAY_ASSETS_BLENDER=1 npm run play:assets` and commit the rebuilt `island.glb` with the sources.

The page loads three model files: `sabre-turbo.glb` for the car, `runtime-props.glb` for the FCC/S-block building, and `island.glb` for the ground, roads, lamps, the built stops and the scenery.
