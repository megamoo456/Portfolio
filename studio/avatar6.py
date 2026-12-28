"""Build Amin's weighted Kélibia mascot. Run from repo root with Blender -b -P studio/avatar6.py."""
import bpy as b
import math, os, subprocess
from mathutils import Vector

b.ops.wm.read_factory_settings(use_empty=True)
os.makedirs('.local', exist_ok=True)

# Positions below use the game coordinate system (up Y, forward Z).
def xyz(x, y, z):
    return (x, -z, y)

arm = b.data.armatures.new('Skeleton')
rig = b.data.objects.new('Amin', arm)
b.context.collection.objects.link(rig)
b.context.view_layer.objects.active = rig
b.ops.object.mode_set(mode='EDIT')

# Aligned, unconnected local axes allow the animation mixer to layer poses.
def bone(name, parent, x, y, z=0):
    joint = arm.edit_bones.new(name)
    joint.head = xyz(x, y, z)
    joint.tail = xyz(x, y + .16, z)
    if parent:
        joint.parent = arm.edit_bones[parent]

bone('Hips', None, 0, .68)
bone('Spine', 'Hips', 0, .78)
bone('Head', 'Spine', 0, 1.25)
for side, s in [('L', 1), ('R', -1)]:
    bone('Arm'+side, 'Spine', s*.337, 1.117)
    bone('Fore'+side, 'Arm'+side, s*.337, .83)
    bone('Thigh'+side, 'Hips', s*.153, .68)
    bone('Shin'+side, 'Thigh'+side, s*.153, .395)
    bone('Foot'+side, 'Shin'+side, s*.153, .12)
b.ops.object.mode_set(mode='OBJECT')

objects = []
# A single color attribute for the entire skin, including the changeable coral cloth.
coral, cream, yellow = 'ff5729', 'fff4db', 'ffbe39'
skin, hair, ink = 'cc784c', '2c2431', '11273e'
teal, blue, cocoa = '149b9e', '22435e', '793e2e'

def part(color, owner):
    obj = b.context.object
    mesh = obj.data
    for uv in list(mesh.uv_layers):
        mesh.uv_layers.remove(uv)
    layer = mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='POINT')
    rgb = [int(color[i:i+2], 16)/255 for i in (0,2,4)]
    for point in layer.data:
        point.color_srgb = (*rgb, 1)
    group = obj.vertex_groups.new(name=owner)
    group.add(list(range(len(mesh.vertices))), 1., 'REPLACE')
    objects.append(obj)
    return obj

def oval(owner, color, x,y,z,w,h,d, n=10):
    b.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=max(4,n//2),
                                      location=xyz(x,y,z))
    obj = part(color, owner)
    obj.scale = (w,d,h)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj

def block(owner, color, x,y,z,w,h,d,r=.015):
    b.ops.mesh.primitive_cube_add(size=1, location=xyz(x,y,z))
    obj = part(color, owner)
    for v in obj.data.vertices:
        v.co.x *= w
        v.co.y *= d
        v.co.z *= h
    if r:
        bevel = obj.modifiers.new('Soft corners','BEVEL')
        bevel.width = min(r, .48*min(w,h,d))
        bevel.segments = 2 if r > .04 else 1
        bevel.harden_normals = True
    return obj

# Polo, indigo day pack, embroidered white wave and brass zipper.
block('Hips', ink, 0,.686,0,.577,.204,.357,.095)
block('Spine', coral,0,.951,0,.607,.584,.418,.155)
oval('Spine', skin,0,1.239,0,.16,.14,.164)
oval('Spine', cream,0,1.216,0,.197,.058,.184)
block('Spine', ink,0,.977,-.233,.479,.542,.252,.116)
block('Spine', teal,0,.911,-.336,.367,.239,.113,.052)
block('Spine', yellow,.09,1.058,-.361,.043,.069,.029)
for s in (-1,1):
    block('Spine', cream,.05*s,.91,-.399,.122,.04,.019,.008).rotation_euler.y=s*.36
    block('Spine', ink,.205*s,1.061,.164,.067,.345,.057).rotation_euler.y=-s*.09
    block('Spine', yellow,.205*s,.967,.197,.071,.052,.021)
for s in (-1, 1):
    block('Spine', cream,.045*s,.966,.211,.04,.191,.026).rotation_euler.y=-.38*s
block('Spine', cream,0,.949,.213,.12,.033,.026)

