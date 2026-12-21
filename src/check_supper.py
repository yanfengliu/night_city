"""Check the saved shift geometry and packed resources. Optionally build the offline stills."""

import argparse
import json
import sys
from math import dist
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]


def verify(scene):
    snap = json.loads((ROOT / "sim/snapshot.json").read_text(encoding="utf8"))
    assert json.loads(bpy.data.texts["Simu   /   Nami Court"].as_string()) == snap
    assert scene.frame_end == 33 and scene.frame_current == 29 and scene.camera.name.startswith("29 ")
    markers = sorted(scene.timeline_markers, key=lambda m: m.frame)
    assert len(markers) == 33
    for i, m in enumerate(markers, 1):
        assert m.frame == i and m.camera.name.startswith(f"{i:02d} ")
    assert all(i.packed_file for i in bpy.data.images if i.source == "FILE")
    cast = {a["Simu id"]: a for a in scene.objects if "Simu id" in a}
    assert len(cast) == len(snap["actors"]) == 10
    for a in snap["actors"]:
        obj = cast[a["id"]]
        assert dist(a["xy"], obj.location.xy) < 0.0001
        assert a["action"] == obj["Simu action"] and a["place"] == obj["Simu place"]
        ground = snap["origin"][2] + (0.014 if a["place"] == "bench" else 0)
        bottom = min(v.co.z for v in obj.data.vertices) + obj.location.z
        target = ground + (0.221 if a["place"] in ("blue", "red") else 0)
        assert abs(bottom - target) < 0.006, (a["id"], bottom, target)
    assert not any(ob.name.startswith("Nami Court   /   Late shift") for ob in scene.objects)
    print("Verified 33 cameras, 10 residents, floor and footrest contact, snapshot and packed images.")
    return markers[28:]


def previews(markers):
    settings = bpy.context.scene.render.image_settings
    settings.file_format = "WEBP"
    settings.color_mode = "RGB"
    view = bpy.context.scene.view_settings
    view.view_transform = "Standard"
    view.look = "None"
    view.exposure = 0
    dest = ROOT / "renders/supper"
    dest.mkdir(exist_ok=True)
    for m in markers:
        title = m.camera.name.split("/")[-1].strip().replace(" ", "-")
        png = ROOT / "renders" / (title + ".png")
        if not png.exists():
            raise FileNotFoundError(png)
        image = bpy.data.images.load(str(png), check_existing=False)
        try:
            assert tuple(image.size) == (5120, 2560)
            image.scale(1920, 960)
            file = dest / f"{m.frame}.webp"
            for quality in (90, 86, 81, 76):
                settings.quality = quality
                image.save_render(str(file), scene=bpy.context.scene)
                if file.stat().st_size < 512 * 1024:
                    break
            else:
                raise ValueError(f"{file.name} exceeds the preview size limit")
            print(title, file.name, quality, file.stat().st_size)
        finally:
            bpy.data.images.remove(image)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--previews", action="store_true")
    p.add_argument("--scene", default="Kasumi-Nami.blend")
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    bpy.ops.wm.open_mainfile(filepath=str((ROOT / args.scene).resolve()), use_scripts=False)
    shots = verify(bpy.context.scene)
    if args.previews:
        previews(shots)
