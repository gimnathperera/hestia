"""Single props. usage: Blender -b -P objects.py -- <name> [px_per_unit] [samples]

seal, seal-plus      wax seals
flask, flask-stopper mount and stopper of the elixir
candle-1..3          altar candles
moon                 full disc, evenly lit
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403
from symbols import lily  # noqa: E402
from foliage import antique, frond, spine  # noqa: E402


def seal(plus):
    w = Sculpt()
    b = np.linspace(0, TAU, 220, endpoint=False)
    edge = 0.90 + 0.030 * np.sin(3 * b + 0.6) + 0.024 * np.sin(5 * b + 2.1) + 0.016 * np.sin(8 * b + 1) + 0.010 * np.sin(13 * b)
    drip = 0.07 * np.exp(-((b - 5.1) / 0.16) ** 2) + 0.05 * np.exp(-((b - 2.4) / 0.13) ** 2)
    prof = [(0.0, 0.05), (0.40, 0.05), (0.60, 0.05), (0.635, 0.07), (0.66, 0.15), (0.70, 0.195), (0.77, 0.205), (0.85, 0.18),
            (0.92, 0.13), (0.97, 0.07), (1.0, 0.0), (1.0, -0.05)]
    rows = []
    for f, z in prof:
        k = np.clip((f - 0.62) / 0.38, 0, 1)
        R = f * ((1 - k) + k * (edge + drip))
        rows.append(np.column_stack([R * np.cos(b), R * np.sin(b), np.full(220, z) + 0.012 * k * np.sin(4 * b + 1)]))
    w.grid(np.stack(rows), close_v=True)
    ring(w, (0, 0), 0.555, 0.014, 0.055)
    if plus:
        for a in range(4):
            leaflet(w, (0, 0), a * math.pi / 2, 0.46, 0.15, z=0.045, h=0.10, arch=0.0, tip=0.42, blunt=0.5, groove=0)
        ball(w, (0, 0), 0.10, 0.09, flat=0.8)
    else:
        lily(w, w, w)
    w.emit("wax", wax())
    camera(0, 0, 2.1, 2.1, PPU)


GLASS, NECK, LIP = 0.80, 0.175, 1.20  # belly radius, half the neck, mouth height: src/scene/elixir.ts draws the glass to match


def vine(s, sg):
    """Two thorned briars twined up the belly, from stand to collar."""
    t = np.linspace(0, 1, 300)
    a = -1.16 + 2.44 * t
    for strand in (0, 1):
        w = t * 11 * math.pi + strand * math.pi
        R = GLASS + 0.052 + 0.021 * np.sin(w)
        P = np.column_stack([sg * R * np.cos(a), R * np.sin(a)])
        tube(s, P, (0.027 if strand else 0.021) * (1 - 0.35 * t), 0.08 + 0.028 * np.cos(w), seg=18)
        for i, f in enumerate(np.linspace(0.06 + 0.03 * strand, 0.94, 11)):  # thorns
            k = int(f * 299)
            out = math.atan2(P[k, 1], P[k, 0]) + sg * (0.75 if i % 2 else -0.45)
            leaflet(s, P[k], out, 0.120 - 0.03 * f, 0.044, bend=sg * 0.55, z=0.07, h=0.035, arch=0.01, tip=0.26, groove=0)
    P = np.column_stack([sg * (GLASS + 0.06) * np.cos(a), (GLASS + 0.06) * np.sin(a)])
    for i, f in enumerate((0.17, 0.335, 0.50, 0.665, 0.82)):  # leaves
        k = int(f * 299)
        out = math.atan2(P[k, 1], P[k, 0])
        frond(s, spine(P[k], out + sg * (0.80 if i % 2 else 0.30), 0.33 - 0.018 * i, bend=sg * 0.3, hook=sg * 1.9, p=3), 0.185, left=(3, 0.9), right=(3, 0.9), z=0.09, h=0.036, rise=0.03, reach=0.48, knob=0.8)


def flask():
    """Mount for the elixir. The belly and neck are left open: glass and liquid are drawn live behind it."""
    g, r, z = Sculpt(), Sculpt(), Sculpt()
    for sg in (-1, 1):
        vine(g, sg)
        for a, L, w, b in ((-0.80, 0.64, 0.135, 0.85), (-1.08, 0.46, 0.120, 0.80), (-1.34, 0.30, 0.100, 0.45)):  # claws from the stand close on the glass
            th = a if sg > 0 else math.pi - a
            leaflet(g, (0.88 * math.cos(th), 0.88 * math.sin(th)), (UP_ - 0.05) if sg > 0 else (UP_ + 0.05), L, w, bend=sg * b, z=0.12, h=0.075, arch=0.06, tip=0.40, groove=0.40)
        # feet
        frond(g, spine((sg * 0.16, -1.02), -0.50 if sg > 0 else math.pi + 0.50, 0.62, bend=sg * 0.25, hook=sg * 3.2, p=3.4), 0.26, left=(4, 0.9 if sg > 0 else 0.5), right=(4, 0.5 if sg > 0 else 0.9), z=0.08, h=0.06, rise=0.04, reach=0.46)
        frond(g, spine((sg * 0.10, 0.80), 0.35 if sg > 0 else math.pi - 0.35, 0.40, bend=-sg * 0.35, hook=-sg * 2.8, p=3.2), 0.19, left=(4, 0.9), right=(3, 0.6), z=0.12, h=0.045, rise=0.03, reach=0.46)
    # stand, collar and lip are turned metal
    turned(g, [(0.0, -1.16), (0.30, -1.16), (0.31, -1.12), (0.20, -1.07), (0.10, -1.02), (0.12, -0.97), (0.22, -0.92), (0.40, -0.86), (0.44, -0.80), (0.425, -0.765), (0.36, -0.79), (0.0, -0.86)], depth=0.55, z=0.05)
    turned(g, [(0.17, 0.735), (0.262, 0.745), (0.275, 0.775), (0.235, 0.80), (0.215, 0.835), (0.235, 0.86), (0.232, 0.885), (0.17, 0.89)], depth=0.6, z=0.06)
    turned(g, [(0.17, LIP - 0.075), (0.215, LIP - 0.07), (0.235, LIP - 0.045), (0.262, LIP - 0.02), (0.268, LIP + 0.008), (0.245, LIP + 0.03), (0.17, LIP + 0.02)], depth=0.6, z=0.06)
    for i in range(-3, 4):
        x = i * 0.062
        ball(g, (x, 0.818), 0.021, 0.06 + 0.13 * math.sqrt(max(0, 1 - (x / 0.24) ** 2)), nu=9, nv=14)
    for x, y, q in ((0, -0.90, 0.062), (0, 0.775, 0.0)):
        if q:
            ring(g, (x, y), q + 0.014, 0.015, 0.31, n=50)
            ball(r, (x, y), q, 0.29, flat=0.7, nu=20, nv=32)
    for sg in (-1, 1):
        leaflet(g, (sg * 0.10, -0.90), 0 if sg > 0 else math.pi, 0.25, 0.09, bend=sg * 0.5, z=0.24, h=0.035, arch=0.02, flutes=3, blunt=0.7)
    g.emit("gold", antique(scale=0.55))
    r.emit("gem", gem())
    camera(0, FRAME[1], FRAME[2], FRAME[3], PPU)


def stopper():
    """Lifts out and rattles when the elixir boils, so it is drawn apart."""
    g, r = Sculpt(), Sculpt()
    turned(g, [(0.0, LIP - 0.10), (0.125, LIP - 0.10), (0.150, LIP + 0.02), (0.205, LIP + 0.035), (0.215, LIP + 0.065), (0.150, LIP + 0.085), (0.085, LIP + 0.115), (0.075, LIP + 0.145), (0.0, LIP + 0.15)], depth=0.6, z=0.05)
    c = (0, LIP + 0.30)
    for i in range(6):
        a = UP_ + (i - 2.5) * 0.50
        leaflet(g, (0.10 * math.cos(a), LIP + 0.17 + 0.05 * math.sin(a)), a, 0.235, 0.105, bend=(2.5 - i) * -0.12, z=0.05, h=0.04, arch=0.03, blunt=0.65, flutes=3)
    ball(r, c, 0.112, 0.13, flat=0.85, nu=24, nv=40)
    ring(g, c, 0.120, 0.015, 0.13, n=60)
    for i in range(4):  # prongs
        a = math.pi / 4 + i * math.pi / 2
        leaflet(g, (c[0] + 0.140 * math.cos(a), c[1] + 0.140 * math.sin(a)), a + math.pi, 0.085, 0.040, z=0.20, h=0.03, arch=0.03, groove=0)
    leaflet(g, (0, LIP + 0.405), UP_, 0.215, 0.085, z=0.10, h=0.05, tip=0.42)
    g.emit("gold", antique(scale=0.55))
    r.emit("gem", gem(glow=0.45))
    camera(0, FRAME[1], FRAME[2], FRAME[3], PPU)


UP_ = math.pi / 2
FRAME = (0, 0.24, 2.40, 3.20)  # centre and size of the picture, shared by mount and stopper


def candle(k):
    g, w, d = Sculpt(), Sculpt(), Sculpt()
    top = (0.55, 0.85, 1.12)[k - 1]
    turned(g, [(0.0, -1.0), (0.30, -1.0), (0.31, -0.96), (0.27, -0.92), (0.16, -0.88), (0.07, -0.80), (0.055, -0.70), (0.10, -0.65),
               (0.105, -0.61), (0.055, -0.56), (0.07, -0.50), (0.20, -0.44), (0.27, -0.40), (0.275, -0.37), (0.24, -0.35), (0.0, -0.34)])
    for i in range(-1, 2):
        leaflet(g, (i * 0.05, -0.55), math.pi / 2 - i * 0.7, 0.17, 0.10, z=0.08 + 0.02 * (i == 0), h=0.04, blunt=0.65, flutes=4, nv=29)
    y0, y1 = -0.35, -0.35 + top
    h = np.linspace(0, 1, 30)
    prof = [(0.0, y0)] + [(0.135 - 0.006 * math.sin(7 * q), y0 + (y1 - y0) * q) for q in h] + [(0.125, y1 + 0.012), (0.09, y1 - 0.015), (0.0, y1 - 0.03)]
    turned(w, prof, depth=1.0)
    for x, L in ((-0.075, 0.24), (0.06, 0.36), (0.105, 0.16)):
        z = math.sqrt(max(0, 0.137 ** 2 - x ** 2))
        tube(w, [(x, y1, z), (x, y1 - L * 0.6, z), (x, y1 - L, z)], [0.022, 0.017, 0.024], squash=0.6)
        ball(w, (x, y1 - L), 0.027, z, flat=0.6)
    tube(d, [(0, y1 - 0.03), (0.004, y1 + 0.075)], [0.011, 0.008], 0.02)
    g.emit("gold", gold())
    w.emit("wax", tallow())
    d.emit("wick", enamel("wick", (0.01, 0.006, 0.005)))
    camera(0, 0, 0.90, 2.1, PPU)


def moon():
    s = Sculpt()
    ball(s, (0, 0), 1.0, 0, nu=200, nv=400)
    ob = s.emit("moon", None)
    m = bpy.data.materials.new("regolith")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    pos = N.new("ShaderNodeNewGeometry")

    def noise(scale, detail, dist=0.0):
        n = N.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, detail
        n.inputs["Distortion"].default_value = dist
        L.new(pos.outputs["Position"], n.inputs["Vector"])
        return n.outputs["Fac"]

    def math_(op, a, b):
        n = N.new("ShaderNodeMath")
        n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                L.new(v, n.inputs[i])
        return n.outputs[0]

    def ramp(v, stops):
        n = N.new("ShaderNodeValToRGB")
        while len(n.color_ramp.elements) < len(stops):
            n.color_ramp.elements.new(0.5)
        for el, (p, c) in zip(n.color_ramp.elements, stops):
            el.position, el.color = p, (c, c, c, 1)
        L.new(v, n.inputs["Fac"])
        return n.outputs["Color"]

    maria = ramp(noise(1.5, 6, 0.6), [(0.40, 0.36), (0.56, 0.86)])
    grain = ramp(noise(9, 8), [(0.30, 0.72), (0.70, 1.0)])
    tone = math_("MULTIPLY", maria, grain)
    rims = None
    for sc, w in ((4.2, 0.20), (8.5, 0.16), (17.0, 0.12)):
        v = N.new("ShaderNodeTexVoronoi")
        v.inputs["Scale"].default_value = sc
        L.new(pos.outputs["Position"], v.inputs["Vector"])
        c = ramp(v.outputs["Distance"], [(0.0, 0.40), (0.17, 0.44), (0.24, 0.95), (0.33, 0.5), (1.0, 0.5)])
        c = math_("MULTIPLY", math_("SUBTRACT", c, 0.5), w * 2)
        rims = c if rims is None else math_("ADD", rims, c)
    tone = math_("ADD", tone, rims)
    limb = N.new("ShaderNodeLayerWeight")
    limb.inputs["Blend"].default_value = 0.35
    tone = math_("MULTIPLY", tone, math_("SUBTRACT", 1.0, math_("MULTIPLY", limb.outputs["Facing"], 0.55)))
    mix = N.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (0.05, 0.026, 0.018, 1)
    mix.inputs["B"].default_value = (0.96, 0.82, 0.62, 1)
    L.new(tone, mix.inputs["Factor"])
    e = N.new("ShaderNodeEmission")
    e.inputs["Strength"].default_value = 0.95
    L.new(mix.outputs["Result"], e.inputs["Color"])
    o = N.new("ShaderNodeOutputMaterial")
    L.new(e.outputs[0], o.inputs["Surface"])
    ob.data.materials.clear()
    ob.data.materials.append(m)
    camera(0, 0, 2.04, 2.04, PPU)


a = script_args()
PPU = float(a[1]) if len(a) > 1 else 200
reset(int(a[2]) if len(a) > 2 else 32)
{"seal": lambda: seal(False), "seal-plus": lambda: seal(True),
 "flask": flask, "flask-stopper": stopper, "candle-1": lambda: candle(1), "candle-2": lambda: candle(2), "candle-3": lambda: candle(3), "moon": moon}[a[0]]()
render(f"{a[0]}.png")
