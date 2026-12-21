"""Kome, a late kitchen on the last stretch of the vending bays."""

from math import cos, pi, sin, tau
from random import Random

from commuters import form, oval
from supper_art import STALL, finish, label, lathe, mark, mesh


def lantern(b, x, y, z):
    f = b.frame(x, y, z)
    f.cylinder(0, 0, 0.415, 0.011, 0.35, "rubber")
    for s in (-1, 1):
        f.cylinder(0, 0, s * 0.292, 0.12, 0.061, "Ink", 32)
        f.cylinder(0, 0, s * 0.29, 0.121, 0.008, "Quay / bronze", 32)
    profile = []
    for i in range(-18, 19):
        v = i / 18
        r = 0.115 + 0.087 * (1 - v**4) ** 0.65
        profile.append((v * 0.273, r))
        if i % 2 == 0:
            f.arc(0, 0, 0.273 * v, r, 0.006, 0.004, "Stamp", n=36)
    lathe(f, 0, 0, 0, profile, "Paper lantern")
    for k, char in enumerate("夜食"):
        label(f, char, 0, -0.205, 0.093 - 0.176 * k, 0.144, 0.143, "Ink")
    f.tube(
        [(0, 0, -0.317), (0.014, 0, -0.34), (0, 0, -0.352), (-0.014, 0, -0.34), (0, 0, -0.317)],
        0.004,
        "copper",
    )
    for i in range(14):
        a = tau * i / 14
        f.beam(
            (0, 0, -0.35), (0.014 * cos(a), 0.014 * sin(a), -0.448 + 0.004 * sin(7 * a)), 0.003, "Cinnabar"
        )
    f.light(0, -0.232, 0, None, "amber", 7, 0.27, kind="POINT")


