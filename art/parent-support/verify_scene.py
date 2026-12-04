"""Reopen verification, independent of the builder and web packaging."""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene;out=Path(bpy.data.filepath).parent
assert (s.frame_start,s.frame_end,s.render.fps)==(1,288,24)
assert (s.render.resolution_x,s.render.resolution_y)==(1280,720)
assert not [i for i in bpy.data.images if i.source=='FILE' and not i.packed_file]
states={}
for f in (1,84,150,164,210,288):
    s.frame_set(f);bpy.context.view_layer.update()
    hand=bpy.data.objects['Parent / palm R'].matrix_world.translation
    phone=bpy.data.objects['Parent / portrait phone']
    tap=phone.matrix_world@Vector((.09,-.028,0))
    states[f]={'right_palm':list(hand),'phone_tap_distance':round((hand-tap).length,4),'approval_scale':bpy.data.objects['Summary / approved state'].scale.x,'summary_scale':bpy.data.objects['Shared summary / animated card'].scale.x}
assert states[164]['phone_tap_distance']<.035,states[164]
assert states[210]['approval_scale']>.99
root=out.parents[1];site=root/'website' if (root/'website').is_dir() else root
movie=site/'assets/animations/parent-support/parent-support.mp4'
clip=bpy.data.movieclips.load(str(movie))
assert tuple(clip.size)==(1280,720),clip.size
assert clip.frame_duration==288,clip.frame_duration
report={'saved_blend_reopened':True,'movie_decoded_by_blender':True,'movie_frame_count':clip.frame_duration,'movie_size':list(clip.size),'objects':len(s.objects),'animated_objects':len([o for o in s.objects if o.animation_data]),'sample_states':states,'all_assertions_passed':True}
(out/'scene-verification.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
