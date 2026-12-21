"""Ten individual residents. Feet, elbows, gaze and props use the same local frame."""

from math import ceil, cos, pi, sin, tau
from random import Random

import bpy
from mathutils import Vector

from commuters import band, form, leg, oval
from florist import bloom
from quays import cover
from supper_art import CAST, PROPS, finish, glyphs, label, mark, mesh, strand
from supper_cast import FACING, SEATED
from supper_stall import bowl

# Clothing, skin, hair, hairdressing, turn and pitch. +Y is towards the work.
LOOK = {
    "Nao": ("Cloud", "Warm skin", "Soft black", "knot", -0.17, -0.16),
    "Tao": ("Persimmon", "Olive skin", "Umber", "helmet", 0.06, -0.23),
    "Sora": ("Mustard", "Brown skin", "Soft black", "twists", -0.29, -0.32),
    "Iori": ("Blue coat", "Olive skin", "Silver hair", "crop", 0.21, -0.27),
    "Ren": ("Iris", "Pearl skin", "Indigo", "bob", 0.17, -0.44),
    "Yui": ("Lake", "Olive skin", "Umber", "braid", -0.13, -0.18),
    "Jun": ("Mustard", "Warm skin", "Soft black", "bob", 0.12, -0.23),
    "Mei": ("Crimson coat", "Pearl skin", "Chestnut", "knot", 0.32, -0.5),
    "Aki": ("Patina", "Warm skin", "Indigo", "crop", 0.07, -0.12),
    "Riku": ("Night cotton", "Brown skin", "Soft black", "cap", 0.56, -0.07),
}


