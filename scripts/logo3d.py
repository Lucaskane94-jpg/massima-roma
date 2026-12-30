"""Il logo di Parquet Capitale: un solido che di fronte e' una P e di lato una C.

E' l'intersezione di due estrusioni: la P (grafite) lungo z e la C (legno chiaro, a listelli di parquet) lungo x.
Uso, fuori dal sito:  pip install bpy pillow numpy ; python scripts/logo3d.py CARTELLA [lato] [campioni] [fotogrammi]
Scrive CARTELLA/f00.png ... f24.png, fondo trasparente: 0 = P, 12 = tre quarti, 24 = C.
"""
import bpy, math, sys
from mathutils import Vector

FUORI, LATO, CAMP = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 440, int(sys.argv[3]) if len(sys.argv) > 3 else 96
QUALI = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(25)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def arco(cx, cy, r, a0, a1, n=40, e=2.0):
    """Arco di superellisse: e=2 cerchio, piu' grande = piu' quadrato."""
    p = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a)
        p.append((cx + r[0] * math.copysign(abs(c) ** (2 / e), c), cy + r[1] * math.copysign(abs(s) ** (2 / e), s)))
    return p

def ang(x, y, r, a0):
    """Angolo arrotondato di raggio r: x, y sono lo spigolo, a0 la direzione di partenza."""
    sx, sy = [(1, 1), (-1, 1), (-1, -1), (1, -1)][a0 // 90]
    return arco(x - sx * r, y - sy * r, (r, r), a0, a0 + 90, 28, 2.25)

# coordinate: larghezza -.46...46, altezza -.5...5
P = [(-.45, -.502), (-.15, -.502), (-.15, -.1)] + ang(.45, -.1, .27, 270) + ang(.45, .502, .27, 0) + [(-.45, .502)]
FORO = [(.17, .295), (.17, .085), (-.15, .095), (-.15, .295)]
FORO = ang(.18, .295, .07, 0)[::-1] + ang(.18, .095, .07, 270)[::-1] + [(-.15, .095), (-.15, .295)]
A = .115  # meta' dell'apertura della C
C = [(.46, A)] + ang(.46, .5, .2, 0) + ang(-.46, .5, .3, 90) + ang(-.46, -.5, .3, 180) + ang(.46, -.5, .2, 270) + [(.46, -A), (.19, -A)]
C += ang(.19, -.235, .05, 270)[::-1] + ang(-.17, -.235, .12, 180)[::-1] + ang(-.17, .235, .12, 90)[::-1] + ang(.19, .235, .05, 0)[::-1] + [(.19, A)]

def solido(nome, contorni, prof, mat):
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = prof
    for q in contorni:
        s = c.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
        for i, (x, y) in enumerate(q): s.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new(nome, c); sc.collection.objects.link(o)
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); o = bpy.data.objects.new(nome, m); sc.collection.objects.link(o)
    import bmesh; b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); b.free()
    m.materials.clear(); m.materials.append(mat); return o

def base(nome, colore, ruvido, vernice):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree.nodes['Principled BSDF']
    n.inputs['Base Color'].default_value = (*colore, 1); n.inputs['Roughness'].default_value = ruvido
    n.inputs['Coat Weight'].default_value = vernice; n.inputs['Coat Roughness'].default_value = .06
    bv = m.node_tree.nodes.new('ShaderNodeBevel'); bv.samples = 8; bv.inputs['Radius'].default_value = .014
    m.node_tree.links.new(bv.outputs[0], n.inputs['Normal']); m.node_tree.links.new(bv.outputs[0], n.inputs['Coat Normal']); return m, n