# Face and cap. The candy-striped brim stays readable from the overhead camera.
oval('Head', skin,0,1.501,.016,.343,.326,.319,16)
oval('Head', hair,0,1.594,-.054,.352,.291,.324,14)
oval('Head', skin,0,1.466,.324,.056,.049,.048)
oval('Head', hair,0,1.327,.257,.129,.042,.052,10)
block('Head', cocoa,0,1.392,.316,.11,.026,.026)
block('Head', ink,0,1.542,.311,.156,.034,.028)
for s in (-1,1):
    oval('Head', skin,s*.326,1.485,0,.067,.086,.071)
    oval('Head', hair,s*.298,1.567,.093,.047,.087,.075)
    oval('Head', ink,s*.145,1.528,.285,.136,.101,.067,12)
    oval('Head', blue,s*.145,1.536,.307,.11,.078,.055)
    block('Head', cream,s*.145-.021,1.564,.362,.061,.019,.013,.005).rotation_euler.y=-.49
    block('Head', ink,s*.277,1.542,.174,.035,.044,.234).rotation_euler.z=s*.35
    block('Head', cocoa,s*.064,1.401,.313,.039,.02,.026).rotation_euler.y=s*.43
oval('Head', coral,0,1.754,-.023,.386,.221,.388,16)
oval('Head', coral,0,1.718,.286,.352,.046,.277,14)
oval('Head', cream,0,1.70,.316,.32,.025,.254,12)
oval('Head', yellow,0,1.97,-.023,.051,.029,.051)
block('Head', ink,0,1.728,-.402,.19,.051,.023)
block('Head', yellow,.06,1.728,-.418,.043,.055,.024)
oval('Head', cream,0,1.811,.353,.075,.072,.021,10)
oval('Head', teal,0,1.814,.37,.047,.046,.016,8)

for side, s in [('L', 1), ('R', -1)]:
    a, f, leg, shin, foot = [name+side for name in ('Arm','Fore','Thigh','Shin','Foot')]
    ax = .337*s
    lx = .153*s
    oval(a,skin,ax,.942,0,.091,.177,.099)
    oval(a,coral,ax,1.054,0,.136,.178,.147)
    oval(a,cream,ax,.963,0,.121,.052,.132)
    oval(f,skin,ax,.716,0,.091,.187,.098)
    oval(f,skin,ax,.568,.014,.097,.111,.11)
    oval(f,skin,ax-s*.064,.603,.083,.045,.069,.053,8)
    if s==1:
        oval(f,ink,ax,.673,0,.105,.054,.114)
        block(f,teal,ax+.093,.673,0,.034,.091,.09)
    block(leg,ink,lx,.568,0,.28,.339,.349,.069)
    block(leg,blue,lx,.435,0,.278,.073,.342,.033)
    oval(shin,skin,lx,.329,0,.112,.169,.116)
    oval(shin,cream,lx,.185,0,.106,.12,.111)
    block(foot,cream,lx,.11,.044,.268,.193,.39,.074)
    block(foot,ink,lx,.038,.042,.268,.065,.389,.03)
    block(foot,coral,lx,.117,-.136,.178,.091,.042)
    for k in (0,1):
        block(foot,teal,lx,.199-.012*k,.082+.054*k,.129,.025,.023,.005)

b.ops.object.select_all(action='DESELECT')
for obj in objects:
    obj.select_set(True)
b.context.view_layer.objects.active = objects[0]
b.ops.object.convert(target='MESH')
b.ops.object.join()
obj = b.context.object
obj.name = 'Traveler'
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
obj.parent = rig
obj.modifiers.new('Rig','ARMATURE').object = rig
mat = b.data.materials.new('Painted canvas')
mat.use_nodes = True
tree = mat.node_tree
shader = tree.nodes.get('Principled BSDF')
attr = tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='Paint'
tree.links.new(attr.outputs['Color'], shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.83
obj.data.materials.append(mat)

print('Mesh vertices',len(obj.data.vertices),'bones',len(arm.bones))
b.ops.export_scene.gltf(filepath=os.path.abspath('.local/avatar6.glb'), export_format='GLB',
                        export_yup=True,export_animations=False)
exe = os.path.abspath('node_modules/.bin/gltfpack.cmd' if os.name=='nt' else 'node_modules/.bin/gltfpack')
subprocess.run([exe,'-i','.local/avatar6.glb','-o','public/avatar6.glb','-kn','-cc','-noq'], check=True)
