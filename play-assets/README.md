# Play Asset Pipeline

This folder contains source assets for the `/play` world.

- `source/blender/`: Blender Python generators for the car, protected landmarks, and supplemental world prop packs.
- `source/js/create-sabre-turbo.mjs`: a Node/Three.js car generator that the build does not call.
- Exported runtime assets are written into `play-src/assets/` and bundled by Vite into `play/`.

Run:

```powershell
npm run play:assets
```

By default, the asset builder reuses the committed GLB files so normal validation does not rewrite large binary assets. It stops with an error if any of them is missing, because only Blender can rebuild them: the protected car is the Blender export.

Set `PLAY_ASSETS_BLENDER=1` to regenerate all Blender-authored assets. The builder checks `BLENDER`, the local portable Blender path at `C:\Tools\blender-4.5.0-windows-x64\blender.exe`, and then `blender` on `PATH`.

Runtime loading uses `runtime-props.glb` for the protected FCC/S-block landmark plus small bench/crate/barrel props. The larger `medieval-props.glb` remains a full source export, while the polish prop pack stays separate so scenery can be iterated without regenerating the protected FCC/S-block landmark or the Sabre Turbo-style car.