def portrait(f, name):
    coat, skin, hair, style, pan, tilt = LOOK[name]
    r = Random(name)
    oval(f, 0, 0.028, 1.502, 0.056, 0.064, 0.093, skin)
    b = f.frame(0, 0.049, 1.53, pan)
    at = len(b.verts)
    form(
        b,
        [
            (0.004, 0, 0.054, 0.026, 0.038),
            (0.014, 0, 0.037, 0.049, 0.059),
            (0.036, 0, 0.023, 0.067, 0.078),
            (0.069, 0, 0.014, 0.08, 0.091),
            (0.103, 0, 0.008, 0.088, 0.099),
            (0.138, 0, 0.003, 0.087, 0.102),
            (0.17, 0, -0.003, 0.09, 0.104),
            (0.195, 0, -0.009, 0.085, 0.095),
            (0.227, 0, -0.013, 0.062, 0.073),
            (0.245, 0, -0.018, 0.014, 0.018),
        ],
        skin,
        36,
        power=0.924,
    )
    # Tapered nose, bridge, nostrils and lips. Separate eyelids and catchlights.
    form(
        b,
        [
            (0.067, 0, 0.103, 0.009, 0.007),
            (0.076, 0, 0.109, 0.014, 0.012),
            (0.081, 0, 0.11, 0.012, 0.014),
            (0.113, 0, 0.099, 0.008, 0.009),
            (0.128, 0, 0.096, 0.005, 0.006),
        ],
        skin,
        16,
    )
    for s in (-1, 1):
        oval(b, s * 0.008, 0.117, 0.073, 0.0027, 0.002, 0.0016, "Lip")
        oval(b, s * 0.087, 0, 0.095, 0.016, 0.017, 0.035, skin)
        oval(b, s * 0.098, 0.007, 0.099, 0.005, 0.012, 0.021, "Lip")
        if style in ("bob", "knot", "twists", "braid"):
            oval(b, s * 0.094, 0.003, 0.063, 0.006, 0.006, 0.008, "Quay / bronze")
            oval(b, s * 0.095, 0.004, 0.054, 0.004, 0.005, 0.006, "Shoji")
        a = b.frame(s * 0.035, 0.098, 0.111, -s * 0.31)
        oval(a, 0, 0, 0, 0.0175, 0.0044, 0.0068, "Cloud")
        oval(a, -0.001, 0.0034, -0.0004, 0.0067, 0.0032, 0.0068, "Umber")
        oval(a, -0.001, 0.0053, 0.0003, 0.0046, 0.002, 0.0053, "Ink")
        oval(a, 0.001, 0.007, 0.003, 0.0014, 0.0009, 0.0014, "Neon cream")
        strand(
            a,
            [
                (-s * 0.017, 0.002, -0.001),
                (-s * 0.009, 0.004, 0.0048),
                (s * 0.002, 0.005, 0.0063),
                (s * 0.014, 0.003, 0.004),
                (s * 0.021, 0.001, 0.007),
            ],
            [0.0006, 0.0012, 0.0019, 0.0017, 0.0004],
            hair,
            8,
        )
        strand(
            a,
            [
                (-s * 0.02, 0.003, 0.018),
                (0, 0.003, 0.023),
                (s * 0.012, 0.002, 0.0235),
                (0.023 * s, -0.001, 0.019),
            ],
            [0.0016, 0.0037, 0.0029, 0.0005],
            hair,
        )
        if name in ("Mei", "Iori", "Aki"):
            a.tube(
                [(0.026 * cos(i * tau / 32), 0.014, 0.023 * sin(i * tau / 32) - 0.002) for i in range(33)],
                0.0017,
                "Quay / bronze",
                8,
            )
            b.tube(
                [(s * 0.057, 0.102, 0.116), (s * 0.079, 0.085, 0.119), (s * 0.093, 0.006, 0.119)],
                0.0024,
                "Soy",
                8,
            )
            b.beam((0, 0.118, 0.113), (s * 0.016, 0.112, 0.113), 0.002, "Quay / bronze")
    smile = 0.003 if name in ("Nao", "Yui", "Mei") else -0.0006
    oval(b, 0, 0.102, 0.044, 0.014, 0.0026, 0.0041, "Blush")
    strand(
        b,
        [(i * 0.005, 0.1047 - 0.002 * (i / 4) ** 2, 0.049 + smile * (i / 4) ** 2) for i in range(-4, 5)],
        [0.0005, 0.0013, 0.0017, 0.0019, 0.0016, 0.0019, 0.0017, 0.0013, 0.0005],
        "Lip",
    )
    oval(b, 0, -0.024, 0.17, 0.103, 0.113, 0.093, hair)
    oval(b, 0, -0.064, 0.125, 0.092, 0.077, 0.102, hair)
    # Lay curved locks from a parting over the temples, with uneven lengths.
    if style == "bob":
        for i in range(47):
            a = (i / 46 - 0.5) * 2.62
            x, y = sin(a), -cos(a)
            strand(
                b,
                [
                    (0.054 * x, 0.061 * y - 0.012, 0.24),
                    (0.093 * x, 0.104 * y - 0.018, 0.191),
                    (0.099 * x, 0.114 * y - 0.023, 0.119),
                    (0.107 * x, 0.11 * y - 0.022, 0.043),
                    (0.104 * x, 0.103 * y - 0.017, -0.018 + 0.009 * cos(5 * a)),
                ],
                [0.012, 0.019, 0.017, 0.014, 0.008],
                hair,
            )
    for s in (-1, 1):
        for j in range(19):
            v = j / 18
            short = style not in ("bob", "twists")
            tip = (0.106 - 0.048 * v if short else -0.019 + 0.044 * v) + r.uniform(-0.012, 0.012)
            if style == "helmet":
                continue
            strand(
                b,
                [
                    (s * 0.012, -0.082 + 0.145 * v, 0.235 - 0.044 * v**4),
                    (s * 0.063, -0.092 + 0.163 * v, 0.216 + 0.013 * sin(4 * v)),
                    (s * 0.091, -0.082 + 0.146 * v, 0.17),
                    (s * 0.096, -0.087 + 0.146 * v, 0.117),
                    (s * (0.084 if short else 0.109), -0.108 + 0.151 * v, tip),
                ],
                [0.009, 0.018, 0.013, 0.01, 0.002],
                hair,
                8,
            )
        for i in range(0 if style == "helmet" else 9):
            k = i / 8
            strand(
                b,
                [
                    (-0.023, 0.028, 0.244),
                    (-0.018 + 0.049 * k, 0.077, 0.219),
                    (s * (0.041 + 0.018 * k), 0.101 - 0.009 * k, 0.191),
                    (s * (0.088 - 0.056 * k), 0.081 + 0.029 * k, 0.126 + 0.049 * k),
                ],
                [0.013, 0.02, 0.012, 0.001],
                hair,
                9,
            )
    if style in ("knot", "braid"):
        oval(b, 0, -0.122, 0.212, 0.069, 0.068, 0.069, hair)
        for i in range(22):
            a = tau * i / 22
            b.tube(
                [
                    (0.055 * cos(a), -0.077, 0.18 + 0.045 * sin(a)),
                    (0.068 * cos(a), -0.134, 0.21 + 0.066 * sin(a)),
                    (0.031 * cos(a), -0.182, 0.213 + 0.031 * sin(a)),
                ],
                0.007,
                hair,
                7,
            )
        b.beam((-0.085, -0.134, 0.183), (0.096, -0.128, 0.25), 0.005, "Pine")
        oval(b, 0.097, -0.129, 0.252, 0.011, 0.01, 0.012, "Apricot")
        if style == "braid":
            for j in range(10):
                oval(b, (-1) ** j * 0.012, -0.157, 0.17 - 0.029 * j, 0.029, 0.027, 0.041, hair)
        if name == "Nao":
            band(b, 0, -0.012, 0.185, 0.124, 0.136, 0.049, "Night cotton")
            band(b, 0, -0.012, 0.173, 0.125, 0.137, 0.004, "Rice")
            mark(b.frame(0, 0.126, 0.187, pi), 0, 0, 0, 0.018, "Rice", "Cinnabar")
    if style == "twists":
        for i in range(47):
            t = i * 2.4
            d = 0.103 * (i / 47) ** 0.5
            oval(
                b, d * cos(t), d * sin(t) - 0.022, 0.243 - 0.076 * (d / 0.103) ** 2, 0.034, 0.037, 0.042, hair
            )
    if style == "helmet":
        form(
            b,
            [
                (0.105, 0, -0.047, 0.115, 0.123),
                (0.167, 0, -0.018, 0.13, 0.148),
                (0.214, 0, -0.018, 0.121, 0.137),
                (0.257, 0, -0.018, 0.089, 0.095),
                (0.281, 0, -0.017, 0.036, 0.042),
            ],
            "Cinnabar",
            36,
        )
        for s in (-1, 1):
            oval(b, s * 0.102, -0.009, 0.113, 0.027, 0.067, 0.083, "Cinnabar")
            b.beam((s * 0.122, 0.017, 0.128), (s * 0.137, 0.017, 0.128), 0.033, "steel", 24)
            b.beam((s * 0.138, 0.017, 0.128), (s * 0.142, 0.017, 0.128), 0.024, "Ink", 20)
            b.tube([(s * 0.104, 0.032, 0.079), (s * 0.077, 0.052, 0.021), (0, 0.066, 0.002)], 0.009, "rubber")
        band(b, 0, -0.018, 0.195, 0.131, 0.152, 0.02, "Rice")
        oval(b, 0, 0.107, 0.172, 0.119, 0.084, 0.013, "Ink")
        # Wrap the decal around the shell below the reflective band.
        outline, faces = glyphs("SWIFT")
        decal = []
        for u, v in outline:
            z = 0.144 + 0.021 * v
            t = (z - 0.105) / (0.167 - 0.105)
            radius, depth = 0.115 + 0.015 * t, 0.123 + 0.025 * t
            a = u * 0.81
            decal.append((radius * sin(a), -0.047 + 0.029 * t - depth * cos(a) - 0.0008, z))
        b.surfaces(decal, faces, "Rice")
    if style == "cap":
        band(b, 0, 0, 0.174, 0.108, 0.126, 0.055, coat)
        oval(b, 0, 0, 0.213, 0.12, 0.144, 0.039, coat)
        oval(b, 0, 0.114, 0.154, 0.096, 0.077, 0.012, "Ink")
        band(b, 0, 0, 0.173, 0.109, 0.127, 0.01, "Quay / bronze")
    # Pitch the whole portrait around the base of the skull, including headwear.
    axis = Vector((-b.s, b.c, 0))
    origin = Vector((b.ox, b.oy, b.oz))
    for i in range(at, len(b.verts)):
        v = Vector(b.verts[i]) - origin
        depth = axis.dot(v)
        v += axis * (depth * (cos(tilt) - 1) - v.z * sin(tilt))
        v.z = depth * sin(tilt) + v.z * cos(tilt)
        b.verts[i] = tuple(origin + v)


