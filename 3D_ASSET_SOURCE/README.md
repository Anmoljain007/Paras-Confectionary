# Paras Signature Chocolate Truffle Cake — 3D asset handoff

## Included

- `paras-signature-chocolate-cake.glb` — website-ready textured model (glTF 2.0, Y-up).
- `public/models/paras-signature-chocolate-cake.glb` — same asset in the React app's public folder.
- `blender/create_blender_scene.py` — imports the model into Blender, creates editable model and studio collections, adds a camera and product lights, and saves a native `.blend` scene.
- `generate_cake.py` and `textures/` — reproducible source for the geometry and texture maps.

## Create the native Blender project

Blender is not bundled with this package. Install Blender on your computer, then open a terminal in this `blender` folder and run:

```bash
blender --background --python create_blender_scene.py -- --glb ../paras-signature-chocolate-cake.glb --output ../paras-signature-chocolate-cake.blend
```

This saves `paras-signature-chocolate-cake.blend` next to the GLB and creates a render preview path in the scene settings. Open the `.blend` in Blender to edit individual material groups, strawberries, decorations, camera and lighting.

Alternatively, open `create_blender_scene.py` in Blender's Scripting workspace and click **Run Script**. It detects the script folder and uses the bundled GLB by default.

## Website integration

The React app loads the model from:

`/models/paras-signature-chocolate-cake.glb`

The model uses 10 material-batched meshes (rather than hundreds of separate WebGL draw calls), embedded PBR base-colour textures, and a centered product composition.

## Notes

- The GLB is a detailed stylized-realistic product model, not a scanned photogrammetry asset.
- The included Blender script creates the editable Blender scene on a machine with Blender installed. This environment did not have Blender installed, so a native `.blend` binary could not be rendered or saved here.
- The model is intentionally focused on chocolate sponge, vanilla cream, dark ganache drips, strawberries, piped cream, chocolate shards, curls and a porcelain/gold stand.
