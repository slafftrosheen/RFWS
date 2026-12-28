"""Convert the packed LumiSign Control Blender scene to independently movable web assemblies."""
import argparse
import io
import json
from pathlib import Path
import struct
import subprocess
import tempfile
import bpy
from mathutils import Matrix
from PIL import Image

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('blend', type=Path)
parser.add_argument('--only', choices=['RevE', 'R10', 'M1B', 'R2'])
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
        if not node.get('name', '').startswith(('Layer-', 'Control-')):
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


def mini(name):
    # Both Mini scenes have their base parts directly under the main pivot.
    body, middle, top = (('R2 body', 'R2 electronics', 'R2 fascia') if name == 'R2' else
                         ('Lower housing', 'Logic & power', 'Marked lid'))
    assembly = bpy.data.objects[body]
    base = bpy.data.objects.new('Lower shell', None)
    scene.collection.objects.link(base)
    for obj in list(assembly.children):
        if obj.name not in (middle, top):
            obj.parent = base
    base.parent = assembly
    if name == 'R2':
        # Reuse the printed keypad texture, lifting just the two membrane keys.
        art = bpy.data.objects['R2-print']
        for i, x in enumerate((-21, 21)):
            cap = art.copy()
            cap.data = art.data.copy()
            cap.name = 'Membrane-' + str(i)
            scene.collection.objects.link(cap)
            cap.location.z += .45
            for loop in cap.data.loops:
                v = cap.data.vertices[loop.vertex_index]
                v.co.x = x + (6.8 if v.co.x > 0 else -6.8)
                v.co.y = -15 + (6.8 if v.co.y > 0 else -6.8)
                cap.data.uv_layers.active.data[loop.index].uv = (.5+v.co.x/63.4, .5+v.co.y/93.4)
    for i, obj in enumerate([base, bpy.data.objects[middle], bpy.data.objects[top]], 1):
        obj.name = 'Mini ' + str(i)
    bpy.context.view_layer.update()
    return assembly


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
    for name in ([args.only] if args.only else ['RevE', 'R10']):
        if args.only and args.only != name:
            continue
        assembly = mini(name) if name in ('R2', 'M1B') else bpy.data.objects[name + ' | move assembly']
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
            batches = {}
            for obj in parts:
                control = None
                if name == 'R10':
                    x, y, _ = obj.matrix_world.translation
                    if layer.name.endswith('-6') and obj.name.startswith((
                            'Skirt', 'Straight knurl', 'Diamond cut lip', 'Dial crown', 'Thumb disc', 'Position')):
                        control = ('Left', -23, -2.5) if x < 0 else ('Right', 23, -2.5)
                    elif layer.name.endswith('-5') and obj.name.startswith(('Emboss', 'key')):
                        control = (str(round(x / 15) + 2 + (5 if y < -23.5 else 0)), round(x), round(y, 1))
                if name == 'R2' and layer.name.endswith('-3'):
                    if obj.name.startswith(('Skirt', 'Straight knurl', 'Diamond cut lip', 'Dial crown', 'Thumb disc', 'Position')):
                        control = ('Left', 0, -15)
                    elif obj.name.startswith('Membrane-'):
                        number = obj.name[-1]
                        control = (number, 21 if number == '1' else -21, -15)
                batches.setdefault(control, []).append(obj)
            for control, group in batches.items():
                bpy.ops.object.select_all(action='DESELECT')
                for obj in group:
                    obj.select_set(True)
                bpy.context.view_layer.objects.active = group[0]
                bpy.ops.object.convert(target='MESH')
                if len(group) > 1:
                    bpy.ops.object.join()
                current = bpy.context.view_layer.objects.active
                matrix = current.matrix_world.copy()
                current.parent = layer
                if control:
                    key, cx, cy = control
                    print('Control', key, cx, cy, len(group))
                    current.name = 'Control-' + key
                    pivot = Matrix.Translation((cx, cy, 0))
                    current.data.transform(pivot.inverted() @ matrix)
                    matrix = pivot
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
        pack(intermediate, root / 'site/assets/lumisign-control' / (name + '.glb'))