def awning(b):
    # Standing seams, rolled front edge, brackets and a downpipe clear of the queue.
    b.box(0, 0.92, 2.818, 4.16, 0.721, 0.081, "Patina", 0.074)
    for i in range(24):
        x = -1.995 + i * 0.1735
        b.beam((x, 1.19, 2.859), (x, -1.736, 2.588), 0.177, "Patina" if i % 6 else "Lake", d=0.068)
        b.beam((x - 0.085, 1.19, 2.891), (x - 0.085, -1.736, 2.62), 0.013, "Quay / bronze")
    b.beam((-2.11, -1.75, 2.589), (2.11, -1.75, 2.589), 0.053, "copper", 20)
    b.box(0, -1.748, 2.537, 4.18, 0.03, 0.023, "dim_teal")
    for s in (-1, 1):
        x = s * 1.903
        for y in (-0.63, 1.031):
            b.box(x, y, 1.338, 0.084, 0.106, 2.672, "Pine", 0.014)
            for z in (0.24, 1.08, 1.93, 2.36):
                b.box(x, y, z, 0.099, 0.121, 0.068, "Quay / bronze", 0.016)
                b.beam((x, y - 0.06, z), (x, y - 0.07, z), 0.012, "edge", 8)
        b.beam((x, -0.65, 1.955), (x, -1.592, 2.516), 0.047, "Pine", d=0.081)
        b.beam((x, -1.71, 2.516), (x, 1.109, 2.775), 0.08, "Honey", d=0.111)
        if s > 0:  # North end is the staff entrance.
            b.box(x, 0.309, 0.423, 0.071, 1.257, 0.845, "Night cotton")
            b.box(x, 0.244, 0.875, 0.108, 1.411, 0.052, "Honey")
    b.tube(
        [
            (-2.03, -1.761, 2.59),
            (-2.03, -1.762, 2.461),
            (-2.03, -1.71, 2.38),
            (-2.03, -0.718, 1.798),
            (-2.03, -0.69, 1.723),
            (-2.03, -0.69, 0.165),
            (-2.03, -0.67, 0.086),
            (-2.03, -0.53, 0.05),
        ],
        0.04,
        "copper",
        14,
    )
    # Indigo noren, curved lower hems and stitched seams. Leave a split above each place.
    b.beam((-2, -1.568, 2.517), (2, -1.568, 2.517), 0.023, "Honey", 16)
    for j in range(7):
        x = (j - 3) * 0.541
        f = b.frame(x, -1.57, 2.501)
        h = 0.40 + abs(j - 3) * 0.023

        def cloth(u, v):
            return (
                u * 0.257 + 0.012 * v**2,
                0.022 * sin(5 * u + j) + 0.035 * v * v * cos(4 * u - j),
                -v * (h + 0.009 * sin(3 * u + j)),
            )

        for i in range(20):
            a, c = i * 0.1 - 1, (i + 1) * 0.1 - 1
            for lo, hi, m in (
                (0, 0.906, "Night cotton"),
                (0.906, 0.919, "Honey"),
                (0.919, 1, "Night cotton"),
            ):
                f.face([cloth(a, hi), cloth(c, hi), cloth(c, lo), cloth(a, lo)], m)
        for dx in (-0.185, 0.185):
            f.box(dx, 0, 0.013, 0.071, 0.054, 0.076, "Night cotton", 0.01)
        if j in (0, 6):
            mark(f, 0, -0.061, -0.207, 0.116, "Menu paper", "Cinnabar")
        else:
            label(f, "おにぎり屋"[j - 1], 0, -0.062, -0.182, 0.212, 0.211, "Rice")
    # Luminous fascia above the waterproof roof. Backed with a dark rim.
    b.box(0, -1.029, 2.999, 3.477, 0.161, 0.648, "Ink", 0.066)
    b.box(0, -1.114, 2.999, 3.412, 0.031, 0.583, "Quay / bronze", 0.02)
    b.box(0, -1.141, 2.999, 3.372, 0.033, 0.54, "Night cotton", 0.012)
    for z in (2.77, 3.229):
        b.box(0, -1.162, z, 3.28, 0.02, 0.012, "dim_teal")
    mark(b, -1.375, -1.188, 3, 0.161, "Neon cream", "Kiln")
    label(b, "K O M E", -0.413, -1.182, 3, 1.31, 0.224, "Neon cream")
    b.box(0.455, -1.172, 3, 0.018, 0.018, 0.276, "Paper lantern")
    label(b, "米 と 夜", 1.041, -1.183, 3.063, 0.822, 0.177, "Shoji")
    label(b, "N A M I     /     0 9", 1.041, -1.184, 2.89, 0.741, 0.053, "Apron light")
    for s in (-1, 1):
        lantern(b, 1.815 * s, -1.455, 1.918)
        b.box(1.277 * s, -0.714, 2.528, 1.15, 0.172, 0.056, "Shoji")
        b.light(1.253 * s, -0.624, 2.428, (1.02 * s, -0.49, 0.935), "sodium", 38, 1.148, 0.244)
    b.light(0, -1.42, 2.28, (0, -0.037, 1.227), "warm", 62, 2.903, 0.496)
    b.light(0, 0.486, 2.49, (0, -0.552, 1.161), "sodium", 43, 2.32, 0.346)
    b.light(0, -2.631, 3.217, (0, -1.415, 1.13), "cyan", 42, 3.201, 0.535)