def sleeve(b, side, palm, elbow, cloth, skin, name):
    h, e = Vector(palm), Vector(elbow)
    a = Vector((side * 0.182, 0.012, 1.407))
    # A single bent fabric surface, ribbed cuff, wrist and curled fingers.
    d = (h - e).normalized()
    strand(
        b,
        [
            a + Vector((-0.054 * side, 0, 0.026)),
            a,
            a.lerp(e, 0.23),
            a.lerp(e, 0.69),
            a.lerp(e, 0.9),
            e,
            e.lerp(h, 0.18),
            e.lerp(h, 0.39),
            e.lerp(h, 0.57),
            h - d * 0.102,
            h - d * 0.074,
        ],
        [0.033, 0.07, 0.092, 0.076, 0.084, 0.075, 0.079, 0.071, 0.061, 0.066, 0.049],
        cloth,
        20,
        0.047,
    )
    if name in ("Aki", "Tao"):
        for t in (0.42, 0.53):
            b.beam(a.lerp(e, t), a.lerp(e, t + 0.059), 0.091, "Apron light", 20)
    b.beam(h - d * 0.086, h - d * 0.047, 0.051, "Night cotton", 20)
    b.beam(h - d * 0.069, h - d * 0.061, 0.052, "Honey", 20)
    b.beam(h - d * 0.052, h, 0.031, skin, 14)
    oval(b, *h, 0.04, 0.049, 0.029, skin)
    if name == "Mei":
        for j in range(4):
            x = side * (0.094 - 0.013 * j)
            strand(b, [(x, 0.306, 1.147), (x, 0.352, 1.17), (x, 0.382, 1.19)], [0.011, 0.009, 0.007], skin)
        strand(b, [h, (0.113 * side, 0.315, 1.184), (0.075 * side, 0.34, 1.204)], [0.02, 0.014, 0.01], skin)
        return
    for j in range(4):
        p = Vector((h.x + (j - 1.5) * 0.017, h.y + 0.017, h.z))
        dy = 0.066 - 0.006 * abs(j - 1)
        strand(
            b,
            [
                p,
                p + Vector((0, dy * 0.59, -0.003)),
                p + Vector((-side * 0.003, dy, -0.012)),
                p + Vector((-side * 0.006, dy + 0.004, -0.025)),
            ],
            [0.011, 0.01, 0.009, 0.006],
            skin,
        )
    strand(
        b,
        [h, h + Vector((-0.041 * side, 0.016, 0.01)), h + Vector((-0.052 * side, 0.043, 0.005))],
        [0.02, 0.016, 0.01],
        skin,
    )


