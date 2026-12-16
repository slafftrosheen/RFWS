"""Convert the packed LumiGrid Blender scene to independently movable web assemblies."""
import argparse
import io
import json
from pathlib import Path
import struct
import subprocess
import tempfile
import bpy
from PIL import Image

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('blend', type=Path)
parser.add_argument('--gltfpack', type=Path, default=Path(__file__).parent / 'node_modules/gltfpack/cli.js')
args = parser.parse_args()
bpy.ops.wm.open_mainfile(filepath=str(args.blend.resolve()))
scene = bpy.context.scene
scene.frame_set(1)


def pack(gltf, out):
    # Keep only mechanical groups named so gltfpack can batch the individual components.
    raw = gltf.read_bytes()
    size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+size])
    for node in doc['nodes']:
        if not node.get('name', '').startswith('Layer-'):
            node.pop('name', None)
    for material in doc['materials']:
        material.pop('doubleSided', None)
        if 'baseColorTexture' in material['pbrMetallicRoughness'] and material['name'] != 'studio':
            material.update(alphaMode='MASK', alphaCutoff=.34)
    new = json.dumps(doc, separators=(',', ':')).encode()
    new += b' ' * (-len(new) % 4)
    data = new + raw[20+size:]
    gltf.write_bytes(struct.pack('<4sIII4s', b'glTF', 2, 20+len(data), len(new), b'JSON') + data)
    subprocess.run(['node', str(args.gltfpack), '-i', str(gltf), '-o', str(out), '-cc', '-kn',
                    '-km', '-vp', '16', '-vn', '10', '-vt', '14', '-si', '0.23', '-se', '0.0013', '-v'], check=True)


with tempfile.TemporaryDirectory() as tmp:
    temp = Path(tmp)
    for image in list(bpy.data.images):
        if not image.packed_file:
            continue
        im = Image.open(io.BytesIO(image.packed_file.data)).convert('RGBA')
        limit = 192 if image.name.startswith('key') else (1536 if image.name in ('panel.png', 'legend.png') else 1024)
        im.thumbnail((limit, limit), Image.Resampling.LANCZOS)
        p = temp / image.name
        im.save(p, optimize=True)
        replacement = bpy.data.images.load(str(p))
        image.user_remap(replacement)
    for name in ['RevE', 'R10']:
        assembly = bpy.data.objects[name + ' | move assembly']
        assembly.animation_data_clear()
        assembly.location = (0, 0, 0)
        assembly.rotation_euler = (0, 0, 0)
        for layer in assembly.children:
            number = int(layer.name.split()[1])
            layer.animation_data_clear()
            layer.location = (0, 0, 0)
            layer.name = 'Layer-' + name + '-' + str(number)
        bpy.ops.object.select_all(action='DESELECT')
        for obj in [assembly, *assembly.children_recursive]:
            if obj.hide_render:
                continue
            obj.hide_set(False)
            for mod in obj.modifiers:
                if mod.type == 'BEVEL':
                    mod.segments = 2 if max(obj.dimensions) > 8 else 1
            if obj.type == 'CURVE':
                obj.data.bevel_resolution = 1
                obj.data.resolution_u = 8
            obj.select_set(True)
        bpy.context.view_layer.update()
        # Batch by moving layer before compression. Bake the evaluated CAD,
        # boolean apertures and cable paths while the assembly is still closed.
        for layer in assembly.children:
            bpy.ops.object.select_all(action='DESELECT')
            parts = [o for o in layer.children_recursive if o.type in ('MESH','CURVE') and not o.hide_render]
            for obj in parts:
                obj.select_set(True)
            bpy.context.view_layer.objects.active = parts[0]
            bpy.ops.object.convert(target='MESH')
            bpy.ops.object.join()
            current = bpy.context.view_layer.objects.active
            matrix = current.matrix_world.copy()
            current.parent = layer
            current.matrix_world = matrix
        bpy.ops.object.select_all(action='DESELECT')
        for obj in [assembly, *assembly.children_recursive]:
            if not obj.hide_render:
                obj.select_set(True)
        bpy.context.view_layer.update()
        intermediate = temp / (name + '.glb')
        bpy.ops.export_scene.gltf(filepath=str(intermediate), export_format='GLB', use_selection=True,
                                  export_apply=True, export_animations=False, export_yup=False,
                                  export_materials='EXPORT', export_cameras=False, export_lights=False)
        pack(intermediate, root / 'site/assets/lumigrid' / (name + '.glb'))
