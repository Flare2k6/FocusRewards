"""Pack the studio as a single offline HTML file and an editable model kit."""
import base64
import json
import re
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

site = Path(__file__).resolve().parents[1]
project = site.parent
studio = site / "studio"
output = Path(sys.argv[1]).resolve()
output.mkdir(parents=True, exist_ok=True)
html = (studio / "index.html").read_text(encoding="utf-8")


def source(ref):
    return (studio / ref).resolve()


def inline_asset(match):
    filename = source(match[1])
    mime = "model/gltf-binary" if filename.suffix == ".glb" else "image/webp"
    data = base64.b64encode(filename.read_bytes()).decode("ascii")
    return f'src="data:{mime};base64,{data}"'


html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m:
              "<style>" + source(m[1]).read_text(encoding="utf-8") + "</style>", html)
scripts = re.findall(r'<script defer src="([^"]+)"></script>', html)
html = re.sub(r'<script defer src="[^"]+"></script>', "", html)
html = re.sub(r'src="([^"]+\.(?:glb|webp))"', inline_asset, html)
notes = json.dumps(json.loads((studio / "experiments.json").read_text(encoding="utf-8")),
                   ensure_ascii=False).replace("<", "\\u003c")
tail = '<script type="application/json" id="saved-build-notes">' + notes + "</script>"
for script in scripts:
    tail += "\n<script>" + source(script).read_text(encoding="utf-8") + "</script>"
html = html.replace("</body>", tail + "\n</body>")
portable = output / "FocusRewards-Field-Studio.html"
portable.write_text(html, encoding="utf-8")

with ZipFile(output / "FocusRewards-Trail-Lantern.zip", "w", ZIP_DEFLATED) as bundle:
    bundle.write(portable, portable.name)
    for folder, names in [
        ("art/blender", ("trail-lantern.blend", "build_trail_lantern.py", "build_models.py")),
        ("website/assets/models", ("trail-lantern.glb", "trail-lantern.png", "trail-lantern.webp")),
        ("website", ("focus-model.js", "focus-model.css")),
        ("website/studio", ("index.html", "studio.css", "studio.js", "experiments.json",
                            "lantern-before.webp", "lantern-after.webp")),
        ("website/tools", ("pack-field-studio.py",)),
    ]:
        for name in names:
            relative = Path(folder) / name
            bundle.write(project / relative, relative.as_posix())
print(f"Packed {portable.stat().st_size:,} bytes of offline HTML and the editable kit.")