def shelves(b):
    r = Random(719)
    for i in range(35):
        x = (i - 17) * 0.108
        b.box(x, 1.131, 1.334, 0.106, 0.064, 2.684, "Pine" if i % 4 else "Honey", 0.005)
    for x in [-1.23, 0, 1.23]:
        f = b.frame(x, 1.083, 1.93)
        for i in range(5):
            for j in range(3):
                f.box(
                    0.219 * (i - 2),
                    0,
                    0.353 * (j - 1),
                    0.209,
                    0.048,
                    0.336,
                    "Shoji" if x != 0 else "Night cotton",
                )
        for j in (-1, 1):
            f.box(0.581 * j, -0.025, 0, 0.058, 0.116, 1.227, "Soy")
    for z in (0.871, 1.406):
        b.box(0, 0.861, z, 3.712, 0.48, 0.048, "Honey", 0.016)
        b.box(0, 0.617, z - 0.029, 3.604, 0.028, 0.016, "dim_amber")
    b.box(0, 0.926, 0.43, 3.71, 0.308, 0.861, "Patina")
    for i in range(20):
        f = b.frame((i - 9.5) * 0.168, 0.853, 0.895)
        h = r.uniform(0.183, 0.322)
        mat = r.choice(["Seaweed", "Soy", "Ink", "Cinnabar"])
        lathe(
            f,
            0,
            0,
            0,
            [(0, 0.047), (0.009, 0.053), (h * 0.68, 0.052), (h * 0.76, 0.049), (h * 0.85, 0.021), (h, 0.021)],
            mat,
            16,
        )
        f.cylinder(0, 0, h, 0.026, 0.041, "Quay / bronze", 16)
        f.cylinder(0, 0, 0.091, 0.054, 0.092, r.choice(["Rice", "Stamp", "Cloud", "Earthenware"]), 16)
        label(f, "米", 0, -0.056, 0.092, 0.031, 0.038, "Ink")
    for x in (-1.531, -1.23, 1.39, 1.63):
        for i in range(6):
            lathe(
                b,
                x,
                0.82,
                1.43 + i * 0.032,
                [(0, 0.047), (0.012, 0.049), (0.035, 0.08), (0.075, 0.091)],
                "Earthenware" if i % 2 else "Cinnabar",
            )
    for i, (word, price) in enumerate(
        [("焼き鮭", "380"), ("梅干し", "280"), ("昆布", "320"), ("豚汁", "240"), ("緑茶", "150")]
    ):
        f = b.frame(-0.692 + i * 0.347, 0.641, 2.026, (-1) ** i * 0.049)
        for dx in (-0.107, 0.107):
            f.beam((dx, 0, 0.287), (0, 0, 0.517), 0.003, "Rice")
        f.box(0, 0, 0, 0.281, 0.029, 0.712, "Soy", 0.014)
        f.box(0, -0.019, 0, 0.254, 0.015, 0.682, "Menu paper")
        for k, char in enumerate(word):
            label(f, char, 0, -0.028, 0.231 - k * 0.16, 0.121, 0.127, "Ink")
        label(f, price, 0, -0.028, -0.268, 0.148, 0.064, "Stamp")
    for i in range(15):
        x = (i - 7) * 0.248
        b.beam((x, 0.445, 2.563), (x, 0.445, 2.455), 0.009, "Ink")
        b.cylinder(x, 0.445, 2.455, 0.035, 0.066, "Ink", 12)
        oval(b, x, 0.445, 2.409, 0.036, 0.036, 0.051, "Neon cream")
    # Exhaust hood, rice cooker and a stack of washed trays.
    b.box(-1.471, 0.49, 2.324, 0.793, 0.68, 0.193, "steel", 0.058)
    b.box(-1.471, 0.443, 2.215, 0.698, 0.497, 0.046, "gun")
    for i in range(12):
        b.box(-1.773 + i * 0.054, 0.443, 2.191, 0.021, 0.456, 0.009, "edge")
    for i in range(6):
        b.box(1.683, 0.088, 0.812 + i * 0.041, 0.383, 0.501, 0.034, "Earthenware", 0.044)
    b.box(1.44, 0.037, 0.391, 0.786, 0.941, 0.778, "Patina", 0.05)
    lathe(
        b,
        1.26,
        0.134,
        0.78,
        [(0, 0.187), (0.014, 0.212), (0.274, 0.22), (0.302, 0.217), (0.333, 0.184)],
        "Rice",
    )
    b.cylinder(1.26, 0.134, 1.084, 0.222, 0.018, "steel", 40)
    b.cylinder(1.26, 0.134, 1.136, 0.061, 0.039, "Ink", 32)


def bowl(b, x, y, z, tea=False):
    f = b.frame(x, y, z)
    r = 0.049 if tea else 0.089
    lathe(
        f,
        0,
        0,
        0,
        [(0, 0.59 * r), (0.012, 0.59 * r), (0.021, 0.78 * r), (0.065, r), (0.088, 1.024 * r)],
        "Earthenware" if tea else "Cinnabar",
    )
    f.arc(0, 0, 0.088, r, 0.007, 0.006, "Quay / bronze", n=36)
    f.cylinder(0, 0, 0.09, 0.972 * r, 0.005, "Tea" if tea else "Soup", 36)
    if not tea:
        for i in range(11):
            a = i * 2.4
            f.box(
                0.047 * cos(a),
                0.047 * sin(a),
                0.093,
                0.018,
                0.011,
                0.008,
                "Tea" if i % 3 else "Rice",
                0.002,
                a,
            )


