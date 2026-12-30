"""The Hestia emblem: a hearth flame burning inside a pointed cathedral arch.

usage: Blender -b -P brand.py -- <emblem|seal|icon> [px_per_unit] [samples]
emblem  gold arch, coloured glass, living flame
seal    the mark pressed into wax, broken at the first launch
icon    the mark without fine detail, for home screens
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403
from foliage import *  # noqa: E402,F403

UP = math.pi / 2


def pointed(half, foot, spring, top, n=60):
    """Outline of a pointed arch, anticlockwise from its left foot. Each side is one arc whose centre lies on the spring line."""
    rise = top - spring
    R = (half ** 2 + rise ** 2) / (2 * half)          # the arc meets its upright without a kink
    end = math.atan2(rise, R - half)
    a = np.linspace(0, end, n)
    right = np.column_stack([half - R + R * np.cos(a), spring + R * np.sin(a)])
    left = right[::-1] * [-1, 1]
    side = np.linspace(foot, spring, 20)[:-1]
    base = np.linspace(-half, half, 24)[1:-1]
    return np.vstack([np.column_stack([base, np.full(len(base), foot)]), np.column_stack([np.full(len(side), half), side]), right, left[1:],
                      np.column_stack([np.full(len(side), -half), side[::-1]])])


def lick(s, pts, width, z, h, flutes=3, groove=0.34, swell=0.34):
    """One tongue of fire: a smooth path that swells low down and draws out to a point."""
    P = np.asarray(pts, float)
    t = np.linspace(0, 1, 90)
    k = len(P) - 1
    B = sum(math.comb(k, i) * (1 - t)[:, None] ** (k - i) * t[:, None] ** i * P[i] for i in range(k + 1))
    env = np.where(t < swell, np.sin(np.pi / 2 * (0.24 + 0.76 * t / swell)), np.cos(np.pi / 2 * ((t - swell) / (1 - swell))) ** 0.92)
    blade(s, B, width * np.maximum(env, 0.010), np.full(90, z), h * (0.25 + 0.75 * env), flutes=flutes, groove=groove, nv=41)


def flame(s, core, z=0.10):
    for sg, pts, w, dz in (
        (1, [(0.05, -0.50), (0.42, -0.42), (0.42, -0.10), (0.17, 0.08), (0.36, 0.40)], 0.135, 0.00),
        (-1, [(0.05, -0.50), (0.46, -0.44), (0.40, -0.06), (0.18, 0.02), (0.30, 0.24)], 0.130, 0.01),
    ):
        lick(s, np.array(pts) * [sg, 1], w, z + dz, 0.075)
    lick(s, [(0.0, -0.54), (-0.36, -0.30), (-0.16, 0.10), (0.26, 0.30), (0.03, 0.86)], 0.205, z + 0.045, 0.115, flutes=4)
    lick(core, [(0.0, -0.46), (-0.17, -0.32), (-0.05, -0.12), (0.10, 0.00), (0.00, 0.24)], 0.088, z + 0.135, 0.075, flutes=1, groove=0.0)


def bowl(s):
    """The hearth: a shallow fluted brazier on a short foot."""
    turned(s, [(0.0, -0.98), (0.27, -0.98), (0.275, -0.945), (0.17, -0.90), (0.075, -0.855), (0.07, -0.82), (0.115, -0.795), (0.10, -0.77), (0.23, -0.72),
               (0.40, -0.635), (0.46, -0.555), (0.475, -0.525), (0.50, -0.515), (0.50, -0.480), (0.455, -0.475), (0.42, -0.50), (0.0, -0.52)], depth=0.42, z=0.06)
    for i in range(-3, 4):
        x = i * 0.105
        leaflet(s, (x * 0.42, -0.755), -UP + UP * 2 - i * 0.24, 0.20, 0.085, z=0.17 - 0.016 * abs(i), h=0.035, arch=0.03, blunt=0.6, flutes=2, tip=0.7)


def emblem():
    g, d, gem_, glass, seeds, rail = Sculpt(), Sculpt(), Sculpt(), Sculpt(), Sculpt(), Sculpt()
    half, foot, spring, top = 0.86, -1.10, 0.02, 1.36
    o = pointed(half, foot, spring, top)
    ground(d, o * 1.02, -0.09)
    c = np.array([0, -0.10])
    # glass burns behind the flame, cut into rays by lead lines
    n, rays = len(o), 14
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([o, o[:1]]), axis=0), axis=1))])
    closed = np.vstack([o, o[:1]])
    for i in range(rays):
        f = np.linspace(i / rays + 0.004, (i + 1) / rays - 0.004, 26) * s[-1]
        edge = np.column_stack([np.interp(f, s, closed[:, k]) for k in (0, 1)])
        rows = [np.column_stack([c + (edge - c) * q, np.full(26, -0.03 + 0.02 * math.sin(math.pi * q))]) for q in np.linspace(0.02, 0.955, 14)]
        glass.grid(np.stack(rows))
        p = np.array([np.interp(f[0], s, closed[:, k]) for k in (0, 1)])
        tube(g, np.linspace(c + (p - c) * 0.04, c + (p - c) * 0.97, 30), 0.0105, 0.0)
    # mouldings: a round bar, a beaded cove, a sharp inner fillet
    for grow, r, z in ((1.0, 0.050, 0.05), (1.165, 0.034, 0.03), (0.925, 0.015, 0.03)):
        q = pointed(half * grow, foot - (grow - 1) * 0.92, spring, top + (grow - 1) * 1.32)
        tube(rail, q, r, z, close=True, squash=1.2)
    mid = pointed(half * 1.085, foot - 0.078, spring, top + 0.112)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([mid, mid[:1]]), axis=0), axis=1))])
    m2 = np.vstack([mid, mid[:1]])
    for f in np.linspace(0, L[-1], 74, endpoint=False):
        ball(rail, [np.interp(f, L, m2[:, k]) for k in (0, 1)], 0.027, 0.045, nu=9, nv=14)
    # crockets climb the outside of the arch, as on a cathedral gable
    side = Sculpt()
    outer = pointed(half * 1.20, foot, spring, top + 0.27)
    right = outer[(outer[:, 0] > 0.02) & (outer[:, 1] >= spring - 0.03)]
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(right, axis=0), axis=1))])
    for i, f in enumerate(np.linspace(0.02, 0.83, 5)):
        p = np.array([np.interp(f * run[-1], run, right[:, k]) for k in (0, 1)])
        q = np.array([np.interp((f + 0.02) * run[-1], run, right[:, k]) for k in (0, 1)])
        a = math.atan2(*(q - p)[::-1])
        frond(side, spine(p - [0.02, 0.03], a - 0.62, 0.34 - 0.012 * i, bend=0.35, hook=-3.4, p=3), 0.20, left=(3, 0.6), right=(4, 0.95), z=0.05, h=0.045, rise=0.05, end=0.92, reach=0.46, knob=1.1)
    # corner leaves and a flower at each foot
    frond(side, spine((0.96, -1.13), 0.30, 0.52, bend=0.55, hook=3.0, p=3.2), 0.27, left=(3, 0.6), right=(4, 0.95), z=0.06, h=0.055, rise=0.05, reach=0.46)
    frond(side, spine((0.98, -1.06), 1.02, 0.60, bend=-0.10, hook=-2.6, p=3.2), 0.24, left=(3, 0.6), right=(4, 0.95), z=0.05, h=0.050, rise=0.05, reach=0.46)
    frond(side, spine((0.86, -1.20), -0.45, 0.42, bend=-0.25, hook=-2.9, p=3), 0.22, left=(4, 0.9), right=(3, 0.6), z=0.05, h=0.045, reach=0.46)
    frond(side, bow((0.70, -1.21), math.pi - 0.05, [(0.34, 0.12), (0.14, -0.4), (0.12, -2.8)]), 0.17, left=(3, 0.7), right=(4, 0.9), z=0.05, h=0.040, reach=0.46)
    fs = Sculpt()
    flower(side, fs, (0.95, -1.13), 0.170, z=0.16, turn=0.3, h=0.050)
    for sg in (-1, 1):
        M = np.diag([sg, 1, 1]).astype(float)
        g.merge(side, M)
        seeds.merge(fs, M)
    # finial
    y = top + 0.27
    for sg in (-1, 1):
        frond(g, spine((sg * 0.03, y - 0.02), UP - sg * 0.86, 0.40, bend=-sg * 0.1, hook=-sg * 2.6, p=3), 0.21, left=(4, 0.9), right=(4, 0.9), z=0.08, h=0.05, rise=0.03, reach=0.48)
    frond(g, spine((0, y - 0.04), UP, 0.60), 0.30, left=(4, 0.95), right=(4, 0.95), z=0.14, h=0.06, end=0.86, reach=0.5, curl=0.05, knob=0, peak=True)
    ring(g, (0, y - 0.03), 0.088, 0.020, 0.19, n=60)
    ball(gem_, (0, y - 0.03), 0.080, 0.17, flat=0.8, nu=20, nv=32)
    ball(g, (0, -1.19), 0.062, 0.10, flat=0.9, nu=20, nv=32)
    fire, core = Sculpt(), Sculpt()
    flame(fire, core)
    k = np.diag([1.16, 1.16, 1.0])
    f2, c2 = Sculpt(), Sculpt()
    f2.merge(fire, k, (0, 0.06, 0.06))
    c2.merge(core, k, (0, 0.06, 0.06))
    bowl(g)
    return g, d, gem_, glass, seeds, rail, f2, c2


def impression():
    """The wax itself: an uneven rim round a flat field that carries arch and flame."""
    w = Sculpt()
    b = np.linspace(0, TAU, 220, endpoint=False)
    edge = 0.90 + 0.028 * np.sin(3 * b + 2.2) + 0.024 * np.sin(5 * b + 0.4) + 0.014 * np.sin(9 * b + 1) + 0.010 * np.sin(13 * b)
    drip = 0.07 * np.exp(-((b - 4.2) / 0.16) ** 2) + 0.05 * np.exp(-((b - 0.6) / 0.13) ** 2)
    rows = []
    for f, z in [(0.0, 0.05), (0.40, 0.05), (0.66, 0.05), (0.695, 0.07), (0.72, 0.15), (0.76, 0.195), (0.82, 0.205), (0.88, 0.18), (0.94, 0.12), (0.98, 0.06), (1.0, 0.0), (1.0, -0.05)]:
        k = np.clip((f - 0.68) / 0.32, 0, 1)
        R = f * ((1 - k) + k * (edge + drip))
        rows.append(np.column_stack([R * np.cos(b), R * np.sin(b), np.full(220, z) + 0.012 * k * np.sin(4 * b + 1)]))
    w.grid(np.stack(rows), close_v=True)
    ring(w, (0, 0), 0.625, 0.012, 0.055)
    tube(w, pointed(0.345, -0.43, 0.0, 0.545), 0.026, 0.060, close=True)
    f, c = Sculpt(), Sculpt()
    flame(f, c)
    k = np.diag([0.46, 0.46, 0.62])
    w.merge(f, k, (0, -0.10, 0.02))
    w.merge(c, k, (0, -0.10, 0.03))
    return w


def token():
    """A bolder arch: one heavy moulding, plain glass and a large flame."""
    rail, glass, fire, core = Sculpt(), Sculpt(), Sculpt(), Sculpt()
    o = pointed(0.86, -1.02, 0.02, 1.26)
    c = np.array([0, -0.10])
    closed = np.vstack([o, o[:1]])
    glass.grid(np.stack([np.column_stack([c + (closed - c) * q, np.full(len(closed), -0.02 + 0.05 * (1 - q))]) for q in np.linspace(0.0, 0.97, 20)]))
    tube(rail, o, 0.115, 0.05, close=True)
    tube(rail, pointed(0.72, -0.875, 0.02, 1.06), 0.030, 0.06, close=True)
    f, k = Sculpt(), Sculpt()
    flame(f, k)
    M = np.diag([1.34, 1.34, 1.0])
    fire.merge(f, M, (0, -0.16, 0.06))
    core.merge(k, M, (0, -0.16, 0.06))
    return rail, glass, fire, core


def ember(name="ember"):
    """The heart of the flame, lit from within."""
    from kit import _mat
    m, nt, out = _mat(name)
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    hot = COURT["fire"]
    p.inputs["Base Color"].default_value = (0.12, 0.02, 0.0, 1)
    p.inputs["Roughness"].default_value = 0.5
    p.inputs["Specular IOR Level"].default_value = 0.15
    # near white at the root, deep orange towards the tip
    pos = nt.nodes.new("ShaderNodeNewGeometry")
    xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos.outputs["Position"], xyz.inputs[0])
    span = nt.nodes.new("ShaderNodeMapRange")
    span.inputs["From Min"].default_value, span.inputs["From Max"].default_value = -0.48, 0.34
    nt.links.new(xyz.outputs["Y"], span.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (1.0, hot[1] * 0.80, hot[2] * 0.15, 1)
    ramp.color_ramp.elements[1].color = (1.0, hot[1] * 0.20, 0.0, 1)
    nt.links.new(span.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.85
    nt.links.new(p.outputs[0], out.inputs["Surface"])
    return m


a = script_args()
ppu = float(a[1]) if len(a) > 1 else 160
reset(int(a[2]) if len(a) > 2 else 32)
if a[0] == "emblem":
    g, d, r, glass, seeds, rail, fire, core = emblem()
    g.emit("leaf", antique(scale=0.8))
    rail.emit("rail", antique("rail", scale=0.8, even=True))
    d.emit("ground", bed(scale=0.8))
    seeds.emit("seeds", antique("seeds", light=COURT["seeds"], scale=0.8, cavity=0.06))
    glass.emit("glass", stained_glass("glass", True))
    r.emit("gem", gem())
    fire.emit("fire", gold("fire", rough=0.20 + COURT["rough"], cavity=0.08))
    core.emit("core", ember())
    camera(0, 0.30, 3.4, 3.8, ppu)
elif a[0] == "seal":
    impression().emit("wax", wax())
    camera(0, 0, 2.1, 2.1, ppu)
elif a[0] == "icon":
    rail, glass, fire, core = token()
    rail.emit("rail", antique("rail", scale=0.8, even=True))
    glass.emit("glass", stained_glass("glass", True))
    fire.emit("fire", gold("fire", rough=0.20 + COURT["rough"], cavity=0.08))
    core.emit("core", ember())
    camera(0, 0.12, 3.0, 3.0, ppu)
render(f"brand-{a[0]}.png")
