"""Materials, dimensional lettering and smooth shapes for the night shift."""

from functools import lru_cache
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

from commuters import form
from materials import lightmat, node, noise, ramp, surface
from meshkit import Mesh

STALL = "24   /   Kome   •   Night kitchen"
CAST = "25   /   Night shift   •   23.41"
PROPS = "26   /   Errands and keepsakes"


def palette():
    for name, color in {
        "Cinnabar": (0.57, 0.041, 0.012),
        "Soup": (0.37, 0.076, 0.014),
        "Seaweed": (0.007, 0.023, 0.019),
        "Rice": (0.94, 0.82, 0.58),
        "Apricot": (0.99, 0.25, 0.028),
        "Patina": (0.014, 0.19, 0.146),
        "Night cotton": (0.013, 0.044, 0.072),
        "Tea": (0.25, 0.42, 0.031),
        "Stamp": (0.46, 0.008, 0.012),
        "Soy": (0.042, 0.008, 0.004),
        "Earthenware": (0.63, 0.49, 0.29),
        "Pine": (0.38, 0.146, 0.042),
        "Honey": (0.62, 0.306, 0.117),
        "Ink": (0.005, 0.009, 0.016),
        "Blush": (0.53, 0.102, 0.065),
        "Lip": (0.27, 0.037, 0.021),
        "Umber": (0.043, 0.012, 0.008),
        "Chestnut": (0.115, 0.026, 0.009),
        "Soft black": (0.013, 0.009, 0.012),
        "Silver hair": (0.184, 0.158, 0.144),
        "Warm skin": (0.65, 0.32, 0.19),
        "Olive skin": (0.37, 0.15, 0.071),
        "Brown skin": (0.22, 0.083, 0.046),
        "Pearl skin": (0.752, 0.421, 0.305),
        "Cloud": (0.69, 0.645, 0.458),
        "Lake": (0.015, 0.17, 0.155),
        "Mustard": (0.82, 0.264, 0.016),
        "Persimmon": (0.641, 0.055, 0.008),
        "Iris": (0.235, 0.077, 0.266),
    }.items():
        ceramic = name in ("Cinnabar", "Earthenware", "Soy", "Soup", "Seaweed", "Ink")
        tree, shader = surface(name, color, rough=0.28 if ceramic else 0.52, coat=0.32 if ceramic else 0.034)
        if name.endswith("skin"):
            shader.inputs["Subsurface Weight"].default_value = 0.085
            shader.inputs["Subsurface Scale"].default_value = 0.009
        elif name in (
            "Pine",
            "Honey",
            "Rice",
            "Night cotton",
            "Cloud",
            "Lake",
            "Mustard",
            "Persimmon",
            "Iris",
        ):
            wood = name in ("Pine", "Honey")
            coord = node(tree, "ShaderNodeTexCoord", -1120, 0).outputs["Object"]
            mult = node(tree, "ShaderNodeVectorMath", -896, 0)
            mult.operation = "MULTIPLY"
            mult.inputs[1].default_value = (0.7, 26, 41) if wood else (1, 1, 1)
            tree.links.new(coord, mult.inputs[0])
            texture = noise(tree, mult.outputs[0], 5 if wood else 311, 3, -630, 40, 0.58, 0.45)
            shade = ramp(tree, texture, [(0.24, tuple(v * 0.55 for v in color)), (0.77, color)], -378, 311)
            tree.links.new(shade, shader.inputs["Base Color"])
            bump = node(tree, "ShaderNodeBump", -133, -75)
            bump.inputs["Distance"].default_value = 0.0011
            bump.inputs["Strength"].default_value = 0.29
            tree.links.new(texture, bump.inputs["Height"])
            tree.links.new(bump.outputs[0], shader.inputs["Normal"])
            if not wood:
                shader.inputs["Sheen Weight"].default_value = 0.14
    for name, color, strength in [
        ("Paper lantern", (1, 0.102, 0.015), 3.15),
        ("Shoji", (1, 0.524, 0.173), 2.2),
        ("Neon cream", (1, 0.73, 0.39), 5.3),
        ("Apron light", (0.54, 1, 0.88), 1.3),
        ("Kiln", (1, 0.065, 0.008), 7.9),
        ("Menu paper", (1, 0.693, 0.373), 1.36),
        ("Ticket light", (0.017, 1, 0.655), 2.21),
        ("Phone", (0.26, 0.75, 1), 1.74),
    ]:
        lightmat(name, color, strength)