def onigiri(f, x, y, z, angle=0):
    g = f.frame(x, y, z, angle)
    form(
        g,
        [
            (0, 0, 0, 0.048, 0.026),
            (0.014, 0, 0, 0.059, 0.031),
            (0.032, 0, 0, 0.055, 0.032),
            (0.087, 0, 0, 0.023, 0.029),
            (0.096, 0, 0, 0.012, 0.024),
        ],
        "Rice",
        19,
        0.018,
        0.61,
    )
    g.box(0, -0.001, 0.022, 0.049, 0.067, 0.048, "Seaweed", 0.004)
    oval(g, 0, 0, 0.095, 0.013, 0.016, 0.009, "Apricot")
    for i in range(9):
        oval(g, 0.027 * sin(i * 12), -0.032, 0.049 + 0.012 * cos(i * 4), 0.0012, 0.0011, 0.0025, "Soy")


def kitchen(b, snap):
    r = Random(330)
    b.box(0, -0.694, 0.523, 3.801, 0.491, 0.916, "Night cotton", 0.042)
    b.box(0, -0.699, 0.112, 3.867, 0.521, 0.127, "Ink", 0.054)
    for i in range(52):
        b.box((i - 25.5) * 0.071, -0.963, 0.537, 0.046, 0.044, 0.784, "Pine" if i % 3 else "Honey", 0.007)
    b.box(0, -0.983, 0.845, 3.777, 0.042, 0.021, "Shoji")
    for i in range(3):
        b.box(0, -0.923 + i * 0.219, 1.008, 3.948, 0.217, 0.073, "Honey", 0.024)
    b.box(0, -1.028, 1.006, 3.911, 0.024, 0.017, "Quay / bronze")
    for x in (-1.7, 0, 1.704):
        b.beam((x, -0.952, 0.208), (x, -1.152, 0.208), 0.026, "steel", 12)
    b.beam((-1.802, -1.155, 0.208), (1.802, -1.155, 0.208), 0.021, "Quay / bronze", 20)
    for i, x in enumerate((-1.27, -0.46)):
        f = b.frame(x, -1.3)
        for a in [0, pi / 2, pi, 3 * pi / 2]:
            g = f.frame(a=a + 0.51)
            g.beam((0.162, 0, 0.011), (0.107, 0, 0.673), 0.024, "Quay / bronze", 12)
            g.cylinder(0.161, 0, 0.025, 0.029, 0.05, "rubber", 12)
        f.arc(0, 0, 0.261, 0.143, 0.033, 0.024, "steel", n=34)
        f.cylinder(0, 0, 0.661, 0.189, 0.041, "Pine", 36)
        lathe(
            f,
            0,
            0,
            0.676,
            [(0, 0.185), (0.023, 0.193), (0.051, 0.183), (0.057, 0.152)],
            "Cinnabar" if i else "Lake",
        )
        b.box(x, -0.836, 1.056, 0.462, 0.326, 0.023, "Soy", 0.031)
        b.box(x, -0.836, 1.068, 0.439, 0.299, 0.008, "Earthenware", 0.026)
        bowl(b, x - 0.075, -0.876, 1.073)
        onigiri(b, x + 0.098, -0.829, 1.073, 0.131)
        for k in range(2):
            b.beam(
                (x - 0.17, -0.715 - k * 0.017, 1.076), (x + 0.057, -0.721 - k * 0.018, 1.076), 0.004, "Pine"
            )
    # Covered stockpot and charcoal grate.
    b.box(-1.524, -0.207, 0.449, 0.633, 0.523, 0.887, "gun", 0.041)
    lathe(b, -1.518, -0.207, 0.892, [(0, 0.182), (0.05, 0.227), (0.276, 0.226), (0.29, 0.247)], "steel")
    b.cylinder(-1.518, -0.207, 1.188, 0.239, 0.019, "Honey", 40)
    b.box(-1.518, -0.207, 1.218, 0.164, 0.051, 0.051, "Pine", 0.011)
    b.box(-0.636, -0.485, 1.097, 0.819, 0.384, 0.092, "Ink", 0.042)
    for j in range(65):
        b.box(
            -0.637 + r.uniform(-0.36, 0.36),
            -0.485 + r.uniform(-0.132, 0.132),
            1.142,
            0.052,
            0.036,
            0.024,
            r.choice(["Kiln", "Ink", "Cinnabar"]),
            0.009,
            r.random(),
        )
    for j in range(22):
        x = -1.031 + 0.037 * j
        b.beam((x, -0.681, 1.161), (x, -0.305, 1.161), 0.006, "steel", 8)
    for j in range(5):
        onigiri(b, -0.957 + 0.154 * j, -0.509, 1.168, r.uniform(-0.25, 0.25))
    for x in (-1.681, -0.881, 0.02, 1.664):
        f = b.frame(x, -0.728, 1.045)
        f.cylinder(0, 0, 0.065, 0.04, 0.13, "Soy", 16)
        f.cylinder(0, 0, 0.136, 0.043, 0.02, "Cinnabar", 16)
        f.cylinder(0, 0, 0.161, 0.015, 0.031, "Ink")
        f.cylinder(0.088, 0, 0.069, 0.035, 0.138, "Earthenware", 20)
        for i in range(13):
            f.beam(
                (0.088 + 0.021 * sin(i * 4), 0.021 * cos(i * 4), 0.008),
                (0.088 + r.uniform(-0.052, 0.052), r.uniform(-0.05, 0.05), 0.262 + r.uniform(-0.024, 0.021)),
                0.0037,
                "Honey",
            )
    # Portion box between two pairs of hands, seal and the order slip from this service.
    ticket = f"{snap['order']['number']:02d}"
    p = b.frame(0.55, -0.712, 1.049, 0.026)
    p.box(0, 0, 0.058, 0.293, 0.194, 0.115, "Pine", 0.017)
    p.box(0, 0, 0.119, 0.305, 0.204, 0.028, "Rice", 0.019)
    p.box(0, 0, 0.069, 0.093, 0.209, 0.14, "Cinnabar")
    p.box(0.039, -0.107, 0.077, 0.086, 0.004, 0.093, "Rice")
    label(p, ticket, 0.039, -0.11, 0.077, 0.061, 0.047, "Ink")
    seal = p.frame(0.148, 0, 0.072, pi / 2)
    seal.box(0, 0, 0, 0.082, 0.004, 0.083, "Rice")
    label(seal, ticket, 0, -0.003, 0, 0.058, 0.038, "Stamp")
    for x in (-0.111, 0.111):
        p.box(x, 0, 0.07, 0.004, 0.208, 0.139, "Cloud")
    # A numbered ticket display faces the line.
    t = b.frame(1.45, -0.933, 1.045, 0.118)
    t.box(0, 0, 0.019, 0.245, 0.187, 0.038, "Ink", 0.022)
    t.cylinder(0, 0, 0.062, 0.024, 0.084, "steel", 16)
    t = t.frame(z=-0.095)
    t.box(0, 0, 0.289, 0.451, 0.067, 0.29, "Quay / bronze", 0.03)
    t.box(0, -0.038, 0.288, 0.432, 0.019, 0.268, "Ink", 0.008)
    label(t, "PICK UP", -0.099, -0.049, 0.341, 0.184, 0.043, "Apron light")
    label(t, "お渡し", -0.098, -0.049, 0.252, 0.152, 0.058, "Menu paper")
    label(t, ticket, 0.107, -0.049, 0.289, 0.143, 0.144, "Ticket light")
    for i in range(4):
        t.box(-0.055 + i * 0.041, -0.05, 0.184, 0.034, 0.004, 0.007, "Paper lantern")
    # Till roll, a pen and open condiment tin.
    for j in range(3):
        b.box(1.185, -0.44, 1.083 + j * 0.069, 0.282, 0.183, 0.064, "Rice", 0.012)
        b.box(1.185, -0.44, 1.084 + j * 0.069, 0.066, 0.184, 0.067, "Patina")
    for i in range(11):
        b.box(0.909, -0.887, 1.048 + 0.003 * i, 0.117, 0.153, 0.003, "Cloud", 0, r.uniform(-0.06, 0.06))
    b.beam((0.847, -0.964, 1.089), (0.956, -0.86, 1.089), 0.007, "Ink")
    b.light(0.55, -0.732, 1.97, (0.55, -0.725, 1.116), "warm", 5, 0.414)


def stall(snap):
    for name, draw in (
        ("Canopy and lanterns", awning),
        ("Stock and menu", shelves),
        ("Supper counter", lambda b: kitchen(b, snap)),
    ):
        b = mesh("Kome   /   " + name, STALL, snap["origin"], -pi / 2)
        draw(b)
        finish(b)
