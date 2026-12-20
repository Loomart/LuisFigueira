# Croupier del blackjack 3D: personaje «Suit» del Ultimate Modular Characters Pack de Quaternius
# (CC0, dominio público; licencia en src/games/casino/croupier3d/croupier-LICENSE.txt).
# Lo viste de croupier, quita la pistola y las animaciones que no se usan y exporta un GLB.
#
#   pip install bpy                          # Blender como módulo de Python (Python 3.13)
#   python scripts/croupier/build.py Suit.gltf /tmp/croupier.glb
#   npx @gltf-transform/cli optimize /tmp/croupier.glb src/games/casino/croupier3d/croupier.glb \
#       --compress meshopt --texture-compress false --simplify false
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
color('Suit', (0.012, 0.012, 0.016), 0.45)
color('White', (0.85, 0.85, 0.83), 0.7)
color('Tie', (0.32, 0.015, 0.02), 0.4)
color('Skin', (0.62, 0.40, 0.27), 0.6)
color('Hair', (0.03, 0.018, 0.01), 0.7)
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