def mesh(name, group, origin, rotation=0):
    b = Mesh(name, group, origin, rotation)
    b.soft = []
    return b


def finish(b):
    obj = b.finish()
    mask = bytearray(len(b.faces))
    for a, z in b.soft:
        mask[a:z] = b"\x01" * (z - a)
    obj.data.polygons.foreach_set("use_smooth", mask)
    obj.data.update()
    return obj


def strand(b, points, radii, mat, n=10, ripple=0):
    """Taper along a space curve. Keep the frame continuous around bent sleeves."""
    pts = list(map(Vector, points))
    verts, faces = [], []
    u = None
    for i, (p, r) in enumerate(zip(pts, radii, strict=True)):
        axis = (pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]).normalized()
        if u is None:
            u = axis.orthogonal().normalized()
        u = (u - axis * u.dot(axis)).normalized()
        v = axis.cross(u)
        for k in range(n):
            a = tau * k / n
            verts.append(p + r * (1 + ripple * sin(5 * a + i * 1.2)) * (cos(a) * u + sin(a) * v))
            if i:
                g = (i - 1) * n + k
                h = (i - 1) * n + (k + 1) % n
                faces.append((g, h, h + n, g + n))
    at = len(b.faces)
    b.root.soft.append((at, at + len(faces)))
    faces.extend((tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))))
    b.surfaces(verts, faces, mat)


@lru_cache(None)
def font(jp):
    path = Path("C:/Windows/Fonts") / ("YuGothB.ttc" if jp else "arialbd.ttf")
    if not path.is_file():
        raise FileNotFoundError(path)
    return bpy.data.fonts.load(str(path), check_existing=True)


@lru_cache(None)
def glyphs(words):
    # Bake glyph outlines to flat faces. No operating system font files travel in the scene.
    curve = bpy.data.curves.new("Ink proof", "FONT")
    curve.body = words
    curve.font = font(any(ord(c) > 255 for c in words))
    curve.resolution_u = 6
    obj = bpy.data.objects.new("Letterpress", curve)
    try:
        data = obj.to_mesh()
        points = [(v.co.x, v.co.y) for v in data.vertices]
        faces = [tuple(p.vertices) for p in data.polygons]
        if not faces:
            raise ValueError("Empty lettering " + words)
        xs, ys = zip(*points)
        x, y = (max(xs) + min(xs)) * 0.5, (max(ys) + min(ys)) * 0.5
        return [((u - x) / (max(xs) - min(xs)), (v - y) / (max(ys) - min(ys))) for u, v in points], faces
    finally:
        obj.to_mesh_clear()
        bpy.data.objects.remove(obj)
        bpy.data.curves.remove(curve)


def label(b, words, x, y, z, w, h, mat, turn=0):
    points, faces = glyphs(words)
    b.frame(x, y, z, turn).surfaces([(u * w, 0, v * h) for u, v in points], faces, mat)


def lathe(b, x, y, z, profile, mat, n=40):
    form(b.frame(x, y, z), [(h, 0, 0, r, r) for h, r in profile], mat, n)


def mark(b, x, y, z, r, ink, base):
    """Three rice grains inside the broken circle on the lanterns and the uniforms."""
    f = b.frame(x, y, z)
    f.tube([(r * cos(i * 0.119), 0, r * sin(i * 0.119)) for i in range(-35, 10)], 0.064 * r, ink, 9)
    for k in (-1, 0, 1):
        a = k * 0.72
        f.beam(
            (r * 0.15 * sin(a), 0, r * (0.15 * cos(a) - 0.23)),
            (r * 0.68 * sin(a), 0, r * (0.68 * cos(a) - 0.23)),
            r * 0.085,
            ink,
            10,
        )
    f.sphere(0, -0.01 * r, -0.48 * r, 0.13 * r, 0.044 * r, 0.113 * r, base, 10, 6)
