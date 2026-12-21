"""Replace a standing resident with one posed GLB, keeping the Blender and Simu identity."""

import argparse
import json
import struct
import sys
from math import isfinite, pi, radians
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[1]
# Heading from local +Y in the courtyard. Meshkit bakes the rotation into the vertices.
FACING = {
    "read novel": pi / 2,
    "queue": -0.902,
    "staff Hana": 0,
    "collect bouquet": pi,
    "staff Kome": pi / 2,
    "collect supper": -pi / 2,
    "scan parcel": 0,
    "eat soup": -pi / 2,
    "drink tea": -pi / 2,
    "drink coffee": -1.071,
}
SEATED = {"read novel", "eat soup", "drink tea"}


def prepare(model, library):
    # Import separately so a model cannot bring a camera, lights or a new scene into Kasumi.
    with model.open("rb") as stream:
        magic, version, size, count, chunk = struct.unpack("<4sIII4s", stream.read(20))
        if (
            (magic, version, chunk) != (b"glTF", 2, b"JSON")
            or size != model.stat().st_size
            or count > size - 20
        ):
            raise ValueError("Expected a GLB 2.0 file")
        meta = json.loads(stream.read(count))
    if meta.get("animations") or len(meta.get("scenes", [])) != 1:
        raise ValueError("Export a single posed scene with no animation clips")
    for item in meta.get("images", []) + meta.get("buffers", []):
        if "uri" in item and not item["uri"].startswith("data:"):
            raise ValueError("Embed all geometry and textures in the GLB")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(model), import_pack_images=True):
        raise ValueError("GLB import failed")
    graph = bpy.context.evaluated_depsgraph_get()
    pieces = []
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH" or obj.hide_render:
            continue
        evaluated = obj.evaluated_get(graph)
        data = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=graph)
        data.transform(evaluated.matrix_world)
        piece = bpy.data.objects.new("Pose", data)
        bpy.context.scene.collection.objects.link(piece)
        pieces.append(piece)
    if not pieces:
        raise ValueError("No visible meshes")
    bpy.ops.object.select_all(action="DESELECT")
    for piece in pieces:
        piece.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    if len(pieces) > 1:
        bpy.ops.object.join()
    mesh = pieces[0].data
    if not mesh.polygons:
        raise ValueError("Empty character")
    for image in bpy.data.images:
        if image.source == "FILE" and not image.packed_file:
            image.pack()
    bpy.data.libraries.write(str(library), {mesh})
    return mesh.name


def fit(mesh, resident, turn):
    action = resident["Simu action"]
    if action in SEATED:
        raise ValueError("Choose a standing resident. The seats need authored footrest contact.")
    coords = [v.co for v in mesh.vertices]
    if not isfinite(turn) or any(not all(map(isfinite, v)) for v in coords):
        raise ValueError("Invalid character geometry or heading")
    low = min(v.z for v in coords)
    height = max(v.z for v in coords) - low
    if height <= 1e-6:
        raise ValueError("Character has no height")
    # Use the soles for centering so an outstretched hand or a bag cannot move the feet.
    feet = [v for v in coords if v.z < low + 0.04 * height]
    x, y = [(min(axis) + max(axis)) * 0.5 for axis in zip(*(v.xy for v in feet))]
    scale = max(v.co.z for v in resident.data.vertices) / height
    heading = FACING[action] + radians(turn)
    mesh.transform(
        Matrix.Rotation(heading, 4, "Z") @ Matrix.Scale(scale, 4) @ Matrix.Translation((-x, -y, -low))
    )
    mesh.update()
    resident.data = mesh
    resident["Pose source"] = "GLB"


def main():
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from check_supper import verify

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="Kasumi-Nami.blend")
    parser.add_argument("--resident", required=True)
    parser.add_argument("--model", required=True, type=Path)
    parser.add_argument("--turn", type=float, default=0, help="Extra yaw in degrees from +Y in Blender")
    parser.add_argument("--save", required=True, type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    dest = (ROOT / args.save).resolve()
    if dest.suffix != ".blend" or dest.exists():
        parser.error("choose a new .blend filename")
    cache = ROOT / ".cache"
    cache.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=cache) as folder:
        library = Path(folder) / "static.blend"
        name = prepare(args.model.resolve(), library)
        bpy.ops.wm.open_mainfile(filepath=str((ROOT / args.base).resolve()), use_scripts=False)
        scene = bpy.context.scene
        verify(scene)
        (actor,) = [ob for ob in scene.objects if ob.get("Simu id") == args.resident]
        with bpy.data.libraries.load(str(library), link=False) as (_, data):
            data.meshes = [name]
        fit(data.meshes[0], actor, args.turn)
        verify(scene)
        if dest.exists():
            raise FileExistsError(dest)
        bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)


if __name__ == "__main__":
    main()