def clothes(b, name):
    coat = LOOK[name][0]
    form(
        b,
        [
            (0.837, 0, -0.016, 0.199, 0.149),
            (0.866, 0, -0.016, 0.204, 0.151),
            (0.948, 0, -0.006, 0.189, 0.131),
            (0.99, 0, 0, 0.183, 0.121),
            (1.018, 0, 0.016, 0.195, 0.128),
            (1.079, 0, 0.013, 0.169, 0.117),
            (1.113, 0, 0.026, 0.177, 0.131),
            (1.208, 0, 0.024, 0.18, 0.142),
            (1.32, 0, 0.034, 0.199, 0.151),
            (1.394, 0, 0.014, 0.209, 0.129),
            (1.446, 0, 0.016, 0.182, 0.115),
            (1.476, 0, 0.014, 0.127, 0.095),
            (1.498, 0, 0.017, 0.079, 0.069),
        ],
        coat,
        32,
        0.052,
    )
    band(b, 0, 0.023, 1.477, 0.11, 0.095, 0.073, "Night cotton")
    if name in ("Nao", "Yui"):
        mat = "Night cotton" if name == "Nao" else "Pine"
        form(
            b,
            [
                (0.663, 0, 0.05, 0.22, 0.144),
                (0.81, 0, 0.036, 0.219, 0.15),
                (0.96, 0, 0.042, 0.201, 0.134),
                (1.096, 0, 0.032, 0.191, 0.143),
                (1.131, 0, 0.071, 0.153, 0.111),
                (1.313, 0, 0.128, 0.14, 0.074),
                (1.403, 0, 0.126, 0.134, 0.054),
            ],
            mat,
            30,
            0.023,
        )
        for s in (-1, 1):
            b.tube(
                [
                    (0.103 * s, 0.188, 1.338),
                    (0.103 * s, 0.16, 1.399),
                    (0.117 * s, 0.108, 1.452),
                    (0.113 * s, 0.044, 1.484),
                    (0.11 * s, -0.021, 1.479),
                    (0.098 * s, -0.073, 1.445),
                    (0.117 * s, -0.098, 1.27),
                    (0.155 * s, -0.048, 1.112),
                ],
                0.018,
                mat,
                10,
            )
            b.beam((s * 0.091, 0.188, 1.32), (s * 0.091, 0.197, 1.32), 0.011, "Quay / bronze", 12)
        band(b, 0, 0.018, 1.085, 0.194, 0.159, 0.044, "Cinnabar" if name == "Nao" else "Soy")
        b.box(0, 0.18, 0.937, 0.262, 0.014, 0.122, mat, 0.007)
        b.box(0, 0.192, 0.983, 0.26, 0.008, 0.005, "Honey")
        if name == "Nao":
            mark(b.frame(0, 0.21, 1.301, pi), 0, 0, 0, 0.059, "Rice", "Cinnabar")
        else:
            label(b, "HANA", 0, 0.208, 1.309, 0.12, 0.034, "Rice", pi)
    else:
        # A different outer layer on each commuter.
        b.tube(
            [
                (0, 0.136, 0.889),
                (0, 0.158, 1.06),
                (0, 0.16, 1.16),
                (0, 0.19, 1.307),
                (0, 0.14, 1.406),
                (0, 0.122, 1.478),
            ],
            0.008,
            "Ink",
            8,
        )
        if name in ("Ren", "Sora", "Mei", "Jun"):
            scarf = {"Ren": "Lake", "Sora": "Cinnabar", "Mei": "Mustard", "Jun": "Crimson coat"}[name]
            for j in range(3):
                band(b, 0, 0.012, 1.461 + j * 0.032, 0.144 - j * 0.011, 0.139 - j * 0.008, 0.05, scarf)
            for j in range(2):
                z = 1.482 + j * 0.035
                band(b, 0, 0.012, z, 0.147 - j * 0.009, 0.142 - j * 0.009, 0.005, "Rice")
            strand(
                b,
                [
                    (-0.073, 0.072, 1.487),
                    (-0.112, 0.16, 1.378),
                    (-0.134, 0.18, 1.268),
                    (-0.132, 0.168, 1.163),
                ],
                [0.043, 0.041, 0.039, 0.03],
                scarf,
                12,
                0.08,
            )
        if name in ("Tao", "Aki"):
            for z in (1.172, 1.216):
                band(b, 0, 0.019, z, 0.192, 0.161, 0.028, "Apron light" if name == "Tao" else "Mustard")
            form(
                b,
                [
                    (0.964, 0, -0.214, 0.152, 0.088),
                    (1.008, 0, -0.238, 0.191, 0.109),
                    (1.377, 0, -0.227, 0.189, 0.115),
                    (1.417, 0, -0.211, 0.169, 0.107),
                ],
                "Night cotton",
                22,
                power=0.42,
            )
            for s in (-1, 1):
                b.tube(
                    [
                        (s * 0.139, -0.266, 1.012),
                        (s * 0.161, -0.19, 1.382),
                        (s * 0.135, -0.022, 1.469),
                        (s * 0.127, 0.083, 1.455),
                        (s * 0.127, 0.139, 1.389),
                        (s * 0.156, 0.134, 1.234),
                        (s * 0.156, 0.077, 1.138),
                        (s * 0.142, -0.17, 1.108),
                    ],
                    0.021,
                    "Ink",
                    10,
                )
                b.box(s * 0.17, -0.348, 1.182, 0.016, 0.008, 0.351, "Apron light")
            b.box(0, -0.349, 1.246, 0.31, 0.013, 0.177, coat, 0.006)
            label(b, "SWIFT" if name == "Tao" else "POST", 0, -0.358, 1.256, 0.24, 0.059, "Rice")
            label(b, "K A S U M I     0 9", 0, -0.36, 1.194, 0.16, 0.016, "Apron light")
            for i in range(3):
                b.box(0, -0.349, 1.047 + 0.026 * i, 0.278, 0.009, 0.009, "Honey")
        else:
            for s in (-1, 1):
                b.box(0.118 * s, 0.128, 1.28, 0.103, 0.039, 0.094, coat, 0.011)
                b.box(0.118 * s, 0.15, 1.304, 0.105, 0.007, 0.013, "Quay / bronze")
            b.tube(
                [
                    (-0.16, -0.061, 1.428),
                    (-0.091, -0.105, 1.391),
                    (0, -0.124, 1.38),
                    (0.091, -0.105, 1.391),
                    (0.16, -0.061, 1.428),
                ],
                0.006,
                "Honey",
                8,
            )
        band(b, 0, 0, 0.924, 0.202, 0.157, 0.028, "Night cotton")


