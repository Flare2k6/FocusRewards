"""Original FocusRewards editorial animation. Blender 5.3; no external assets.

Run: blender -b --python art/parent-support/build_parent_support.py
Then: blender -b art/parent-support/parent-support.blend --python art/parent-support/refine_hands.py
Then: blender -b art/parent-support/parent-support.blend --python art/parent-support/render_parent_support.py
All models, materials, text, lighting, animation and camera remain editable.
"""
import bpy, math, json
from pathlib import Path
from mathutils import Vector

OUT = Path(__file__).resolve().parent
TARGET = OUT / 'parent-support.blend'
if TARGET.exists():
    raise RuntimeError('Preserving the existing scene. Rename the output before rebuilding.')
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.frame_start, s.frame_end, s.render.fps = 1, 288, 24
s.render.engine = 'BLENDER_EEVEE'
s.eevee.taa_render_samples = 48
if hasattr(s.eevee, 'use_gtao'):s.eevee.use_gtao = True
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = 1280, 720, 100
s.view_settings.view_transform = 'AgX'

def material(name, hx, metal=0, rough=.48):
    c=[int(hx[i:i+2],16)/255 for i in (0,2,4)]
    c=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c]
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    return m

forest=material('Brand / deep forest','174B3F');mint=material('Brand / soft sage','B8D7B0')
cream=material('Warm porcelain','FFF4DD');white=material('Paper','FFFEF6')
gold=material('Reward / satin gold','FFD05F',.35,.28);coral=material('Warm coral knit','D98770')
skin=material('Parent / warm brown','AD7050');kid_skin=material('Child / warm brown','C78D64')
hair=material('Hair / espresso','332A28');dark=material('Eyes / ink','242D29')
denim=material('Trousers / slate teal','3E6464');wood=material('Oak','BD8C62')
sage=material('Couch / eucalyptus','83AF9A');pink=material('Cheeks','D38A78')
floor=material('Backdrop / pale mint','DDE9D6');blue=material('Book / blue','98C3D2')

def done(o,name,m,parent=None):
    o.name=name
    if m:o.data.materials.append(m)
    if o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    if parent:o.parent=parent
    return o

