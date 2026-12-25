"""Build and render Lumina's golden gemstone in Blender (background mode).

Usage:
  blender -b --factory-startup --python make_gemstone.py -- still <out.png>
  blender -b --factory-startup --python make_gemstone.py -- spin <frames_dir> <count> <w> <h> <samples>

The gem is an original 8-fold brilliant cut built from rings (table, star,
girdle, pavilion, culet), flat-shaded, warm gold glass, Cycles CPU with a
transparent film so the frames composite straight into the reel canvas.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['still', '/tmp/gem-test.png']
MODE = argv[0]
OUT = argv[1] if len(argv) > 1 else '/tmp/gem-test.png'
if MODE == 'still':
    RW = int(argv[2]) if len(argv) > 2 else 480
    RH = int(argv[3]) if len(argv) > 3 else 560
    SAMPLES = int(argv[4]) if len(argv) > 4 else 48
    COUNT = 1
else:
    COUNT = int(argv[2]) if len(argv) > 2 else 30
    RW = int(argv[3]) if len(argv) > 3 else 480
    RH = int(argv[4]) if len(argv) > 4 else 560
    SAMPLES = int(argv[5]) if len(argv) > 5 else 48

TAU = math.tau

# ----------------------------------------------------------------------------
# Scene reset
# ----------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 10
scene.cycles.transmission_bounces = 8
scene.cycles.glossy_bounces = 6
scene.cycles.transparent_max_bounces = 8
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.render.film_transparent = True
scene.render.resolution_x = RW
scene.render.resolution_y = RH
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.compression = 35
scene.view_settings.view_transform = 'AgX'
try:
    scene.view_settings.look = 'AgX - Punchy'
except Exception:
    pass
scene.view_settings.exposure = 0.12

# ----------------------------------------------------------------------------
# Gem geometry — 8-fold brilliant cut, rings along +Z (table up)
# ----------------------------------------------------------------------------
def ring(n, radius, z, offset=0.0, sx=1.0, sy=1.0):
    return [(math.cos(offset + i * TAU / n) * radius * sx,
             math.sin(offset + i * TAU / n) * radius * sy, z) for i in range(n)]

N = 8
SX, SY = 0.92, 1.0
T = ring(N, 0.55, 0.48, 0.0, SX, SY)                 # table edge
S = ring(N, 0.82, 0.27, TAU / (N * 2), SX, SY)       # star mid ring
G = ring(N, 1.00, 0.055, 0.0, SX, SY)                # girdle top
GB = ring(N, 1.00, -0.055, 0.0, SX, SY)              # girdle bottom
P = ring(N, 0.60, -0.56, TAU / (N * 2), SX, SY)      # pavilion mid ring
CULET = (0.0, 0.0, -1.18)

verts = []
faces = []
def add_ring(r):
    base = len(verts)
    verts.extend(r)
    return base

iT = add_ring(T); iS = add_ring(S); iG = add_ring(G); iGB = add_ring(GB); iPC = add_ring(P)
iC = len(verts); verts.append(CULET)

# table (normal up)
faces.append(tuple(iT + i for i in range(N)))
for i in range(N):
    j = (i + 1) % N
    # star facet (table edge + star point)
    faces.append((iT + i, iT + j, iS + i))
    # bezel kite halves
    faces.append((iT + j, iS + i, iG + j))
    faces.append((iT + j, iG + j, iS + j))
    # girdle band
    faces.append((iG + i, iG + j, iGB + j, iGB + i))
    # pavilion upper + lower halves
    faces.append((iGB + i, iGB + j, iPC + i))
    faces.append((iGB + j, iC, iPC + i))
    faces.append((iGB + j, iPC + j, iC))

mesh = bpy.data.meshes.new('GemstoneMesh')
mesh.from_pydata(verts, [], faces)
mesh.update()
bm = bmesh.new(); bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(mesh); bm.free()
for poly in mesh.polygons:
    poly.use_smooth = False

gem = bpy.data.objects.new('Gemstone', mesh)
gem_col = bpy.data.collections.new('Gemstone')
scene.collection.children.link(gem_col)
gem_col.objects.link(gem)

# Tiny bevel catches the key light on every facet edge.
bev = gem.modifiers.new('EdgeGlint', 'BEVEL')
bev.width = 0.007
bev.segments = 1
bev.limit_method = 'ANGLE'
bev.angle_limit = math.radians(18)
bpy.context.view_layer.objects.active = gem
gem.select_set(True)
bpy.ops.object.modifier_apply(modifier=bev.name)

# ----------------------------------------------------------------------------
# Material — warm golden crystal: transmission + metallic gold + clear coat
# ----------------------------------------------------------------------------
mat = bpy.data.materials.new('GemGold')
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes.get('Principled BSDF')
bsdf.inputs['Base Color'].default_value = (1.0, 0.52, 0.055, 1.0)
bsdf.inputs['Metallic'].default_value = 0.58
bsdf.inputs['Roughness'].default_value = 0.035
bsdf.inputs['IOR'].default_value = 1.72
bsdf.inputs['Transmission Weight'].default_value = 0.44
bsdf.inputs['Coat Weight'].default_value = 0.45
bsdf.inputs['Coat Roughness'].default_value = 0.025
bsdf.inputs['Emission Color'].default_value = (1.0, 0.46, 0.04, 1.0)
bsdf.inputs['Emission Strength'].default_value = 0.16
# Slight amber tint through the volume so thick areas glow deeper.
gem.data.materials.append(mat)

# ----------------------------------------------------------------------------
# Lights — warm key, amber rim, cool-gold kicker, top strip
# ----------------------------------------------------------------------------
def area(name, loc, target, energy, color, size, shape='DISK'):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = energy
    data.color = color
    data.shape = shape
    data.size = size
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return ob

area('KeyWarm', (-3.6, -4.4, 4.4), (0, 0, 0.1), 720, (1.0, 0.84, 0.58), 4.2)
area('RimAmber', (4.2, -1.6, 2.4), (0, 0, 0.1), 560, (1.0, 0.46, 0.12), 3.2)
area('KickerCool', (-4.4, 0.8, 1.6), (0, 0, 0.0), 260, (1.0, 0.74, 0.42), 2.4)
area('TopStrip', (0.4, 0.6, 5.2), (0, 0, 0.2), 420, (1.0, 0.92, 0.76), 3.0, 'RECTANGLE')
area('BackRim', (0.8, 4.4, 2.2), (0, 0, 0.1), 640, (1.0, 0.60, 0.22), 3.4)
# Small crisp glints
for i, (x, y, z, e) in enumerate([(-2.2, -3.2, 2.6, 55), (2.6, -2.8, 1.4, 45), (-0.4, -3.6, -1.6, 35), (1.8, -3.0, 3.0, 40)]):
    area('Glint%d' % i, (x, y, z), (0, 0, 0.05), e, (1.0, 0.90, 0.68), 0.32)

# World — dark warm ambient; film is transparent so this only lights/refracts.
world = bpy.data.worlds.new('GemWorld')
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.045, 0.032, 0.018, 1.0)
bg.inputs['Strength'].default_value = 0.6
scene.world = world

# ----------------------------------------------------------------------------
# Camera — slightly above the table, portrait framing with transparent margin
# ----------------------------------------------------------------------------
cam_data = bpy.data.cameras.new('GemCam')
cam_data.lens = 95
cam_data.sensor_width = 36
cam_data.clip_start = 0.1
cam_data.clip_end = 100
cam = bpy.data.objects.new('GemCam', cam_data)
scene.collection.objects.link(cam)
cam.location = (0.0, -7.2, 1.22)
target = Vector((0.0, 0.0, 0.0))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam

# Save the editable Blender source when requested (keeps the .blend in assets/gem).
if os.environ.get('GEM_BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['GEM_BLEND'])

# ----------------------------------------------------------------------------
# Render
# ----------------------------------------------------------------------------
def pose(angle, wobble=1.0):
    gem.rotation_euler = (0.10 * math.sin(angle) * wobble,
                          0.08 * math.cos(angle * 0.8 + 0.4) * wobble,
                          angle)

if MODE == 'still':
    pose(float(argv[5]) if len(argv) > 5 else 0.42)
    scene.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
    # Keep the editable source next to the project assets when a still is rendered.
    blend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    # (the caller saves the .blend explicitly; this script stays render-only)
elif MODE == 'spin':
    os.makedirs(OUT, exist_ok=True)
    for f in range(COUNT):
        a = TAU * f / COUNT
        pose(a)
        scene.render.filepath = os.path.join(OUT, 'gem_%03d.png' % f)
        bpy.ops.render.render(write_still=True)
else:
    raise SystemExit('unknown mode ' + MODE)