def sit(f, seat, name):
    for s in (-1, 1):
        z = seat
        x = s * 0.102
        knee = 0.344 if name == "Mei" else 0.293
        ankle = 0.365 if name == "Mei" else 0.211
        base = 0 if name == "Mei" else 0.221
        cloth = "denim" if name == "Sora" else "Charcoal"
        strand(
            f,
            [
                (x, -0.062, z + 0.108),
                (x, 0.075, z + 0.103),
                (x, knee - 0.06, z + 0.084),
                (x, knee, z + 0.075),
                (x, knee + 0.009, z + 0.006),
                (x, ankle + 0.029, base + 0.29),
                (x, ankle, base + 0.148),
                (x, ankle, base + 0.116),
            ],
            [0.105, 0.108, 0.094, 0.083, 0.081, 0.078, 0.065, 0.07],
            cloth,
            18,
            0.041,
        )
        oval(f, x, ankle + 0.049, base + 0.084, 0.067, 0.146, 0.072, "Charcoal")
        f.box(x, ankle + 0.049, base + 0.022, 0.139, 0.282, 0.041, "rubber", 0.052)
        f.box(x, ankle + 0.049, base + 0.039, 0.141, 0.284, 0.014, "Cloud", 0.051)
        for k in range(3):
            f.box(x, ankle + 0.12 - k * 0.02, base + 0.144, 0.083, 0.009, 0.007, "Honey")
    return f.frame(0, 0, seat - 0.838)


def novel(f):
    # A thumb holds each half of a pocket paperback. The spine sits lower than the covers.
    b = f.frame(0, 0.371, 1.138)
    for s in (-1, 1):
        for j in range(7):
            height = j * 0.003
            b.face(
                [
                    (0, -0.067, height),
                    (0.108 * s, -0.067, height + 0.027),
                    (0.108 * s, 0.058, height + 0.119),
                    (0, 0.058, height + 0.091),
                ],
                "Lake" if j == 0 else "Rice",
            )
        for j in range(10):
            y = -0.052 + 0.01 * j
            z = 0.019 + (y + 0.067) * 0.728
            b.beam((0.019 * s, y, z + 0.005), (0.091 * s, y, z + 0.022), 0.00085, "Soy", 5)
        b.beam((0, 0.061, 0.093), (0.109 * s, 0.061, 0.12), 0.0025, "Lake")
    b.beam((0.037, 0.032, 0.103), (0.047, -0.089, 0.009), 0.003, "Cinnabar")


def bouquet(f):
    r = Random(277)
    b = f.frame(0, 0.512, 1.086)
    form(
        b,
        [
            (0, 0, 0, 0.039, 0.031),
            (0.061, 0, 0, 0.044, 0.045),
            (0.114, 0, 0.01, 0.062, 0.056),
            (0.261, 0, 0.023, 0.152, 0.124),
            (0.293, 0, 0.028, 0.16, 0.135),
        ],
        "Honey",
        13,
        0.087,
    )
    band(b, 0, 0.004, 0.084, 0.061, 0.059, 0.036, "Cinnabar")
    for s in (-1, 1):
        b.tube(
            [
                (0, 0.061, 0.083),
                (s * 0.081, 0.074, 0.114),
                (s * 0.099, 0.074, 0.084),
                (0, 0.062, 0.08),
                (s * 0.057, 0.067, 0.012),
            ],
            0.008,
            "Cinnabar",
            8,
        )
    for i in range(21):
        a = i * 2.4
        d = 0.16 * (i / 21) ** 0.5
        x, y = d * cos(a), d * sin(a)
        z = 0.44 - 0.56 * d + r.uniform(-0.027, 0.019)
        b.beam((0, 0, 0.096), (x, y, z), 0.004, "Quay / leaf", 5)
        oval(b, x, y, z - 0.058, 0.032, 0.019, 0.066, "Quay / fern")
        bloom(
            b.frame(x, y, z, a),
            r.uniform(0.041, 0.061),
            ("Hana / rose", "Hana / rice", "Hana / lemon")[i % 3],
            r,
            True,
        )


