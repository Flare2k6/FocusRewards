"""Losslessly move MP4 metadata before video bytes; produce an optimized WebP poster."""
import struct,json,hashlib
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2];src=Path(__file__).resolve().parent
site=root/'website' if (root/'website').is_dir() else root
web=site/'assets/animations/parent-support';web.mkdir(parents=True,exist_ok=True)
data=(src/'parent-support-render.mp4').read_bytes()
def boxes(b,start=0,end=None):
    end=len(b) if end is None else end
    while start<end:
        n,t=struct.unpack_from('>I4s',b,start)
        if n<8:raise ValueError('Unexpected atom size')
        yield start,n,t
        start+=n
atoms=list(boxes(data));moov=next(x for x in atoms if x[2]==b'moov');mdat=next(x for x in atoms if x[2]==b'mdat')
if moov[0]>mdat[0]:
    blob=bytearray(data[moov[0]:moov[0]+moov[1]])
    def adjust(start,end):
        for p,n,t in boxes(blob,start,end):
            if t in (b'moov',b'trak',b'mdia',b'minf',b'stbl'):adjust(p+8,p+n)
            elif t in (b'stco',b'co64'):
                count=struct.unpack_from('>I',blob,p+12)[0];fmt='>I' if t==b'stco' else '>Q';width=4 if t==b'stco' else 8
                for i in range(count):
                    at=p+16+width*i;v=struct.unpack_from(fmt,blob,at)[0];struct.pack_into(fmt,blob,at,v+moov[1])
    adjust(0,len(blob))
    ftyp=next(x for x in atoms if x[2]==b'ftyp');insert=ftyp[0]+ftyp[1]
    data=data[:insert]+blob+data[insert:moov[0]]+data[moov[0]+moov[1]:]
target=web/'parent-support.mp4';target.write_bytes(data)
im=Image.open(src/'frame-210.png').convert('RGB');im.save(web/'poster.webp',quality=86,method=6)
report={'movie_bytes':len(data),'poster_bytes':(web/'poster.webp').stat().st_size,'size':im.size,'duration_seconds':12,'fps':24,'codec':'H.264 / avc1','audio':False,'fast_start':next(t for _,_,t in list(boxes(data))[1:])==b'moov','atoms':[{'type':t.decode(),'offset':p,'size':n} for p,n,t in boxes(data)],'sha256':hashlib.sha256(data).hexdigest()}
(src/'web-export-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
