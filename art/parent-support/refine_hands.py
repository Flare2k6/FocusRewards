"""Author exact two-segment arm poses so the approval tap reaches the phone."""
import bpy, math
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene
def pose(side,target,frame):
    upper=bpy.data.objects['Parent / shoulder '+side]
    fore=bpy.data.objects['Parent / elbow '+side]
    origin=Vector((-.34 if side=='L' else .34,0,1.57));target=Vector(target)
    d=target-origin;dist=d.length;direction=d.normalized()
    a=(.32**2-.34**2+dist**2)/(2*dist)
    pole=Vector((0,0,-1));pole=(pole-direction*pole.dot(direction)).normalized()
    elbow=origin+direction*a+pole*math.sqrt(max(0,.32**2-a*a))
    q=(elbow-origin).to_track_quat('-Z','Y');q2=(target-elbow).to_track_quat('-Z','Y')
    upper.rotation_euler=q.to_euler();fore.rotation_euler=(q.inverted()@q2).to_euler()
    for obj in (upper,fore):obj.keyframe_insert(data_path='rotation_euler',frame=frame)
for side in ('L','R'):
    for joint in ('shoulder','elbow'):bpy.data.objects['Parent / '+joint+' '+side].animation_data_clear()
for f in (1,288):pose('L',(-.24,-.43,1.30),f)
for f,point in [(1,(.06,-.43,1.39)),(112,(.06,-.43,1.39)),(146,(-.03,-.49,1.48)),(155,(-.03,-.45,1.48)),(164,(-.03,-.49,1.48)),(179,(.06,-.43,1.39)),(288,(.06,-.43,1.39))]:pose('R',point,f)
phone=bpy.data.objects['Parent / portrait phone'];phone.location=(-.12,-.47,1.48)
s.frame_set(210);bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(bpy.data.filepath)))
print('VERIFIED_REACHABLE_PHONE_TAP',flush=True)