def gesture(b, name):
    coat, skin, *_ = LOOK[name]
    for s in (-1, 1):
        h = (s * 0.234, 0.132, 0.927)
        e = (s * 0.243, 0.04, 1.123)
        if name in ("Nao", "Tao"):
            h = (s * 0.158, 0.515 if name == "Nao" else 0.503, 1.137 if name == "Nao" else 1.09)
            e = (s * 0.236, 0.239, 1.227 if name == "Nao" else 1.166)
        if name == "Sora":
            if s == 1:
                h = (0.138, 0.347, 1.378)
                for i in range(2):
                    b.beam(
                        (0.202, 0.302 + i * 0.015, 1.429), (-0.043, 0.46, 1.27 + i * 0.007), 0.004, "Honey", 9
                    )
            else:
                h = (-0.137, 0.415, 1.215)
            e = (s * 0.244, 0.139, 1.128)
        if name in ("Iori", "Riku"):
            if s > 0:
                h = (0.108, 0.237, 1.383)
                e = (0.279, 0.202, 1.149)
                bowl(b, 0.064, 0.27, 1.357, True)
            elif name == "Iori":
                h = (-0.172, 0.438, 1.173)
                e = (-0.244, 0.203, 1.121)
        if name == "Ren":
            h = (s * 0.076, 0.319, 1.273 + 0.026 * s)
            e = (s * 0.229, 0.092, 1.111)
            if s > 0:
                p = b.frame(0, 0.362, 1.317, 0.021)
                p.box(0, 0, 0, 0.091, 0.016, 0.168, "Ink", 0.008)
                p.box(0, -0.009, 0, 0.079, 0.004, 0.151, "Phone")
                for i in range(6):
                    p.box(
                        0.011 * (-1) ** i,
                        -0.012,
                        0.051 - 0.02 * i,
                        0.044,
                        0.002,
                        0.007,
                        "Patina" if i % 2 else "Cloud",
                    )
                p.box(0, 0.01, 0.035, 0.063, 0.009, 0.059, "Iris", 0.004)
        if name == "Mei":
            h = (s * 0.088, 0.308, 1.148)
            e = (s * 0.225, 0.106, 1.107)
            if s > 0:
                novel(b)
        if name == "Yui":
            h = (s * 0.091, 0.487, 1.244)
            e = (s * 0.244, 0.21, 1.188)
            if s > 0:
                bouquet(b)
        if name == "Jun":
            if s > 0:
                e = (0.251, 0.168, 1.183)
                h = (0.1, 0.413, 1.259)
                b.box(0.086, 0.485, 1.264, 0.088, 0.057, 0.004, "Patina", 0.006)
                b.box(0.086, 0.489, 1.267, 0.031, 0.021, 0.004, "Quay / bronze")
            else:
                b.tube([(-0.233, 0.118, 0.932), (-0.261, 0.147, 0.797), (-0.253, 0.171, 0.733)], 0.009, "Soy")
                b.box(-0.255, 0.137, 0.529, 0.158, 0.335, 0.443, "Lake", 0.055)
                b.box(-0.255, 0.137, 0.729, 0.169, 0.34, 0.054, "Night cotton", 0.021)
        if name == "Aki":
            if s > 0:
                h = (0.081, 0.508, 1.436)
                e = (0.26, 0.191, 1.233)
            else:
                h = (-0.205, 0.361, 1.027)
                b.box(-0.181, 0.318, 1.141, 0.281, 0.213, 0.195, "Honey", 0.012)
                b.box(-0.181, 0.318, 1.141, 0.048, 0.215, 0.199, "Rice")
                b.box(-0.182, 0.318, 1.242, 0.107, 0.073, 0.005, "Cloud")
        sleeve(b, s, h, e, coat, skin, name)


