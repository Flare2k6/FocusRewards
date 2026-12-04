"""Render stills and a web-compatible H.264 movie from the saved editable scene."""
import bpy, json, time
from pathlib import Path
out=Path(bpy.data.filepath).parent;s=bpy.context.scene
t=time.monotonic()
s.render.image_settings.media_type='IMAGE'
s.render.image_settings.file_format='PNG'
for frame in (1,84,150,210):
    s.frame_set(frame);s.render.filepath=str(out/f'frame-{frame:03d}.png')
    bpy.ops.render.render(write_still=True)
    print('STILL_READY',frame,flush=True)
s.render.image_settings.media_type='VIDEO';s.render.image_settings.file_format='FFMPEG'
s.render.ffmpeg.format='MPEG4';s.render.ffmpeg.codec='H264'
s.render.ffmpeg.constant_rate_factor='HIGH';s.render.ffmpeg.ffmpeg_preset='GOOD'
s.render.filepath=str(out/'parent-support-render.mp4')
bpy.ops.render.render(animation=True)
(out/'render-report.json').write_text(json.dumps({'elapsed_seconds':round(time.monotonic()-t,2),'movie':str(out/'parent-support-render.mp4'),'stills':[1,84,150,210],'frames':288,'fps':24,'engine':s.render.engine},indent=2))
print('PARENT_RENDER_READY',flush=True)
