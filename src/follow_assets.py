"""Bake selected Kasumi meshes for the offline WebGL follow camera. No changes to the source film."""

import base64
import json
import sys
import zlib
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "follow" / "models"
sys.path.insert(0, str(ROOT / "src"))
sys.dont_write_bytecode = True

# Each landmark loads as a unit. Actor meshes have separate head and torso pivots.
GROUPS = {
    "court": ["Nami Court   /   " + name for name in ("Rain tiles", "Utility lane", "Coffee and soda")]
    + ["Passage   /   Parcel lockers"],
    "scooter": ["Swift   /   Delivery bike"],
    "kome": ["Kome   /   " + name for name in ("Canopy and lanterns", "Stock and menu", "Supper counter")],
    "nami": [
        "Nami   /   " + name
        for name in ("Wash and dry", "Storefront", "Ventilation", "The other regular", "Last loads")
    ],
    "drums": ["Nami   /   Spin cycles"],
    "flowers": ["Hana   /   Florist", "Hana   /   Card reader"],
    "walk": ["Passage   /   Pavement", "Passage   /   Direction boards"],
    "arcade": ["Passage   /   Glass roof"],
    "quay": ["Shio   /   East embankment", "Shio   /   South bridge", "Shio   /   Moon bridge"],
    "train": ["M07   /   Kasumi Central", "M07   /   West viaduct", "M07   /   Car 04", "M07   /   Car 03"],
    "ferry": [
        "Nagi 03   /   Hull",
        "Nagi 03   /   Wheelhouse",
        "Nagi 03   /   Saloon",
        "West pier   /   Ticket hall",
    ],
    "flats": ["Flats   /   E%02d" % i for i in range(6, 11)]
    + ["Shop   /   E%02d" % i for i in (6, 7, 10, 11)],
    "blocks": [
        "Pharos",
        "Echelon",
        "Arc",
        "Neural",
        "Black Iris",
        "Yugen",
        "West subsidiary",
        "Cascade",
        "Lyric",
    ],
    "station": [
        "Central   /   Taxi rank",
        "M07   /   Platform skylights",
        "West line   /   Platform",
        "West pier   /   Pontoon",
    ]
    + [f"{kind}   /   E0{i}" for i in (3, 4, 5) for kind in ("Shop", "Flats")],
    "bank": ["Shio   /   West embankment", "Shio   /   Feeder cables"],
    "nagisa": ["Nagisa   /   " + name for name in ("Coffee house", "Terrace", "Bistro tables")],
    "west": ["Flats   /   W%02d" % i for i in range(3, 9)]
    + ["Shop   /   W%02d" % i for i in (3, 4, 5, 6, 7)],
    "north": ["Flats   /   W%02d" % i for i in range(9, 14)] + ["Shop   /   W%02d" % i for i in range(9, 14)],
}


def encode(data):
    return base64.b64encode(zlib.compress(data, 9)).decode("ascii")


def color(m):
    name = m.name
    nodes = m.node_tree.nodes
    glow = next((v for v in nodes if v.type == "EMISSION"), None)
    surface = next((v for v in nodes if v.type == "BSDF_PRINCIPLED"), None)
    shade = m.diffuse_color[:3]
    strength = 0
    mode = 0
    if surface:
        shade = surface.inputs["Base Color"].default_value[:3]
        if surface.inputs["Metallic"].default_value > 0.48:
            mode = 1
    if glow:
        shade = glow.inputs[0].default_value[:3]
        strength = glow.inputs[1].default_value
    if name.startswith("canal-type /"):
        mode = 5
    if name.startswith("Letterpress /"):
        mode = 10
    if name.startswith(("atrium", "arc", "loft")):
        mode = 3
        shade = [0.08, 0.12, 0.16]
        strength = 0
    if name.startswith("LED /"):
        mode = 12 if "vertical" in name else 13
        shade = [1, 1, 1]
        strength = 1
    if name.startswith("ONPA /"):
        mode = 6
        shade = [1, 1, 1]
        strength = 1 if name.endswith("poster") else 0.21
    if name in ("tar", "Quay / slate", "Quay / green stone", "sidewalk"):
        mode = 2
    if name in ("Retail  /  bronze glass", "glass", "window", "screen"):
        mode = 4
    if name in ("Honey", "Pine", "Quay / cedar", "Quay / timber", "Quay / wax", "Quay / bronze"):
        mode = 7
    if name in ("Crimson coat", "Iris", "Night cotton", "Cloud", "Mustard", "Lake", "Rice"):
        mode = 9
    return [*(round(min(1, max(0, x)) ** (1 / 2.2) * 255) for x in shade), round(min(8, strength), 2), mode]


def field(sequence, key, width=1, dtype=np.float32):
    values = np.empty(len(sequence) * width, dtype)
    sequence.foreach_get(key, values)
    return values.reshape(-1, width) if width > 1 else values