def residents(snap):
    # These four roles formerly used anonymous commuters. Only replace them in the new copy.
    for old in (
        "Hana   /   Florist on duty",
        "Nami   /   Night customer",
        "Nami Court   /   Late shift",
        "Nami Court   /   Coffee break",
    ):
        bpy.data.objects.remove(bpy.data.objects[old], do_unlink=True)
    # Move the three ribbon spools to the far end of the existing worktop, away from payment.
    bench = bpy.data.objects["Hana   /   Florist"].data
    spools = [
        v
        for v in bench.vertices
        if abs(v.co.x - 0.083) < 0.117 and abs(v.co.y + 0.407) < 0.117 and 1.0889 < v.co.z < 1.528
    ]
    if len(spools) != 3 * 2 * 2 * 18:
        raise ValueError(f"Hana worktop has changed ({len(spools)} vertices)")
    for v in spools:
        v.co.x += 1.27
    bench.update()
    t = mesh("Hana   /   Card reader", PROPS, (-111.27, 81.342, 1.28), pi)
    t.box(0, 0, 0.033, 0.147, 0.189, 0.066, "Ink", 0.021)
    t.box(0, 0, 0.077, 0.054, 0.111, 0.081, "steel")
    t.box(0, 0, 0.132, 0.162, 0.147, 0.054, "Night cotton", 0.023)
    t.box(0, 0, 0.16, 0.129, 0.114, 0.006, "Ticket light", 0.012)
    label(t, "900", 0, -0.076, 0.131, 0.064, 0.023, "Shoji")
    # The shopkeeper's side of the counter. The ribbon on the spool matches the bow.
    g = t.frame(-0.612, 0.42, 0, 0.227)
    for i in range(2):
        g.cylinder(-0.122, 0.05, 0.013 + i * 0.052, 0.078, 0.024, "Rice", 24)
    g.cylinder(-0.122, 0.05, 0.041, 0.068, 0.044, "Cinnabar", 32)
    g.cylinder(-0.122, 0.05, 0.078, 0.028, 0.003, "Soy", 24)
    g.tube(
        [
            (-0.071, 0.017, 0.04),
            (-0.046, -0.025, 0.026),
            (0.036, -0.079, 0.011),
            (0.113, -0.072, 0.008),
            (0.188, -0.138, 0.009),
        ],
        0.008,
        "Cinnabar",
        8,
    )
    for s in (-1, 1):
        g.arc(0.081, 0.077 + s * 0.027, 0.008, 0.026, 0.009, 0.009, "Ink", n=26)
        g.beam((0.093, 0.077 + s * 0.027, 0.008), (0.257, 0.077 - s * 0.014, 0.009), 0.005, "edge", 10)
    g.cylinder(0.193, 0.077, 0.011, 0.009, 0.013, "Quay / bronze")
    r = Random(97)
    for i in range(4):
        p = g.frame(0.272 + i * 0.014, -0.18 - i * 0.045, 0.008, i * 0.041)
        p.beam((0, 0, 0), (0.277, -0.027, 0.01), 0.003, "Quay / leaf")
        oval(p, 0.182, -0.029, 0.01, 0.039, 0.015, 0.006, "Quay / fern")
        bloom(p.frame(0.283, -0.024, 0.017), 0.033, "Hana / coral" if i % 2 else "Hana / rice", r, True)
    t.light(-0.063, 0.346, 1.08, (-0.041, 1.12, 0.527), "warm", 13, 0.71)
    finish(t)
    for a in snap["actors"]:
        name, action = a["id"], a["action"]
        floor = snap["origin"][2] + (0.014 if name == "Mei" else 0.002)
        f = mesh(name + "   /   " + action, CAST, (*a["xy"], floor), FACING[action])
        if action in SEATED:
            b = sit(f, 0.471 if name == "Mei" else 0.731, name)
        else:
            b = f
            for s in (-1, 1):
                leg(f, s, 0.073 if name in ("Tao", "Ren", "Aki") else 0.037, 1, "Quay / bronze")
        clothes(b, name)
        portrait(b, name)
        gesture(b, name)
        ob = finish(f)
        for key in ("id", "place", "action", "start", "end"):
            ob["Simu " + key] = a[key]


