"""Run Blender in background from the repository root with --python studio/office.py."""
import bpy as b, math as m, random, os
from mathutils import Vector
from math import pi, sin, cos
b.ops.wm.read_factory_settings(use_empty=True)
os.makedirs('.local', exist_ok=True)
random.seed(17)
scene=b.context.scene
mats={}
parts={}
group='shell'
white='fff1cd'; dark='222738'; wood='b76438'; honey='ee9b51'; coral='fa5427'; teal='18716e'; gold='ffc232'
def material(c):
    if c not in mats:
        mat=b.data.materials.new(c)
        mat.use_nodes=True
        rgb=[((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=(*rgb,1)
        shader.inputs['Roughness'].default_value=.76
        if c in ['fff998','70f9ed','ffffec']:
            shader.inputs['Emission Color'].default_value=(*rgb,1)
            shader.inputs['Emission Strength'].default_value=.65
        mats[c]=mat
    return mats[c]
def finish(c):
    o=b.context.object
    o.data.materials.append(material(c))
    parts.setdefault(group,[]).append(o)
    return o
def box(x,y,z,w,d,h,c,r=.025,a=0):
    b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=finish(c)
    for v in o.data.vertices:
        v.co.x*=w; v.co.y*=d; v.co.z*=h
    if r:
        mod=o.modifiers.new('Soft edge','BEVEL')
        mod.width=min(r,min(w,d,h)*.45); mod.segments=3; mod.harden_normals=True
    o.rotation_euler.z=a
    return o
def ball(x,y,z,w,d,h,c):
    b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=(x,y,z))
    o=finish(c); o.scale=(w,d,h)
    for p in o.data.polygons: p.use_smooth=True
    return o
def rod(p,q,r,c,r2=None,n=20):
    v=Vector(q)-Vector(p)
    b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2==None else r2,depth=v.length,location=Vector(p)+v/2)
    o=finish(c); o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o
def cyl(x,y,z,r,h,c,r2=None):
    return rod((x,y,z-h/2),(x,y,z+h/2),r,c,r2)
def plant(x,y,z,s,c):
    cyl(x,y,z+.19*s,.19*s,.38*s,c,.25*s)
    cyl(x,y,z+.37*s,.266*s,.065*s,c)
    cyl(x,y,z+.405*s,.223*s,.012*s,'513129')
    for i in range(11):
        a=i*2.4; l=s*random.uniform(.48,1.06); t=.28+i*.097
        v=Vector((sin(t)*cos(a),sin(t)*sin(a),cos(t)))*l
        p=Vector((x,y,z+.39*s))
        rod(p,p+v*.7,.016*s,'285941')
        leaf=ball(*(p+v*.76),.119*s,.055*s,.39*l,['176c48','429545','80b73d','286742'][i%4])
        leaf.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def books(x,y,z,num,side=False):
    for i in range(num):
        h=random.uniform(.3,.55); c=[coral,white,teal,gold,'335984','eb754b'][i%6]
        for dz,hh,cc in [(0,h,c),(h*.27,.023,white),(-h*.32,.014,white)]:
            box(x,y,z+h/2+dz,.29 if side else .107,.107 if side else .29,hh,cc,.006)
        if side: y+=.114
        else: x+=.114

box(0,0,-.22,6.4,5.6,.4,'975033',.105)
box(0,0,-.055,6.42,5.62,.16,'e99353',.05)
for j in range(14):
    start=-3.18
    for end in [-1.98+(j%3)*.7,1.18+(j%3)*.65,3.18]:
        box((start+end)/2,-2.6+j*.4,.03,end-start-.009,.393,.08,random.choice(['f2af68','eba260','e89b57','f2b36f']),.009)
        start=end
box(0,2.7,2.01,6.4,.2,4.12,'287879')
box(-3.1,0,2.01,.2,5.6,4.12,'f8b872')
box(0,2.7,4.08,6.42,.23,.1,'155459')
box(-3.1,0,4.08,.24,5.64,.1,'ffcf8e')
box(-2.98,0,.18,.11,5.34,.2,wood)
box(0,2.56,.18,6.15,.11,.2,wood)
group='window'
box(-2.95,.09,2.43,.1,2.65,2.37,wood)
box(-2.88,.09,2.43,.06,2.48,2.19,'70d7ed')
box(-2.84,.09,1.706,.026,2.47,.71,'209bb4')
rod((-2.836,.6,2.83),(-2.81,.6,2.83),.305,'fff998',n=40)
for y,z in [(-.58,2.79),(.86,3.25),(.17,2.28)]:
    for i in range(3): ball(-2.807,y+.12*i,z,.022,.15,.066+.055*(i%2),'ffffec')
for i in range(12): box(-2.795,random.uniform(-.97,1.1),random.uniform(1.46,2),.02,.185,.02,'70f9ed')
for y in [-1.15,.09,1.33]: box(-2.77,y,2.43,.14,.088,2.3,white)
for z in [1.31,2.99,3.55]: box(-2.77,.09,z,.14,2.57,.087,white)
box(-2.78,.09,1.27,.49,2.84,.12,white)
plant(-2.65,-.84,1.34,.45,coral)
group='library'
box(-2.48,-.14,.565,.91,3.03,.97,wood,.04)
for z in [.41,.83]:
    box(-2.013,-.14,z,.055,2.89,.377,'613931')
    for y in [-1.05,-.34,.37,1.08]: box(-1.968,y,z,.09,.07,.4,honey)
box(-2.46,-.14,1.07,1.02,3.16,.12,honey)
books(-1.967,-.95,.23,4,True)
books(-1.967,-.21,.65,5,True)
for y,z in [(-.693,.836),(.73,.413),(-.34+.36,.408)]:
    box(-1.94,y,z,.17,.59,.324,'e8c790')
    box(-1.84,y,z+.035,.03,.17,.05,dark)
plant(-2.36,-1.29,1.14,.72,teal)
group='radio'
box(-2.29,.69,1.368,.43,.81,.475,coral,.079)
for y in [.49,.88]:
    rod((-2.08,y,1.37),(-2.044,y,1.37),.152,white)
    rod((-2.04,y,1.37),(-2.02,y,1.37),.119,dark)
rod((-2.35,.83,1.54),(-2.36,1.09,2.02),.015,dark)
group='rug'
for z,w,d,c in [(.09,3.76,2.65,'d24220'),(.106,3.6,2.49,'ffbe6b'),(.122,3.48,2.37,coral)]:
    box(.38,-.709,z,w,d,.032,c,.013)
for i in range(13):
    for j in [-1,1]: box(.38+(i-6)*.24,-.71+j*1.025,.144,.084,.084,.014,'ffbd72',.004,pi/4)
group='desk'
for x in [-1.52,1.65]:
    for y in [1.18,2.21]: box(x,y,.694,.127,.13,1.24,dark)
    box(x,1.68,.16,.15,1.23,.116,dark)
box(.05,1.69,1.306,3.89,1.55,.172,wood,.045)
box(.05,1.69,1.388,3.93,1.57,.108,honey,.035)
box(.02,1.424,1.45,1.98,.833,.029,'24434c')
group='work'
box(-.18,2,1.49,.76,.47,.075,dark)
box(-.18,2.09,1.747,.141,.13,.567,dark)
box(-.18,2,2.206,2.06,.157,1.105,'161c27',.061)
box(-.18,1.913,2.206,1.94,.025,.965,'203155')
for i in range(3): ball(-1+i*.078,1.89,2.6,.021,.009,.021,[coral,gold,'70f9ed'][i])
for i in range(10):
    x=-1.011+(i%4)*.061
    for j in range(random.randint(2,5)):
        w=random.uniform(.081,.289)
        box(x+w/2,1.891,2.49-i*.074,w,.01,.026,['70f9ed','e784fc','ff9d5e','abd3ff'][(i+j)%4],.003)
        x+=w+.052
box(1.26,1.833,1.5,.85,.69,.069,'677384')
box(1.26,2.15,1.837,.891,.069,.693,dark)
box(1.26,2.11,1.837,.821,.02,.608,'7955cd')
for i in range(3): box(1.26,2.088,1.85-i*.077,.47-i*.093,.01,.03,white)
group='keyboard'
box(-.19,1.326,1.496,1.084,.383,.066,dark)
for i in range(12):
    for j in range(4): box(-.672+i*.087,1.204+j*.084,1.542,.078,.074,.048,white if i else coral,.012)
ball(.63,1.33,1.516,.091,.14,.075,white)
group='contact'
box(1.468,1.207,1.481,.266,.464,.054,dark,.02,-.16)
box(1.468,1.207,1.513,.226,.412,.018,'70f9ed',.008,-.16)
group='lamp'
cyl(-1.53,1.74,1.494,.204,.1,gold)
rod((-1.53,1.74,1.53),(-1.798,1.74,2.064),.036,dark)
rod((-1.798,1.74,2.064),(-1.468,1.74,2.459),.039,dark)
rod((-1.468,1.74,2.459),(-1.323,1.74,2.18),.097,gold,.245)
ball(-1.32,1.74,2.173,.164,.164,.093,'fff998')
group='chair'
cyl(.02,.084,.557,.113,.71,dark)
for i in range(5):
    a=2*pi*i/5
    q=(.02+.568*cos(a),.084+.568*sin(a),.281)
    rod((.02,.084,.382),q,.05,dark)
    ball(*q,.09,.09,.119,dark)
box(.02,.084,.9,1.037,.96,.218,'bb381b',.094)
box(.02,.084,.999,1.046,.938,.194,'ff782e',.095)
box(.02,-.394,1.469,1.064,.243,1.151,coral,.115).rotation_euler.x=.12
box(.02,-.558,1.868,.69,.097,.178,'ff923e',.044)
for x in [-.485,.525]:
    box(x,.072,1.167,.064,.096,.42,dark)
    box(x,.072,1.36,.141,.568,.099,'293341',.044)
group='about'
box(1.98,2.533,2.858,1.294,.092,1.746,wood)
box(1.98,2.478,2.858,1.18,.04,1.633,white)
box(1.98,2.442,2.89,.98,.042,1.311,'ffad54')
rod((2.121,2.409,3.177),(2.121,2.39,3.177),.228,'ffffec',n=40)
for i in range(4):
    box(1.98,2.391-i*.019,2.664-i*.103,.98,.021,.23,['ed562b','af3935','206172','15394c'][i],.003).rotation_euler.y=(-1)**i*.14
group='shelf'
box(-.596,2.341,3.12,3.014,.54,.116,honey)
books(-1.809,2.32,3.18,7)
plant(.526,2.323,3.18,.639,'ee6947')
box(-.372,2.335,3.461,.668,.143,.597,wood)
box(-.372,2.25,3.461,.564,.043,.506,'ffdc92')
for i in range(3):
    box(-.372+(i-1)*.117,2.216,3.46,.066,.033,.155+(i%2)*.139,coral,.009,-.12).rotation_euler.y=.34
group='palm'
plant(2.48,1.54,.078,1.64,'f1dfbb')
group='cactus'
plant(-2.354,-2.205,.078,1.08,'eb5b36')
group='ball'
ball(2.178,-1.43,.452,.379,.379,.379,'ff8b16')
for i in range(3):
    b.ops.mesh.primitive_torus_add(major_radius=.378,minor_radius=.012,major_segments=36,minor_segments=6,location=(2.178,-1.43,.452),rotation=[(.28,.4,.1),(1.8,.1,.2),(.1,1.94,.5)][i])
    finish('562c24')

group='mug'
cyl(-1.284,1.197,1.576,.117,.255,white,.14)
cyl(-1.284,1.197,1.707,.117,.009,'543425')
cyl(-1.284,1.197,1.548,.129,.048,teal)
b.ops.mesh.primitive_torus_add(major_radius=.072,minor_radius=.021,major_segments=20,minor_segments=8,location=(-1.146,1.197,1.586),rotation=(pi/2,0,0))
finish(white)
group='clock'
rod((-3,-2.105,2.927),(-2.86,-2.105,2.927),.464,'184955',n=44)
rod((-2.86,-2.105,2.927),(-2.84,-2.105,2.927),.407,white,n=44)
for i in range(12):
    a=i*pi/6
    ball(-2.815,-2.105+.344*cos(a),2.927+.344*sin(a),.015,.023,.023,dark)
for y,z in [(-1.938,3.117),(-2.357,3.071)]:
    rod((-2.8,-2.105,2.927),(-2.8,y,z),.022,dark)
ball(-2.78,-2.105,2.927,.038,.051,.051,coral)
group='lights'
for i in range(18):
    def cord(j): return (-2.688,-2.731+j*.287,3.985-.251*sin(pi*j/18))
    rod(cord(i),cord(i+1),.012,dark)
    if i%2:
        x,y,z=cord(i)
        cyl(x,y,z-.046,.034,.1,wood)
        ball(x,y,z-.132,.068,.068,.073,'fff998')
group='board'
ball(-2.542,2.149,1.498,.136,.395,1.456,white).rotation_euler.x=-.115
for i in range(3):
    box(-2.42,2.17,1.69+i*.135,.039,.71,.122,[coral,gold,teal][i],.012).rotation_euler.x=.24
box(-2.4,2.22,2.333,.022,.044,.709,teal,.01).rotation_euler.x=-.115
group='notebooks'
for i in range(3):
    a=.15*(-1)**i
    box(-2.32,-.37,1.177+i*.102,.55,.648,.091,[teal,coral,gold][i],.017,a)
    box(-2.308,-.366,1.177+i*.102,.554,.617,.056,white,.009,a)
rod((-2.37,-.63,1.461),(-2.274,-.128,1.461),.023,dark)
for i,c in enumerate([teal,gold,coral]):
    group='cube'+str(i)
    x=-1.49+i*.362
    box(x,-2.309,.247,.35,.35,.35,c,.047)
    for j in range(i+1):
        ball(x+(j-i*.5)*.083,-2.481,.247,.032,.014,.032,white)
group='talent'
box(.273,1.899,2.237,.527,.022,.568,'194b5f')
for i in [-1,1]:
    box(.273+i*.218,1.882,2.237,.014,.01,.479,white)
    box(.273,1.882,2.237+i*.235,.447,.01,.015,white)
box(.273,1.88,2.237,.124,.019,.338,'70f9ed')
box(.273,1.88,2.383,.319,.019,.084,'70f9ed')
# Apply bevels and batch each interactive prop into a named mesh.
for name,objects in parts.items():
    b.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    b.context.view_layer.objects.active=objects[0]
    b.ops.object.convert(target='MESH')
    if len(objects)>1: b.ops.object.join()
    o=b.context.object; o.name=name
    b.ops.object.transform_apply(location=False,rotation=True,scale=True)
    b.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS')
b.ops.export_scene.gltf(filepath=os.path.abspath('.local/office.glb'),export_format='GLB',export_yup=True)
def point(o,target=(0,0,1.65)):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(8,-11,9.6))
scene.camera=b.context.object; point(scene.camera)
scene.camera.data.type='ORTHO'; scene.camera.data.ortho_scale=9.56
for pos,power,size,color in [((3,-4,9),1100,5,(1,.85,.68)),((-2,-3,6),460,4,(1,.84,.65)),((5,2,6),460,4,(.67,.84,1))]:
    b.ops.object.light_add(type='AREA',location=pos)
    l=b.context.object; point(l); l.data.energy=power; l.data.shape='DISK'; l.data.size=size; l.data.color=color
scene.world=b.data.worlds.new('Sky'); scene.world.color=(.42,.46,.58)
scene.render.engine='CYCLES'; scene.cycles.samples=6
scene.render.film_transparent=True
scene.render.resolution_x=1200; scene.render.resolution_y=1080; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=87
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=os.path.abspath('public/office.webp')
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('.local/Studio.blend'))
b.ops.render.render(write_still=True)