def adapt(name, m, xyz, indices, slots, section):
    """Only the walking edition changes. Keep the source film at 23:41."""
    keep = np.ones(len(indices), dtype=bool)

    def material(*names):
        return np.isin(slots, [i for i, item in enumerate(m.materials) if item.name in names])

    if name == "Nami Court   /   Utility lane":
        # Move the whole crossbeam and cables behind the lift. The beam has
        # long faces whose end vertices are both outside the shaft.
        _, y, z = xyz.T
        gantry = (y > 104.95) & (y < 112.5) & (z > 5.1)
        y[gantry] += 4.88
    if name == "Onpa   /   Listening bar":
        # The film has a fern in the entrance. Put it beside the north speaker.
        x, y, z = xyz[indices].mean(axis=1).T
        planter = (
            material("sea", "steel", "Quay / moss")
            & (x > -208.7)
            & (x < -208.315)
            & (y > 143.35)
            & (y < 144.12)
            & (z < 0.33)
        )
        planter |= material("Quay / fern", "Quay / vine", "Quay / leaf") & (z < 1.4)
        xyz[np.unique(indices[planter]), :2] += [-0.79, 5.45]
        # Recess the south speakers in the space behind the bar, clear of staff.
        speakers = (
            (xyz[:, 0] > -203.59)
            & (xyz[:, 0] < -202.865)
            & (xyz[:, 1] > 138.78)
            & (xyz[:, 1] < 139.42)
            & (xyz[:, 2] < 3.23)
        )
        xyz[np.unique(indices[speakers[indices].all(axis=1)]), 0] += 0.181
        # Outside and inside have different visibility distances in the viewer.
        keep = (x < -207.54) if section == "front" else (x >= -207.54)
    if name == "Kome   /   Canopy and lanterns":
        # Shorten the two drops for headroom on the south side of the queue.
        x, y, z = xyz.T
        lantern = (x < -107.13) & (abs(y - 97.885) > 1.592) & (z > 1.45) & (z < 2.52)
        z[lantern] = 2.51 - (2.51 - z[lantern]) * 0.574
    if name == "Kome   /   Supper counter":
        # The portion and ticket number are animated by the current service.
        x, y, z = xyz[indices].mean(axis=1).T
        package = (abs(x + 106.622) < 0.134) & (abs(y - 97.335) < 0.174) & (z > 1.047)
        keep = ~(package | material("Ticket light"))
    if name == "Nami   /   Last loads":
        x, y, z = xyz[indices].mean(axis=1).T
        rows = (x > -114.73) & (x < -113.64) & (z > 1.24) & (z < 1.574) & (y < 99.291)
        keep = ~(material("Ticket light") | rows)
    if name == "Nami   /   Spin cycles":
        # Bake the housings of washers 05 and 06. Give the walking edition
        # independent windows, hinged doors, loads and displays.
        x, y, z = xyz[indices].mean(axis=1).T
        columns = np.minimum(abs(y - 94.889), abs(y - 95.775))
        portals = (columns < 0.389) & (abs(z - 0.619) < 0.385) & (x > -115.247)
        lettering = material(*(mat.name for mat in m.materials if mat.name.startswith("canal-type /")))
        readouts = (abs(columns - 0.077) < 0.081) & (abs(z - 1.107) < 0.057) & lettering
        keep = ~(portals | readouts)
    return keep


def part(obj, local=False, section=""):
    m = obj.data
    m.calc_loop_triangles()
    mats = [color(s) for s in m.materials]
    xyz = field(m.vertices, "co", 3)
    if not local:
        transform = np.array(obj.matrix_world)
        xyz = xyz @ transform[:3, :3].T + transform[:3, 3] - [0, 0, 0.191]
    indices = field(m.loop_triangles, "vertices", 3, np.int32)
    polygons = field(m.loop_triangles, "polygon_index", 1, np.int32)
    slots = field(m.polygons, "material_index", 1, np.int32)[polygons]
    keep = adapt(obj.name, m, xyz, indices, slots, section)
    indices, slots = indices[keep], slots[keep]
    loops = field(m.loop_triangles, "loops", 3, np.int32)[keep]
    # Only include UVs on textured panels. Most of Kasumi is made from coloured solids.
    uv = np.zeros((len(xyz), 2), np.float32)
    if m.uv_layers.active:
        mask = np.isin(slots, [i for i, spec in enumerate(mats) if spec[-1] in (5, 6, 10, 12, 13)])
        if mask.any():
            uv[indices[mask]] = field(m.uv_layers.active.data, "uv", 2)[loops[mask]]
    # Surface normals separate hard edges. Keep smooth faces of heads, jackets and shoes.
    normal = field(m.corner_normals, "vector", 3)[loops]
    if not local:
        normal = normal @ np.linalg.inv(transform[:3, :3])
        normal /= np.maximum(np.linalg.norm(normal, axis=2, keepdims=True), 1e-6)
    normal = np.rint(normal * 127).astype("i1").reshape(-1, 3)
    vertices = np.column_stack([indices.ravel(), normal, slots.repeat(3)])
    _, keep, remap = np.unique(vertices.view("V20").ravel(), return_index=True, return_inverse=True)
    order = keep.argsort()
    keep = keep[order]
    remap = order.argsort()[remap.ravel()]
    vi = vertices[keep, 0]
    pos = xyz[vi]
    origin = pos.min(axis=0)
    span = np.maximum(0.001, pos.max(axis=0) - origin)
    coords = np.rint((pos - origin) / span * 65535).astype("<u2")
    st = np.rint(np.clip(uv[vi], 0, 1) * 65535).astype("<u2")
    count = len(vi)
    if len(mats) > 255:
        raise ValueError(obj.name)
    packed = np.column_stack(
        (coords.view("u1"), normal[keep].view("u1"), vertices[keep, 4].astype("u1"), st.view("u1"))
    )
    # Byte planes make repeated details compress well without a runtime library.
    bits = np.diff(remap, prepend=0).astype("<u2" if count < 65536 else "<u4")
    blob = packed.T.copy().tobytes() + bits.view("u1").reshape(len(bits), -1).T.copy().tobytes()
    return [
        obj.name + section,
        [float(round(float(x), 6)) for x in (*origin, *span)],
        mats,
        count,
        len(bits),
        encode(blob),
    ]


