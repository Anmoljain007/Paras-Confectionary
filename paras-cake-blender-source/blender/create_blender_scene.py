"""Create an editable Paras Confectionary Blender scene from the supplied GLB.

Run from Blender's command line:
  blender --background --python create_blender_scene.py -- \
    --glb ../paras-signature-chocolate-cake.glb \
    --output ../paras-signature-chocolate-cake.blend

Or open this script in Blender's Text Editor and Run Script after adjusting
GLB_PATH and OUTPUT_PATH below.
"""
import bpy
import math
import argparse
import sys
from mathutils import Vector
from pathlib import Path


def source_root():
    script_file = globals().get("__file__")
    if not script_file:
        # When run from Blender's Text Editor, the external text block keeps its filepath.
        script_file = next((text.filepath for text in bpy.data.texts if text.filepath), None)
    if script_file:
        return Path(script_file).resolve().parents[1]
    return Path(bpy.path.abspath("//")).resolve()


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    base = source_root()
    parser = argparse.ArgumentParser()
    parser.add_argument("--glb", default=str(base / "paras-signature-chocolate-cake.glb"))
    parser.add_argument("--output", default=str(base / "paras-signature-chocolate-cake.blend"))
    return parser.parse_args(argv)


def aim_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def make_area_light(collection, name, location, target, power, color, size, shape='DISK'):
    data = bpy.data.lights.new(name=name, type='AREA')
    data.energy = power
    data.color = color
    data.shape = shape
    data.size = size
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.location = location
    aim_at(obj, target)
    return obj


def main():
    args = parse_args()
    glb_path = Path(args.glb).expanduser().resolve()
    output_path = Path(args.output).expanduser().resolve()
    if not glb_path.exists():
        raise FileNotFoundError(f"GLB model not found: {glb_path}")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for block in bpy.data.collections:
        if block.name != bpy.context.scene.collection.name:
            try:
                bpy.data.collections.remove(block)
            except Exception:
                pass

    scene = bpy.context.scene
    model_collection = bpy.data.collections.new("PARAS | Signature Chocolate Cake")
    scene.collection.children.link(model_collection)
    studio_collection = bpy.data.collections.new("STUDIO | Camera, Lights & Backdrop")
    scene.collection.children.link(studio_collection)

    # Import glTF. Blender converts the glTF Y-up coordinate system into Blender Z-up.
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    imported = [obj for obj in scene.objects if obj.type == 'MESH']
    if not imported:
        raise RuntimeError("The GLB imported without any mesh objects.")

    root = bpy.data.objects.new("Paras Signature Cake | Root", None)
    model_collection.objects.link(root)
    root.empty_display_type = 'CIRCLE'
    root.empty_display_size = 0.35
    for obj in imported:
        # Move mesh parts into the model collection and parent while preserving transforms.
        for collection in list(obj.users_collection):
            collection.objects.unlink(obj)
        model_collection.objects.link(obj)
        world = obj.matrix_world.copy()
        obj.parent = root
        obj.matrix_world = world
        if obj.data and hasattr(obj.data, 'polygons'):
            for poly in obj.data.polygons:
                poly.use_smooth = True

    # Dark cocoa studio floor. This is kept outside the website GLB export selection.
    floor_mat = bpy.data.materials.new("Studio cocoa | matte")
    floor_mat.diffuse_color = (0.055, 0.022, 0.016, 1)
    floor_mat.use_nodes = True
    bsdf = floor_mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (0.055, 0.022, 0.016, 1)
        bsdf.inputs['Roughness'].default_value = 0.42
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.015))
    floor = bpy.context.object
    floor.name = "Studio Floor | not part of product model"
    floor.data.materials.append(floor_mat)
    for collection in list(floor.users_collection):
        collection.objects.unlink(floor)
    studio_collection.objects.link(floor)

    # Camera and layered softboxes.
    camera_data = bpy.data.cameras.new("Paras Cake | Product Camera")
    camera = bpy.data.objects.new("Paras Cake | Product Camera", camera_data)
    studio_collection.objects.link(camera)
    camera.location = (4.2, -6.8, 3.55)
    aim_at(camera, (0, 0, 1.18))
    camera_data.lens = 56
    scene.camera = camera

    make_area_light(studio_collection, "Key | warm softbox", (3.8, -4.2, 5.4), (0, 0, 1.0), 1050, (1.0, 0.78, 0.55), 4.2)
    make_area_light(studio_collection, "Fill | cream bounce", (-4.0, -2.8, 2.8), (0, 0, 1.1), 720, (1.0, 0.88, 0.72), 3.6)
    make_area_light(studio_collection, "Rim | amber edge", (0.8, 3.2, 4.8), (0, 0, 1.1), 1450, (1.0, 0.58, 0.28), 2.6)
    make_area_light(studio_collection, "Top | ganache gloss", (-1.8, 0.2, 6.0), (0, 0, 1.0), 520, (1.0, 0.9, 0.76), 2.3)

    # World and render settings for a product-shot preview.
    world = bpy.data.worlds.new("Paras | Dark Cocoa Studio") if not scene.world else scene.world
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.035, 0.014, 0.01, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.28

    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 1400
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = str(output_path.with_suffix('.preview.png'))
    scene.view_settings.view_transform = 'AgX'
    scene.render.film_transparent = False

    # Select only cake model meshes for easy editing and isolated GLB export.
    bpy.ops.object.select_all(action='DESELECT')
    for obj in model_collection.objects:
        if obj.type == 'MESH':
            obj.select_set(True)
    bpy.context.view_layer.objects.active = root

    # Helpful custom properties for subsequent animation / art direction.
    root["asset"] = "Paras Signature Chocolate Truffle Cake"
    root["notes"] = "Editable cake parts grouped under this root. Studio objects are in a separate collection."
    scene.render.filepath = str(output_path.with_suffix('.preview.png'))
    bpy.ops.wm.save_as_mainfile(filepath=str(output_path))
    print(f"Saved editable Blender scene: {output_path}")
    print("Tip: use the PARAS collection to edit the cake; STUDIO contains camera, lights and floor.")


if __name__ == '__main__':
    main()
