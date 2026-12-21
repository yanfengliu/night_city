"""Extend a saved Kasumi waterfront in memory. Never write to the input scene."""

# Blender starts outside the source directory. Import scene helpers after configuring sys.path.
# ruff: noqa: E402

import argparse
import json
import sys
import time
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True

from build import render
from meshkit import collections, materials
from photography import camera
from supper_art import font, palette
from supper_people import reading_corner, residents
from supper_stall import stall

VIEWS = [
    ("Supper at Kome", (-112.02, 95.15, 1.596), (-106.668, 97.823, 1.88), 23.3),
    ("Order 07", (-106.796, 95.96, 1.946), (-106.60, 97.333, 1.605), 24.8),
    ("While it spins", (-114.805, 95.241, 1.336), (-113.577, 97.464, 1.248), 33),
    ("For the morning", (-108.904, 82.736, 2.204), (-111.129, 81.044, 1.671), 33),
    ("Nami shift", (-110.208, 87.932, 1.704), (-109.321, 95.133, 1.848), 17.5),
]


def views(scene):
    originals = sorted((o for o in scene.objects if o.type == "CAMERA"), key=lambda o: o.name)
    if len(originals) != 28 or len(scene.timeline_markers) != 28:
        raise ValueError("Expected the original 28-camera waterfront")
    for number, (name, eye, target, lens) in enumerate(VIEWS, 29):
        cam = camera(f"{number:02d}   /   {name}", eye, target, lens, near=0.024)
        scene.timeline_markers.new(cam.name, frame=number).camera = cam
        originals.append(cam)
    scene.frame_end = len(originals)
    scene.frame_set(29)
    scene.camera = originals[28]
    return originals


def save(scene, dest, snapshot):
    guide = bpy.data.texts["KASUMI  •  Camera guide"]
    guide.from_string(guide.as_string().replace("Hana   /   Florist on duty", "Yui   /   staff Hana"))
    guide.cursor_set(len(guide.lines) - 1, character=len(guide.lines[-1].body))
    guide.write("\n\nN A M I    C O U R T     /     23.41\n\n")
    for i, (name, *_) in enumerate(VIEWS, 29):
        guide.write(f"  {i}   {name}\n")
    guide.write("\nFind the street kitchen in collection 24 and each resident by name in 25.\n")
    guide.write("This is a single instant. The timeline selects cameras.\n\n")
    for a in snapshot["actors"]:
        guide.write(f"  {a['id']}    /    {a['action']}    /    {a['place']}\n")
    guide.cursor_set(0)
    t = bpy.data.texts.new("Simu   /   Nami Court")
    t.use_fake_user = True
    t.write(json.dumps(snapshot, indent=2))
    scene.name = "KASUMI   /   Supper at Nami Court"
    for image in bpy.data.images:
        if image.source == "FILE" and not image.packed_file:
            raise ValueError("Unpacked image: " + image.name)
    if dest.exists():
        raise FileExistsError(dest)
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="Kasumi-Canal.blend")
    parser.add_argument("--save")
    parser.add_argument("--shot", type=int, nargs="+", default=[])
    parser.add_argument("--width", type=int, default=1600)
    parser.add_argument("--samples", type=int, default=32)
    parser.add_argument("--tag", default="supper-")
    parser.add_argument("--final", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    if not args.save and not args.shot:
        parser.error("choose --save or --shot")
    dest = (ROOT / args.save).resolve() if args.save else None
    if dest and (dest.suffix != ".blend" or dest.exists()):
        parser.error("choose a new .blend filename")
    if (
        args.width < 16
        or args.width % 2
        or args.samples < 1
        or any(i < 29 or i > 28 + len(VIEWS) for i in args.shot)
    ):
        parser.error("use a new camera, positive samples and an even width >= 16")
    if Path(args.tag).name != args.tag:
        parser.error("use a plain draft prefix")
    start = time.time()
    snap = json.loads((ROOT / "sim/snapshot.json").read_text(encoding="utf8"))
    bpy.ops.wm.open_mainfile(filepath=str((ROOT / args.base).resolve()), use_scripts=False)
    scene = bpy.context.scene
    collections.update(bpy.data.collections.items())
    materials.update(bpy.data.materials.items())
    cams = views(scene)
    palette()
    stall(snap)
    residents(snap)
    reading_corner(snap)
    for jp in (True, False):
        f = font(jp)
        if not f.users:
            bpy.data.fonts.remove(f)
    if dest:
        save(scene, dest, snap)
    if args.shot:
        render(scene, cams, args, start)


if __name__ == "__main__":
    main()