def write(name, parts):
    path = OUT / (name + ".js")
    script = "Kasumi.assets.push(..." + json.dumps(parts, ensure_ascii=False, separators=(",", ":")) + ");\n"
    print(name, len(script.encode("utf8")), sum(x[4] for x in parts) // 3, "triangles", flush=True)
    if len(script.encode("utf8")) >= 1024 * 1024:
        raise ValueError("Simplify " + name)
    path.write_text(script, encoding="utf8", newline="\n")


def details():
    from meshkit import materials, collections, Mesh
    from passage import pennant, GROUP
    from florist import bouquet, PETALS
    from random import Random

    materials.update(bpy.data.materials.items())
    collections.update(bpy.data.collections.items())
    # Reuse the same three carp and five arrangements along the whole arcade.
    fish = []
    for i in range(3):
        b = Mesh("Streamer" + str(i), GROUP)
        pennant(b, 1, i, i * 1.27)
        fish.append(part(b.finish(), True))
    write("carp", fish)
    pots = []
    for i, tint in enumerate(PETALS):
        b = Mesh("Bloom" + str(i), GROUP)
        bouquet(b, Random(818 + i), tint, False)
        pots.append(part(b.finish(), True))
    write("pots", pots)


def atlases():
    settings = bpy.context.scene.render.image_settings
    settings.file_format = "WEBP"
    settings.color_mode = "RGB"
    settings.quality = 92
    view = bpy.context.scene.view_settings
    view.view_transform = "Standard"
    view.look = "None"
    view.exposure = 0
    cache = ROOT / ".cache"
    cache.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=cache) as temp:
        for key, name in [
            ("lettering", "canal-type"),
            ("covers", "sleeves"),
            ("print", "type"),
            ("vertical", "vertical"),
            ("horizontal", "horizontal"),
        ]:
            image = bpy.data.images.load(str(ROOT / "art" / (name + ".png")), check_existing=False)
            target = Path(temp) / "sheet.webp"
            factor = min(1, (1536 if name == "vertical" else 2048) / max(image.size))
            image.scale(*(int(dim * factor) for dim in image.size))
            image.save_render(str(target), scene=bpy.context.scene)
            data = base64.b64encode(target.read_bytes()).decode()
            (OUT / (key + ".js")).write_text(f'Kasumi.{key}="data:image/webp;base64,{data}";\n', newline="\n")
            print(key, len(data), flush=True)


def people():
    from meshkit import materials, collections
    from supper_art import mesh, finish
    from supper_people import LOOK, portrait, clothes

    collections.update(bpy.data.collections.items())
    materials.update(bpy.data.materials.items())
    group = "25   /   Night shift   •   23.41"
    for name in LOOK:
        LOOK[name] = (*LOOK[name][:4], 0, 0)
        pieces = []
        for fn in (portrait, clothes):
            b = mesh(name + "/" + fn.__name__, group, (0, 0, 0))
            fn(b, name)
            pieces.append(part(finish(b), True))
        write(name, pieces)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / "Kasumi-Nami.blend"), use_scripts=False)
    selected = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not selected or "people" in selected:
        people()
    if not selected or "details" in selected:
        details()
    if not selected or "atlases" in selected:
        atlases()
    if not selected or "onpa" in selected:
        bar = bpy.data.objects["Onpa   /   Listening bar"]
        write("onpa", [part(bar, section="front")])
        write("decks", [part(bar, section="back")])
    for key, names in GROUPS.items():
        if not selected or key in selected:
            write(key, [part(bpy.data.objects[name]) for name in names])


if __name__ == "__main__":
    main()
