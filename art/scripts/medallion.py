"""Ritual medallions and milestone sigils.

usage: Blender -b -P medallion.py -- <symbol|sigil-NAME> [px_per_unit] [samples] [normals]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403
from symbols import SYMBOLS  # noqa: E402

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts", "Cormorant-Bold.ttf")
SIGILS = {  # numeral or symbol, enamel
    "week": ("VII", COURT["enamel"]), "month": ("XXX", COURT["enamel2"]),
    "hundred": ("C", (0.012, 0.018, 0.060)), "year": ("CCCLXV", (0.010, 0.010, 0.012)),
    "perfect": ("star", COURT["enamel"]), "lunar": ("moon", (0.010, 0.016, 0.050)),
    "return": ("flame", (0.050, 0.012, 0.004)),
}


def rim(g, e, c=(0, 0)):
    for i in range(16):
        t = TAU * i / 16
        big = i % 4 == 0
        leaflet(g, (0.80 * math.cos(t), 0.80 * math.sin(t)), t, 0.30 if big else 0.19, 0.20 if big else 0.17,
                z=0.0, h=0.05, arch=0.03, tip=0.62)
    lathe(g, c, [(0.66, 0.0), (0.665, 0.085), (0.69, 0.115), (0.715, 0.095), (0.73, 0.05), (0.80, 0.045),
                 (0.825, 0.075), (0.85, 0.10), (0.885, 0.09), (0.905, 0.04), (0.91, -0.05)])
    bead_ring(g, c, 0.765, 0.027, 56, 0.062)
    ring(g, c, 0.63, 0.011, 0.02)


def laurel(g, e, c=(0, 0)):
    lathe(g, c, [(0.60, 0.0), (0.605, 0.07), (0.625, 0.095), (0.65, 0.07), (0.66, -0.03)])
    for sg in (-1, 1):
        for i in range(15):
            a = -math.pi / 2 + sg * (0.16 + i * 0.188)
            p = (0.80 * math.cos(a), 0.80 * math.sin(a))
            for q in (-1, 1):
                leaflet(g, p, a + sg * math.pi / 2 + q * 0.52, 0.215, 0.095, bend=-q * 0.4, z=0.03, h=0.045, arch=0.035,
                        tip=0.65, groove=0.5)
            if i % 3 == 1:
                ball(g, (0.91 * math.cos(a), 0.91 * math.sin(a)), 0.026, 0.06)
        t = np.linspace(-math.pi / 2, -math.pi / 2 + sg * 2.85, 70)
        tube(g, np.column_stack([0.80 * np.cos(t), 0.80 * np.sin(t)]), 0.016, 0.06)
    ball(g, (0, -0.80), 0.075, 0.09)
    leaflet(g, (0, 0.72), math.pi / 2, 0.32, 0.17, z=0.08, h=0.07, tip=0.5)


def field(e):
    lathe(e, (0, 0), [(0.0, 0.015), (0.5, 0.012), (0.68, 0.0)])
    for i in range(72):
        t = TAU * i / 72
        leaflet(e, (0.27 * math.cos(t), 0.27 * math.sin(t)), t, 0.35, 0.026, z=0.008, h=0.007, arch=0.0,
                groove=0, nu=14, nv=7)


def numeral(text, metal):
    cu = bpy.data.curves.new("numeral", "FONT")
    cu.body = text
    cu.font = bpy.data.fonts.load(FONT)
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = 0.022, 0.014, 3
    cu.resolution_u = 24
    ob = bpy.data.objects.new("numeral", cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(metal)
    bpy.context.view_layer.update()
    k = min(0.92 / ob.dimensions.x, 0.46 / ob.dimensions.y)
    ob.scale = (k, k, 1.6)
    ob.location = (0, 0, 0.06)
    bpy.context.view_layer.update()
    lo = [min((ob.matrix_world @ mathutils.Vector(v))[i] for v in ob.bound_box) for i in range(2)]
    hi = [max((ob.matrix_world @ mathutils.Vector(v))[i] for v in ob.bound_box) for i in range(2)]
    ob.location.x -= (lo[0] + hi[0]) / 2
    ob.location.y -= (lo[1] + hi[1]) / 2


def main():
    a = script_args()
    name = a[0]
    ppu = float(a[1]) if len(a) > 1 else 300
    reset(int(a[2]) if len(a) > 2 else 48)
    g, e, r = Sculpt(), Sculpt(), Sculpt()
    metal = gold()
    field(e)
    colour = COURT["enamel"]
    if name.startswith("sigil-"):
        what, colour = SIGILS[name[6:]]
        laurel(g, e)
        if what in SYMBOLS:
            SYMBOLS[what](g, e, r)
        else:
            numeral(what, metal)
            for sg in (-1, 1):
                leaflet(g, (0, sg * 0.36), 0, 0.26, 0.05, z=0.03, h=0.03)
                leaflet(g, (0, sg * 0.36), math.pi, 0.26, 0.05, z=0.03, h=0.03)
                ball(r, (0, sg * 0.36), 0.030, 0.06)
    else:
        rim(g, e)
        k = np.diag([1.16, 1.16, 1.1])  # fill the field, so it still reads at 52 px
        parts = Sculpt(), Sculpt(), Sculpt()
        SYMBOLS[name](*parts)
        for whole, part in zip((g, e, r), parts):
            if part.n:
                whole.merge(part, k)
            if hasattr(part, "facets"):
                whole.facets = Sculpt()
                whole.facets.merge(part.facets, k)
    g.emit("gold", metal)
    e.emit("enamel", enamel(colour=colour))
    if r.n:
        r.emit("gem", gem())
    if hasattr(r, "facets"):
        r.facets.emit("facets", gem("cut", COURT["cut"], 0.32), smooth=False)
    camera(0, 0, 2.3, 2.3, ppu)
    out = name if name.startswith("sigil-") else f"medallion-{name}"
    render(f"{out}.png")
    if "normals" in a:
        render_normals(f"{out}.n.png")


import mathutils  # noqa: E402

main()