lin = lambda h: tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4))
grafite, _ = base('grafite', lin('37383e'), .36, .55)
legno, n = base('legno', lin('e3bd88'), .38, .6)
# listelli: file orizzontali sfalsate, ogni pezzo con un tono suo e una fuga sottile
t = legno.node_tree; tc = t.nodes.new('ShaderNodeTexCoord'); sep = t.nodes.new('ShaderNodeSeparateXYZ'); com = t.nodes.new('ShaderNodeCombineXYZ'); br = t.nodes.new('ShaderNodeTexBrick')
t.links.new(tc.outputs['Object'], sep.inputs[0]); som = t.nodes.new('ShaderNodeMath'); som.operation = 'ADD'
t.links.new(sep.outputs['X'], som.inputs[0]); t.links.new(sep.outputs['Y'], som.inputs[1]); t.links.new(som.outputs[0], com.inputs['X']); t.links.new(sep.outputs['Z'], com.inputs['Y']); t.links.new(com.outputs[0], br.inputs['Vector'])
br.inputs['Color1'].default_value = (*lin('ecc997'), 1); br.inputs['Color2'].default_value = (*lin('d5a970'), 1); br.inputs['Mortar'].default_value = (*lin('9c7448'), 1)
br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .0035; br.inputs['Brick Width'].default_value = .74; br.inputs['Row Height'].default_value = .1; br.offset = .5
t.links.new(br.outputs['Color'], n.inputs['Base Color'])

# il tetto e' di acero chiaro: tre direzioni, tre colori
acero, na = base('acero', lin('f3e6cf'), .3, .7)
# mondo Blender: x destra, y profondita', z alto. La P guarda verso -y, la C verso +x.
p = solido('P', [P, FORO], .60, grafite); c = solido('C', [C], .60, legno)
p.rotation_euler = (math.pi / 2, 0, 0)
# (a, b) della C: a = destra per chi guarda da +x, cioe' +y del mondo; il dorso della C e' sul fronte della P
c.rotation_euler = (math.pi / 2, 0, math.pi / 2)
bpy.context.view_layer.update()
for o in (p, c): o.data.transform(o.matrix_world); o.matrix_world.identity()
# le pareti della P si vedono di lato (legno), quelle della C di fronte (grafite)
p.data.materials[0], c.data.materials[0] = legno, grafite
for o in (p, c):
    for f in o.data.polygons: f.use_smooth = False
b = p.modifiers.new('b', 'BOOLEAN'); b.operation = 'INTERSECT'; b.solver = 'EXACT'; b.object = c; b.material_mode = 'TRANSFER'
g = bpy.data.meshes.new_from_object(p.evaluated_get(bpy.context.evaluated_depsgraph_get()))
logo = bpy.data.objects.new('logo', g); sc.collection.objects.link(logo)
for o in (p, c): bpy.data.objects.remove(o)
g.materials.append(acero)
for f in g.polygons:
    f.use_smooth = True
    if f.normal.z > .995: f.material_index = len(g.materials) - 1
g.set_sharp_from_angle(angle=math.radians(24))

perno = bpy.data.objects.new('perno', None); sc.collection.objects.link(perno)
cam = bpy.data.cameras.new('cam'); cam.lens = 190; cam.sensor_width = 36; oc = bpy.data.objects.new('cam', cam); sc.collection.objects.link(oc); sc.camera = oc

def luce(nome, pos, lato, forza, colore=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = forza; l.size = lato; l.color = colore; l.shape = 'RECTANGLE'; l.size_y = lato * .6
    o = bpy.data.objects.new(nome, l); sc.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector((0, 0, 0)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.parent = perno; return o
# le luci girano con la camera: ogni vista e' illuminata bene
luce('chiave', (-1.7, -2.6, 2.6), 1.5, 95, (1, .98, .95)); luce('taglio', (2.8, -.8, 1.4), 1.0, 55, (1, .96, .9)); luce('riemp', (-.6, -3.0, -1.9), 2.2, 30, (.92, .95, 1)); luce('alto', (0, .4, 3), 1.6, 45)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.9, .9, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3

sc.render.engine = 'CYCLES'; sc.cycles.samples = CAMP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = LATO; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
for k in QUALI:
    q = k / 24; az = math.radians(-4 + 94 * q - 5 * math.sin(math.pi * q)); el = math.radians(4 + 14 * math.sin(math.pi * q)); r = 7.6
    # azimut 0 = davanti alla P (camera in -y), 90 = davanti alla C (camera in +x)
    oc.location = (r * math.cos(el) * math.sin(az), -r * math.cos(el) * math.cos(az), r * math.sin(el))
    oc.rotation_euler = (-oc.location).to_track_quat('-Z', 'Y').to_euler(); perno.rotation_euler = (0, 0, az)
    sc.render.filepath = f'{FUORI}/f{k:02d}.png'; bpy.ops.render.render(write_still=True)