def empty(name,pos=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
    o.location=pos;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.16
    if parent:o.parent=parent
    return o

def sphere(name,pos,scale,m,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=pos)
    o=done(bpy.context.object,name,m,parent);o.scale=scale;return o

def box(name,pos,scale,m,bevel=.08,parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=done(bpy.context.object,name,m,parent);o.scale=scale
    bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Soft rounded corners','BEVEL');mod.width=bevel;mod.segments=5
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o

def tube(name,a,b,r,m,parent=None):
    a,b=Vector(a),Vector(b)
    o=sphere(name,(a+b)/2,(r,r,(b-a).length/2+r*.3),m,parent)
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o

def curve(name,points,r,m,parent=None):
    d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=4
    sp=d.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    for p,co in zip(sp.bezier_points,points):p.co=co;p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    if parent:o.parent=parent
    return o

def text(name,body,pos,size,m=forest,parent=None,center=False):
    d=bpy.data.curves.new(name,'FONT');d.body=body;d.size=size;d.extrude=.001;d.bevel_depth=.0004
    d.align_x='CENTER' if center else 'LEFT'
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=pos
    o.rotation_euler=(math.pi/2,0,0);o.data.materials.append(m)
    if parent:o.parent=parent
    return o

def star(name,pos,r=.25,parent=None):
    pts=[]
    for i in range(10):
        a=math.pi/2+i*math.pi/5;rr=r if i%2==0 else r*.48;pts.append((math.cos(a)*rr,math.sin(a)*rr))
    vs=[(x,y,z) for y in (-.055,.055) for x,z in pts]
    fs=[tuple(reversed(range(10))),tuple(range(10,20))]+[(i,(i+1)%10,(i+1)%10+10,i+10) for i in range(10)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location=pos
    done(o,name,gold,parent);mod=o.modifiers.new('Soft star rim','BEVEL');mod.width=.025;mod.segments=3
    o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o

def key(o,f,loc=None,rot=None,scale=None):
    if loc is not None:o.location=loc;o.keyframe_insert(data_path='location',frame=f)
    if rot is not None:o.rotation_euler=rot;o.keyframe_insert(data_path='rotation_euler',frame=f)
    if scale is not None:o.scale=scale;o.keyframe_insert(data_path='scale',frame=f)

def reveal(o,start,end):
    for f,k in [(1,.001),(start,.001),(end,1),(268,1),(288,.001)]:key(o,f,scale=(k,)*3)

def character(name,x,adult=False):
    root=empty(name+' / pose root',(x,0,0))
    sk=skin if adult else kid_skin;shirt=coral if adult else forest
    hipz=.95 if adult else .87;headz=2.08 if adult else 1.83
    torso=sphere(name+' / knit body',(0,0,hipz+.40),(.35,.24,.43),shirt,root)
    sphere(name+' / neckline',(0,-.04,hipz+.72),(.15,.14,.07),cream,root)
    sphere(name+' / hips',(0,.02,hipz),(.31,.22,.18),denim,root)
    for side,dx in [('L',-.18),('R',.18)]:
        tube(name+' / thigh '+side,(dx,0,hipz),(dx,-.43,.76),.14,denim,root)
        tube(name+' / calf '+side,(dx,-.43,.76),(dx,-.44,.26),.115,denim,root)
        sphere(name+' / sneaker '+side,(dx,-.54,.17),(.14,.24,.10),cream,root)
        box(name+' / sole '+side,(dx,-.55,.105),(.27,.39,.045),mint,.025,root)
    sphere(name+' / neck',(0,0,headz-.30),(.11,.11,.19),sk,root)
    head=empty(name+' / head pivot',(0,0,headz),root)
    sphere(name+' / face',(0,0,0),(.29,.255,.33),sk,head)
    sphere(name+' / hair cap',(0,.055,.15),(.303,.24,.25),hair,head)
    for i in range(7):
        a=i*math.pi/6
        sphere(name+' / curl '+str(i),(.24*math.cos(a),-.10,.22+.08*math.sin(a)),(.105,.12,.105),hair,head)
    if adult:
        sphere(name+' / hair bun',(.18,.17,.30),(.16,.15,.16),hair,head)
    for sign in (-1,1):
        sphere(name+' / ear '+str(sign),(.285*sign,0,-.025),(.07,.07,.09),sk,head)
        eye=sphere(name+' / eye '+str(sign),(.105*sign,-.234,.025),(.034,.024,.043),dark,head)
        sphere(name+' / eye catchlight '+str(sign),(.105*sign-.008,-.255,.038),(.009,.005,.010),white,head)
        sphere(name+' / cheek '+str(sign),(.18*sign,-.218,-.07),(.055,.015,.027),pink,head)
        curve(name+' / eyebrow '+str(sign),[(.105*sign-.045,-.239,.11),(.105*sign,-.253,.126),(.105*sign+.045,-.239,.11)],.012,hair,head)
    sphere(name+' / nose',(0,-.263,-.035),(.045,.041,.05),sk,head)
    smile=curve(name+' / smile',[(-.09,-.237,-.115),(0,-.267,-.15),(.09,-.237,-.115)],.014,dark,head)
    arms={}
    for side,dx in [('L',-.34),('R',.34)]:
        pivot=empty(name+' / shoulder '+side,(dx,0,hipz+.62),root)
        tube(name+' / sleeve '+side,(0,0,0),(0,0,-.32),.115,shirt,pivot)
        elbow=empty(name+' / elbow '+side,(0,0,-.32),pivot)
        tube(name+' / forearm '+side,(0,0,0),(0,0,-.31),.079,sk,elbow)
        hand=sphere(name+' / palm '+side,(0,0,-.34),(.09,.075,.11),sk,elbow)
        arms[side]=(pivot,elbow,hand)
    return root,head,arms,smile

# Two open, distinct rooms. The summary is an illustration, never a camera feed.
box('Infinite mint floor',(0,0,-.18),(200,200,.2),floor,0)
for x,label in [(-2.55,'PARENT / A MOMENT TO CHECK IN'),(2.55,'CHILD / ROOM TO FOCUS')]:
    box(label+' / room plinth',(x,.13,-.01),(3.7,2.85,.22),cream,.22)
    box(label+' / rear wall',(x,1.32,1.35),(3.7,.16,2.7),mint,.23)
    box(label+' / room trim',(x,1.20,.27),(3.35,.05,.05),white,.015)

# Parent's soft living room, tactile cushions, plant, side table and mug.
box('Sofa / seat',(-2.7,.18,.61),(1.64,.88,.30),sage,.17)
box('Sofa / back',(-2.7,.54,1.03),(1.64,.26,.96),sage,.17)
for x in (-3.5,-1.9):box('Sofa / arm',(x,.10,.83),(.23,.97,.64),sage,.11)
box('Sofa / cushion',(-3.22,.26,1.0),(.38,.22,.42),cream,.10).rotation_euler.y=-.14
for x in (-3.25,-2.15):
    for y in (-.12,.45):box('Sofa / oak foot',(x,y,.28),(.09,.09,.38),wood,.025)
box('Side table',(-3.95,-.23,.70),(.53,.64,.08),wood,.06)
tube('Side table / leg',(-3.95,-.23,.1),(-3.95,-.23,.68),.055,wood)
sphere('Coffee cup',(-3.94,-.23,.83),(.11,.11,.13),cream)
curve('Cup handle',[(-3.85,-.22,.88),(-3.75,-.22,.83),(-3.85,-.22,.78)],.025,cream)
parent,head,pa,smile=character('Parent',-2.7,True)
pa['L'][0].rotation_euler=(math.radians(-42),0,-.12)
pa['L'][1].rotation_euler=(math.radians(-75),0,.15)
pa['R'][0].rotation_euler=(math.radians(-40),0,.16)
pa['R'][1].rotation_euler=(math.radians(-83),0,-.25)
bpy.context.view_layer.update()
phone_root=empty('Parent / portrait phone',(-.32,-.60,1.60),parent)
phone_root.rotation_euler.x=-.12
phone=box('Parent / phone',(0,0,0),(.27,.045,.49),forest,.035,phone_root)
box('Phone / summary screen',(0,-.028,0),(.225,.008,.405),white,.02,phone_root)
for z in (.10,.02,-.08):box('Phone / progress line',(0,-.035,z),(.15,.005,.025),mint,.006,phone_root)

# Child has an open book and pencil, away from the parent's room.
child,ch,ca,cs=character('Child',2.65)
box('Child / chair seat',(2.65,.16,.56),(.68,.60,.14),blue,.08)
box('Child / chair back',(2.65,.44,.97),(.67,.12,.85),blue,.09)
for x in (2.39,2.91):
    for y in (-.04,.38):tube('Chair / leg',(x,y,.10),(x,y,.52),.035,wood)
box('Child / oak desk',(2.65,-.69,.98),(1.66,.67,.12),wood,.08)
for x in (1.97,3.33):
    for y in (-.88,-.47):tube('Desk / leg',(x,y,.08),(x,y,.92),.045,wood)
book=box('Open book / cover',(2.65,-.71,1.07),(.68,.43,.045),blue,.025)
for sign in (-1,1):
    p=box('Open book / page',(2.65+sign*.16,-.71,1.10),(.30,.39,.022),cream,.01)
    p.rotation_euler.y=sign*.06
    for i in range(4):box('Book / written lines',(2.65+sign*.16,-.75+i*.07,1.12),(.21,.008,.008),mint,.002)
tube('Pencil',(3.10,-.8,1.10),(3.25,-.53,1.10),.018,gold)
for side in ca:
    ca[side][0].rotation_euler=(math.radians(-44),0,(-.2 if side=='L' else .2))
    ca[side][1].rotation_euler=(math.radians(-68),0,0)

def plant(x,y):
    box('Plant / ceramic pot',(x,y,.33),(.38,.38,.48),coral,.13)
    for i in range(7):
        a=i*2.4;t=Vector((x+math.cos(a)*.25,y+math.sin(a)*.19,.85+(i%3)*.18))
        tube('Plant / stem',(x,y,.54),t,.016,forest)
        leaf=sphere('Plant / leaf',t,(.13,.045,.23),forest)
        leaf.rotation_euler=(.30*math.cos(a),.6*math.sin(a),a)
plant(-1.3,.65);plant(4.0,.65)
box('Child / wall shelf',(3.4,1.10,2.01),(1.10,.35,.08),wood,.035)
for i,m in enumerate((gold,blue,coral,cream)):
    box('Shelf / book '+str(i),(3.08+i*.16,1.05,2.24),(.11,.17,.39-i*.02),m,.02)
box('Parent / wall print',(-3.75,1.19,1.91),(.66,.04,.87),wood,.04)
box('Parent / print paper',(-3.75,1.16,1.91),(.57,.015,.78),cream,.015)
sphere('Print / sun',(-3.76,1.14,2.10),(.15,.014,.15),gold)

# Floating editorial card: shared summary, family-set limits, parent approval.
card=empty('Shared summary / animated card',(-.12,-1.22,1.81))
box('Summary / porcelain card',(0,0,0),(1.87,.13,2.32),white,.13,card)
text('Summary / overline','SHARED SUMMARY',(-.78,-.082,.94),.112,forest,card)
text('Summary / focus','20 min focused',(-.78,-.085,.61),.18,forest,card)
text('Summary / stars','40 stars earned',(-.78,-.085,.36),.14,forest,card)
box('Summary / progress track',(0,-.08,.18),(1.52,.018,.055),mint,.02,card)
bar=box('Summary / progress fill',(-.25,-.095,.18),(1.02,.018,.055),forest,.02,card)
text('Summary / limits','DAILY CAP   120 STARS',(-.78,-.085,-.04),.092,forest,card)
text('Summary / reward label','A REWARD TO SHARE',(-.78,-.085,-.30),.092,forest,card)
text('Summary / reward','Family movie night',(-.78,-.085,-.53),.127,forest,card)
pending=empty('Summary / request state',(0,0,0),card)
box('Summary / pending pill',(0,-.085,-.83),(1.53,.035,.32),cream,.07,pending)
text('Summary / pending text','Review together',(0,-.111,-.88),.125,forest,pending,True)
approved=empty('Summary / approved state',(0,-.02,-.83),card)
box('Summary / approved pill',(0,-.085,0),(1.53,.035,.32),forest,.07,approved)
text('Summary / approved text','Reward approved',(0,-.111,-.047),.125,white,approved,True)
reveal(approved,155,168)
for f,k in [(1,1),(154,1),(164,.001),(268,.001),(288,1)]:key(pending,f,scale=(k,)*3)
for f,k in [(1,.001),(52,.001),(75,1),(264,1),(288,.001)]:key(card,f,scale=(k,)*3)

# A small screen-free reward star belongs to the child, no visual tracking beam.
earned=star('Child / earned star',(2.65,-.3,2.60),.29)
reveal(earned,28,45)
for f,z in [(1,2.5),(45,2.6),(90,2.67),(135,2.6),(180,2.67),(225,2.6),(288,2.5)]:
    key(earned,f,loc=(2.65,-.3,z),rot=(0,0,.08*math.sin(f*.03)))
for i in range(7):
    a=i*math.tau/7
    sp=star('Reward / celebratory glint '+str(i),(2.65,-.35,2.65),.055)
    for f,k in [(1,.001),(181,.001),(197,1),(226,.001),(288,.001)]:key(sp,f,scale=(k,)*3)
    key(sp,181,loc=(2.65,-.35,2.65))
    key(sp,219,loc=(2.65+math.cos(a)*.68,-.35,2.65+math.sin(a)*.55))

# Authored facial and arm performance: reading, tap, approving, relieved nod and stretch.
for f,rx,rz in [(1,.10,-.05),(42,.10,-.05),(80,.19,-.10),(125,.17,-.10),(158,.19,-.08),(178,.03,0),(190,.15,.04),(207,.01,.04),(232,.07,.02),(265,.07,.02),(288,.10,-.05)]:
    key(head,f,rot=(rx,0,rz))
for f,rx in [(1,-83),(112,-83),(145,-96),(154,-87),(163,-96),(176,-78),(220,-78),(264,-78),(288,-83)]:
    key(pa['R'][1],f,rot=(math.radians(rx),0,-.25))
for f,rz in [(1,0),(176,0),(205,-.025),(248,-.025),(288,0)]:
    key(parent,f,rot=(0,rz,0))
for f,sy in [(1,.72),(155,.72),(193,1.18),(258,1.18),(288,.72)]:key(smile,f,scale=(1,1,sy))
for f,rx in [(1,.18),(36,.18),(65,.10),(172,.10),(200,-.08),(242,-.06),(265,.03),(288,.18)]:key(ch,f,rot=(rx,0,0))
for side,sign in [('L',1),('R',-1)]:
    for f,rx,rz in [(1,-44,-sign*.2),(167,-44,-sign*.2),(194,-10,sign*1.85),(216,-5,sign*2.1),(239,-10,sign*1.9),(258,-44,-sign*.2),(288,-44,-sign*.2)]:
        key(ca[side][0],f,rot=(math.radians(rx),rz,0))
    for f,rx in [(1,-68),(167,-68),(197,-18),(239,-18),(264,-68),(288,-68)]:key(ca[side][1],f,rot=(math.radians(rx),0,0))

# Quiet title lockup and floor labels. Camera is deliberately steady for easy viewing.
text('Title','Room to focus. Reasons to smile.',(0,.2,3.80),.34,forest,center=True)
text('Subtitle','A LITTLE TRUST. A SHARED GOAL. A MOMENT TOGETHER.',(0,.2,3.49),.098,forest,center=True)
text('Parent / floor label','YOUR CHECK-IN',(-2.65,-1.23,.17),.14,forest,center=True)
text('Child / floor label','THEIR PROGRESS',(2.65,-1.23,.17),.14,forest,center=True)

bpy.ops.object.camera_add(location=(.45,-14.5,7.2));cam=bpy.context.object;cam.name='Editorial / hero camera'
cam.rotation_euler=(Vector((0,0,1.8))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=10.4;s.camera=cam
for name,pos,power,size,col in [('Key / warm softbox',(-4,-6,8),1400,5,(1,.88,.75)),('Fill / mint',(4,-3,6),1000,5,(.84,1,.91)),('Rim / cream',(0,4,7),1500,4,(1,.94,.82))]:
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('Studio / ambient');w.use_nodes=True
w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.55,1)
w.node_tree.nodes['Background'].inputs[1].default_value=.38;s.world=w

for label,f in [('CHILD FINISHES A FOCUS SESSION',1),('SHARED SUMMARY',64),('PARENT REVIEWS FAMILY LIMITS',100),('APPROVE A SHARED REWARD',155),('REASSURANCE AND CELEBRATION',193),('EASE BACK TO START',265)]:s.timeline_markers.new(label,frame=f)
s['purpose']='Concept illustration of supportive family oversight, not live tracking or a camera feed.'
s['license']='Original procedural models and animation created for FocusRewards; no third-party media.'
s['story']='Child finishes; parent reads a shared summary and family-set cap, taps approval, nods and relaxes; child celebrates a family movie night reward.'
s.frame_set(210)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=str(TARGET))
report={'blender':bpy.app.version_string,'frames':288,'fps':24,'duration_seconds':12,'resolution':[1280,720],'objects':len(s.objects),'animated_objects':len([o for o in s.objects if o.animation_data]),'external_images':[i.filepath for i in bpy.data.images if i.source=='FILE'],'markers':{m.name:m.frame for m in s.timeline_markers},'source':str(TARGET)}
(OUT/'scene-report.json').write_text(json.dumps(report,indent=2))
print('PARENT_SCENE_READY',json.dumps(report),flush=True)