def reading_corner(snap):
    # The last slat is 0.485 m above the paving. A shop cat has claimed the spare seat.
    z = snap["origin"][2]
    b = mesh("Nami   /   The other regular", PROPS, (-113.4, 96.971, z + 0.485), pi * 0.37)
    b.box(0, 0, 0.034, 0.396, 0.326, 0.068, "Lake", 0.07)
    b.box(0, 0, 0.069, 0.381, 0.304, 0.037, "Cloud", 0.063)
    b.box(0, 0, 0.09, 0.393, 0.312, 0.035, "Lake", 0.062)
    oval(b, 0.022, -0.017, 0.204, 0.188, 0.144, 0.12, "Mustard")
    oval(b, 0.035, 0.046, 0.166, 0.161, 0.109, 0.062, "Rice")
    for i in (-1, 0, 1):
        x = 0.039 + i * 0.051
        strand(
            b,
            [(x, -0.131, 0.261), (x - 0.023, -0.084, 0.302), (x, -0.045, 0.322), (x - 0.024, 0.03, 0.31)],
            [0.002, 0.013, 0.014, 0.002],
            "Pine",
        )
    strand(
        b,
        [
            (0.113, -0.064, 0.183),
            (0.183, 0.011, 0.163),
            (0.169, 0.094, 0.155),
            (0.091, 0.137, 0.141),
            (-0.027, 0.137, 0.128),
            (-0.098, 0.105, 0.134),
        ],
        [0.044, 0.041, 0.033, 0.028, 0.028, 0.014],
        "Mustard",
    )
    head = b.frame(-0.099, 0.055, 0.224, 0.22)
    oval(head, 0, 0, 0, 0.089, 0.079, 0.077, "Mustard")
    for s in (-1, 1):
        head.taper(0.058 * s, -0.015, 0.063, 0.038, 0.002, 0.081, "Mustard", 14, offset=(0.014 * s, -0.011))
        head.face([(0.033 * s, 0.019, 0.034), (0.071 * s, 0.018, 0.039), (0.069 * s, -0.003, 0.089)], "Blush")
        oval(head, s * 0.019, 0.062, -0.021, 0.031, 0.022, 0.023, "Rice")
        head.tube(
            [(s * 0.012, 0.078, 0.008), (s * 0.03, 0.074, 0.001), (s * 0.053, 0.06, 0.01)], 0.0028, "Ink", 8
        )
        for i in range(3):
            head.beam((0.032 * s, 0.078, -0.024), (0.097 * s, 0.098, -0.013 - 0.011 * i), 0.00059, "Cloud")
        oval(head, 0.035 * s, 0.066, -0.074, 0.029, 0.048, 0.02, "Rice")
    oval(head, 0, 0.086, -0.011, 0.011, 0.007, 0.006, "Lip")
    finish(b)

    # The display above the trolley and the numeric windows on the two washers agree.
    b = mesh("Nami   /   Last loads", PROPS, (-114.18, 99.39, z))
    b.box(0, -0.039, 1.48, 1.18, 0.076, 0.639, "Quay / old paint", 0.029)
    b.box(0, -0.083, 1.48, 1.14, 0.021, 0.598, "Night cotton")
    label(b, "N A M I", -0.329, -0.095, 1.679, 0.337, 0.067, "Apron light")
    label(b, "残り時間", 0.331, -0.095, 1.678, 0.279, 0.063, "Menu paper")
    for i, load in enumerate(snap["loads"]):
        minutes = ceil((load["end"] - snap["at"]) / 60)
        num, y = {"drumA": ("05", 94.889), "drumB": ("06", 95.775)}[load["drum"]]
        level = 1.486 - i * 0.17
        b.box(0, -0.099, level + 0.088, 1.012, 0.004, 0.004, "Quay / bronze")
        label(b, num, -0.412, -0.101, level, 0.126, 0.084, "Menu paper")
        label(b, "WASH", -0.153, -0.101, level, 0.213, 0.057, "Rice")
        label(
            b,
            f"{minutes:02d}   MIN",
            0.308,
            -0.101,
            level,
            0.345,
            0.081,
            "Ticket light" if i == 0 else "Shoji",
        )
        g = b.frame(-115.182 + 114.18, y - 99.39, 0, pi / 2)
        g.box(0.077, 0, 1.104, 0.177, 0.009, 0.091, "Ink")
        label(g, f"0:{minutes:02d}", 0.077, -0.006, 1.104, 0.131, 0.05, "Ticket light")
        g.box(-0.347, 0, 1.252, 0.106, 0.021, 0.061, "Night cotton")
        label(g, num, -0.347, -0.014, 1.252, 0.074, 0.039, "Apron light")
    for i, idx in enumerate((2, 5)):
        x = -0.887 + i * 1.789
        b.box(x, -0.029, 1.499, 0.501, 0.057, 0.634, "Pine", 0.02)
        cover(b, idx, x, -0.06, 1.563, 0.454, True)
        label(b, "O N P A" if i == 0 else "SHIO   /   09", x, -0.061, 1.263, 0.27, 0.034, "Rice")
    # Swap shelf and the folded linen tote beside Mei.
    b.box(0, -0.101, 0.939, 1.837, 0.213, 0.054, "Honey", 0.018)
    for i in range(17):
        x = (i - 8) * 0.047
        h = 0.11 + (i % 4) * 0.019
        b.box(x, -0.132, 0.964 + h / 2, 0.046, 0.124, h, ("Patina", "Cloud", "Mustard", "Iris")[i % 4])
        b.box(x, -0.196, 1.014, 0.032, 0.007, 0.006, "Rice")
    b.box(0.604, -0.147, 1.038, 0.352, 0.062, 0.131, "Ink", 0.014)
    label(b, "BOOK SWAP", 0.604, -0.181, 1.037, 0.29, 0.043, "Menu paper")
    b.light(-0.35, -0.278, 2.153, (0.433, -1.792, 1.071), "warm", 18, 1.133, 0.373)
    b.light(-0.7, -2.482, 1.831, (0.814, -2.071, 1.108), "warm", 8, 0.919)
    finish(b)
    b = mesh("Mei   /   Canvas tote", PROPS, (-113.415, 97.926, z + 0.485), pi / 2)
    form(
        b,
        [(0, 0, 0, 0.151, 0.07), (0.213, 0, 0.003, 0.172, 0.089), (0.314, 0, 0, 0.169, 0.081)],
        "Honey",
        19,
        0.074,
        0.6,
    )
    for s in (-1, 1):
        b.tube(
            [
                (-0.072, s * 0.059, 0.293),
                (-0.069, s * 0.074, 0.413),
                (-0.047, s * 0.072, 0.465),
                (0.038, s * 0.06, 0.466),
                (0.074, s * 0.067, 0.443),
                (0.077, s * 0.066, 0.293),
            ],
            0.011,
            "Lake",
            9,
        )
    label(b, "SHIO", 0, 0.099, 0.168, 0.196, 0.061, "Night cotton", pi)
    for i in range(3):
        oval(
            b,
            -0.04 + 0.04 * i,
            0,
            0.307 + i * 0.019,
            0.097,
            0.077,
            0.041,
            ("Crimson coat", "Rice", "Blue coat")[i],
        )
    finish(b)
