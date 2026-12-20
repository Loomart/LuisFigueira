# Croupier: personaje «Suit» del Ultimate Modular Characters Pack de Quaternius (CC0).
import bpy, sys
src, out = sys.argv[1], sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for name in ('Pistol', 'Icosphere'):
    o = bpy.data.objects.get(name)
    if o: bpy.data.objects.remove(o, do_unlink=True)
def color(mat, rgb, rough=None, metal=None):
    n = bpy.data.materials[mat].node_tree.nodes['Principled BSDF']
    n.inputs['Base Color'].default_value = (*rgb, 1)
    if rough is not None: n.inputs['Roughness'].default_value = rough
    if metal is not None: n.inputs['Metallic'].default_value = metal
# Uniforme de croupier: chaleco y pantalón negros, camisa blanca, corbata granate.
color('Suit', (0.014, 0.014, 0.018), 0.78)
color('White', (0.85, 0.85, 0.83), 0.7)
color('Tie', (0.32, 0.015, 0.02), 0.4)
color('Skin', (0.62, 0.40, 0.27), 0.6)
color('Hair', (0.03, 0.018, 0.01), 0.7)
# Boca: un arco de sonrisa pegado a la cara (el modelo original no tiene), pesado al hueso de la cabeza.
import bmesh
from mathutils import Vector
head = bpy.data.objects['Suit_Head']
lips = bpy.data.materials.new('Lips')
lips.use_nodes = True
lips.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.035, 0.03, 1)
lips.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.5
import math
bm = bmesh.new()
CZ, R, r = 1.636, 0.021, 0.0045  # centro del arco (altura), radio de la sonrisa y grosor del labio
rings = []
for i in range(13):
    t = math.radians(-50 + i * (100 / 12))
    cx, cz = math.sin(t) * R, CZ - math.cos(t) * R
    ring = []
    for j in range(8):
        a = j * math.tau / 8
        ring.append(bm.verts.new((cx + math.sin(t) * math.cos(a) * r, math.sin(a) * r, cz - math.cos(t) * math.cos(a) * r)))
    rings.append(ring)
for k in range(len(rings) - 1):
    for j in range(8):
        bm.faces.new((rings[k][j], rings[k][(j + 1) % 8], rings[k + 1][(j + 1) % 8], rings[k + 1][j]))
for ring in (rings[0], rings[-1]):
    bm.faces.new(ring)
mouth_me = bpy.data.meshes.new('Mouth')
bm.to_mesh(mouth_me)
bm.free()
mouth = bpy.data.objects.new('Mouth', mouth_me)
bpy.context.scene.collection.objects.link(mouth)
# Cada vértice se pega a la superficie de la cara (rayo desde delante).
deps = bpy.context.evaluated_depsgraph_get()
heval = head.evaluated_get(deps)
inv = head.matrix_world.inverted()
for v in mouth_me.vertices:
    origin = Vector((v.co.x, -0.4, v.co.z))
    ok, loc, n, idx = heval.ray_cast(inv @ origin, Vector((0, 1, 0)))
    y = (head.matrix_world @ loc).y if ok else -0.152
    v.co.y = y - 0.0015 + v.co.y
mouth_me.materials.append(lips)
vg = mouth.vertex_groups.new(name='Head')
vg.add(range(len(mouth_me.vertices)), 1.0, 'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
mouth.select_set(True)
head.select_set(True)
bpy.context.view_layer.objects.active = head
bpy.ops.object.join()

# Suave: subdivisión de un nivel en cabeza y cuerpo (antes del esqueleto) y sombreado suave.
for name in ('Suit_Head', 'Suit_Body', 'Suit_Legs', 'Suit_Feet'):
    o = bpy.data.objects[name]
    bpy.context.view_layer.objects.active = o
    # El modelo trae cada cara suelta (sombreado plano): primero se sueldan los vértices repetidos.
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bm.to_mesh(o.data)
    bm.free()
    if name in ('Suit_Head', 'Suit_Body'):
        sub = o.modifiers.new('Sub', 'SUBSURF')
        sub.levels = 1
        sub.render_levels = 1
        sub.quality = 1
        bpy.ops.object.modifier_move_to_index(modifier='Sub', index=0)
        bpy.ops.object.modifier_apply(modifier='Sub')
    for p in o.data.polygons:
        p.use_smooth = True
    print('POLYS', name, len(o.data.polygons))

for m in bpy.data.materials:
    if m.users == 0: bpy.data.materials.remove(m)
keep = {'Idle', 'Idle_Neutral', 'Interact', 'Wave'}
for a in list(bpy.data.actions):
    if a.name not in keep:
        bpy.data.actions.remove(a)
print('ACTIONS', [a.name for a in bpy.data.actions])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True,
    export_animation_mode='ACTIONS', export_yup=True, export_apply=False,
    export_texcoords=False, export_vertex_color='NONE')
