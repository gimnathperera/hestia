"""The fifteen ritual symbols, each carved within a radius of about 0.5."""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

UP = math.pi / 2


def blade(s, base, ang, L, W, **k):
    leaflet(s, base, ang, L, W, **{**dict(z=0.04, h=0.06, arch=0.02, tip=0.5, groove=0.4), **k})


def flute(s, base, ang, L, W, **k):
    blade(s, base, ang, L, W, **{**dict(blunt=0.65, flutes=4, tip=0.72, nv=29), **k})


def sun(g, e, r):
    for i in range(16):
        t = TAU * i / 16 + UP
        b = (0.17 * math.cos(t), 0.17 * math.sin(t))
        if i % 2 == 0:
            leaflet(g, b, t, 0.42, 0.135, z=0.035, h=0.062, arch=0.03, tip=0.45, groove=0.38)
        else:
            leaflet(g, b, t - 0.28, 0.30, 0.095, bend=0.75, z=0.03, h=0.05, arch=0.03, tip=0.45)
    lathe(g, (0, 0), [(0.0, 0.20), (0.05, 0.198), (0.10, 0.182), (0.145, 0.150), (0.168, 0.105), (0.172, 0.02)])
    ring(g, (0, 0), 0.185, 0.017, 0.075)
    bead_ring(g, (0, 0), 0.216, 0.010, 40, 0.062)


def moon(g, e, r):
    a = np.linspace(-2.25, 2.25, 90)
    outer = np.column_stack([-np.cos(a), np.sin(a)]) * 0.45 + [0.02, 0]
    b = np.linspace(-1.93, 1.93, 90)
    inner = np.column_stack([-np.cos(b), np.sin(b)]) * 0.335 + [0.155, 0]
    inner[0], inner[-1] = outer[0], outer[-1]
    v = np.linspace(0, 1, 21)
    Q = outer[:, None] * (1 - v[None, :, None]) + inner[:, None] * v[None, :, None]
    h = 0.03 + 0.12 * np.sqrt(np.clip(1 - (2 * v - 1) ** 2, 0, 1))
    Z = np.repeat(h[None], 90, 0) * (0.25 + 0.75 * np.sin(np.linspace(0, np.pi, 90)))[:, None]
    g.grid(np.dstack([Q, Z])[:, ::-1])
    for x, y, s in ((0.20, 0.02, 0.16), (0.36, 0.24, 0.085), (0.33, -0.22, 0.07)):
        for i in range(4):
            blade(g, (x, y), UP + i * UP, s, s * 0.34, z=0.02, h=0.05)


def star(g, e, r):
    for i in range(8):
        t = UP + TAU * i / 8
        blade(g, (0, 0), t, 0.54 if i % 2 == 0 else 0.30, 0.17 if i % 2 == 0 else 0.12, z=0.03 + 0.02 * (i % 2 == 0),
              h=0.10, tip=0.32, groove=0.0)
    for i in range(16):
        t = UP + TAU * (i + 0.5) / 16
        tube(g, [(0.24 * math.cos(t), 0.24 * math.sin(t)), (0.42 * math.cos(t), 0.42 * math.sin(t))], [0.010, 0.003], 0.03)
    ball(r, (0, 0), 0.062, 0.12, flat=0.7)
    ring(g, (0, 0), 0.07, 0.014, 0.12)


def lily(g, e, r):
    flute(g, (0, -0.10), UP, 0.60, 0.25, z=0.06, h=0.10, arch=0.04, tip=0.62)
    for sg in (-1, 1):
        P, th = volute((sg * 0.03, -0.08), UP - sg * 0.35, 0.30, turns=0.72, hand=-sg)
        tube(g, P, np.linspace(0.055, 0.040, len(P)), 0.07, squash=1.2)
        ball(g, P[-1], 0.058, 0.08)
        flute(g, (sg * 0.02, -0.14), -UP + sg * 0.55, 0.30, 0.12, bend=sg * 0.5, z=0.04, h=0.06)
    flute(g, (0, -0.14), -UP, 0.33, 0.13, z=0.05, h=0.07)
    tube(g, [(-0.20, -0.115), (0, -0.10), (0.20, -0.115)], 0.036, 0.13)
    ball(r, (0, -0.105), 0.036, 0.165)


def gemstone(g, e, r):
    a = np.linspace(0, TAU, 8, endpoint=False) + TAU / 16
    c = np.column_stack([np.cos(a), np.sin(a) * 1.18])
    fac = Sculpt()
    fac.grid(np.stack([np.column_stack([c * f, np.full(8, z)]) for f, z in
                       ((0.335, 0.0), (0.335, 0.05), (0.27, 0.115), (0.18, 0.15), (0.001, 0.152))]), close_v=True)
    r.facets = fac
    tube(g, c * 0.352, 0.022, 0.045, close=True)
    for i in range(4):
        t = UP * i + UP / 2
        ball(g, (0.33 * math.cos(t), 0.39 * math.sin(t)), 0.042, 0.085)
    for i in range(4):
        t = UP * i
        k = 0.42 if i % 2 else 0.36
        flute(g, (k * math.cos(t), k * math.sin(t)), t, 0.15, 0.13, z=0.03, h=0.05)


def tower(g, e, r):
    turned(g, [(0.0, -0.42), (0.30, -0.42), (0.30, -0.36), (0.245, -0.34), (0.225, -0.29), (0.195, 0.08), (0.20, 0.10),
               (0.255, 0.14), (0.262, 0.17), (0.262, 0.20), (0.0, 0.20)], z=0.0, depth=0.55)
    for x in (-0.205, -0.07, 0.07, 0.205):
        box(g, x - 0.048, 0.18, x + 0.048, 0.335, 0.085 if abs(x) < 0.1 else 0.045, 0.05)
    for y in (-0.21, -0.08, 0.05):
        w = 0.215 - (y + 0.29) * 0.08
        a = np.linspace(0.15, math.pi - 0.15, 24)
        tube(g, np.column_stack([w * np.cos(a), np.full(24, y), w * 0.55 * np.sin(a)]), 0.007)
    leaflet(e, (0, -0.36), UP, 0.25, 0.13, z=0.135, h=0.02, arch=0.0, groove=0, tip=0.7, blunt=0.4)
    leaflet(e, (0, -0.02), UP, 0.11, 0.05, z=0.11, h=0.015, arch=0.0, groove=0, tip=0.7, blunt=0.4)


def quill(g, e, r):
    n = 40
    t = np.linspace(0, 1, n)
    P = np.column_stack([-0.30 + 0.60 * t + 0.05 * np.sin(np.pi * t), -0.42 + 0.82 * t - 0.03 * np.sin(np.pi * t)])
    th = np.arctan2(np.gradient(P[:, 1]), np.gradient(P[:, 0]))
    for i in range(15):
        f = 0.26 + 0.68 * i / 14
        k = int(f * (n - 1))
        L = 0.25 * math.sin(math.pi * (0.24 + 0.66 * (f - 0.26) / 0.70)) + 0.05
        for sg in (-1, 1):
            blade(g, P[k], th[k] + sg * 0.55, L, 0.066, bend=-sg * 0.35, z=0.03 + 0.002 * i, h=0.035, arch=0.02, tip=0.8)
    tube(g, P, np.linspace(0.021, 0.007, n), 0.085)
    blade(g, P[3], th[0] + math.pi, 0.11, 0.05, z=0.06, h=0.04)
    c, _ = volute((-0.33, -0.44), 0.25, 0.20, turns=0.55, hand=1)
    tube(g, c, np.linspace(0.014, 0.005, len(c)), 0.02)


def sprig(g, e, r):
    t = np.linspace(0, 1, 50)
    P = np.column_stack([-0.26 + 0.50 * t, -0.42 + 0.72 * t + 0.10 * np.sin(np.pi * t)])
    th = np.arctan2(np.gradient(P[:, 1]), np.gradient(P[:, 0]))
    tube(g, P, np.linspace(0.024, 0.008, 50), 0.05)
    for i in range(6):
        k = 8 + i * 7
        for sg in (-1, 1):
            blade(g, P[k], th[k] + sg * 0.85, 0.27 - 0.022 * i, 0.105 - 0.006 * i, bend=-sg * 0.6, z=0.035, h=0.055,
                  arch=0.04, tip=0.62, groove=0.55)
        if i in (1, 3):
            ball(r, P[k] + [0.085, -0.055], 0.030, 0.10)
            ball(r, P[k] + [-0.095, 0.045], 0.026, 0.10)
    blade(g, P[-1], th[-1], 0.17, 0.085, z=0.05, h=0.055, groove=0.55)


def swords(g, e, r):
    for j, sg in enumerate((-1, 1)):
        a = UP - sg * 0.72
        d, p = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
        c, z = -d * 0.24, 0.04 + 0.07 * j
        blade(g, c, a, 0.76, 0.125, z=z, h=0.055, arch=0.0, tip=0.22, blunt=0.35, groove=0.55)
        tube(g, [c - p * 0.125, c + d * 0.02, c + p * 0.125], [0.022, 0.036, 0.022], z + 0.05)
        for q in (-1, 1):
            ball(g, c + p * 0.13 * q, 0.026, z + 0.05)
        tube(g, np.linspace(c, c - d * 0.16, 30), 0.027 + 0.005 * np.sin(np.linspace(0, 40, 30)), z + 0.05)
        ball(r, c - d * 0.19, 0.044, z + 0.06)
        ring(g, c - d * 0.19, 0.046, 0.012, z + 0.05, n=30)


def tongue(s, P, W, z, h=0.07):
    """A licking flame: teardrop ribbon that follows an S-shaped path to a point."""
    P = np.asarray(P, float)
    t = np.linspace(0, 1, 44)
    k = np.linspace(0, 1, len(P))
    c = np.column_stack([np.polyval(np.polyfit(k, P[:, i], len(P) - 1), t) for i in range(2)])
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    w = W * np.sin(np.pi * t ** 0.52) ** 0.8 * (1 - 0.35 * t) + 0.002
    v = np.linspace(-1, 1, 25)
    Q = c[:, None] + np.stack([-d[:, 1], d[:, 0]], 1)[:, None] * (w[:, None] * v)[..., None]
    pil = np.sqrt(np.clip(1 - v ** 2, 0, 1)) * (1 - 0.45 * np.exp(-((v - 0.15) / 0.22) ** 2))
    s.grid(np.dstack([Q, z + h * pil[None] * (0.4 + 0.6 * np.sin(np.pi * t))[:, None]]))


def flame(g, e, r):
    tongue(g, [(0.02, -0.40), (-0.17, -0.12), (0.10, 0.14), (0.02, 0.50)], 0.165, 0.05)
    tongue(g, [(-0.08, -0.38), (-0.33, -0.18), (-0.20, 0.02), (-0.30, 0.24)], 0.095, 0.03)
    tongue(g, [(0.08, -0.38), (0.34, -0.20), (0.18, 0.02), (0.29, 0.33)], 0.105, 0.03)
    tongue(r, [(0.01, -0.36), (-0.07, -0.20), (0.05, -0.06), (0.01, 0.12)], 0.075, 0.13, 0.05)
    for x, y in ((-0.20, 0.38), (0.19, 0.46)):
        ball(g, (x, y), 0.020, 0.03)


def keyed(g, e, r):
    for i in range(3):
        t = UP + TAU * i / 3
        ring(g, (0.125 * math.cos(t), 0.26 + 0.125 * math.sin(t)), 0.095, 0.032, 0.06, n=60)
    ball(r, (0, 0.26), 0.056, 0.09)
    tube(g, [(0, 0.10), (0, -0.46)], 0.040, 0.06)
    for y in (0.09, 0.03, -0.17):
        ball(g, (0, y), 0.064, 0.06, flat=0.9)
    box(g, 0.02, -0.40, 0.10, -0.25, 0.03, 0.05)
    box(g, 0.08, -0.29, 0.22, -0.25, 0.03, 0.055)
    box(g, 0.17, -0.40, 0.22, -0.25, 0.03, 0.055)
    box(g, 0.08, -0.40, 0.13, -0.33, 0.03, 0.055)


def chalice(g, e, r):
    turned(g, [(0.0, -0.44), (0.23, -0.44), (0.235, -0.41), (0.15, -0.37), (0.055, -0.31), (0.038, -0.22), (0.075, -0.18),
               (0.078, -0.15), (0.038, -0.11), (0.05, -0.07), (0.15, -0.02), (0.235, 0.08), (0.27, 0.22), (0.272, 0.35),
               (0.285, 0.37), (0.285, 0.395), (0.25, 0.40), (0.24, 0.36), (0.0, 0.34)], depth=0.62)
    for i, x in enumerate((-0.17, 0, 0.17)):
        flute(g, (x * 0.35, -0.03), UP - x * 1.7, 0.25, 0.13, z=0.03 + (0.13 if i == 1 else 0.09), h=0.04, arch=0.05)
    ball(r, (0, 0.285), 0.042, 0.165)
    for sg in (-1, 1):
        ball(r, (sg * 0.15, 0.285), 0.030, 0.135)


def hourglass(g, e, r):
    turned(r, [(0.0, -0.32), (0.17, -0.31), (0.185, -0.22), (0.12, -0.08), (0.022, 0.0), (0.12, 0.08), (0.185, 0.22),
               (0.17, 0.31), (0.0, 0.32)], depth=0.6)
    for sg in (-1, 1):
        turned(g, [(0.0, sg * 0.31), (0.27, sg * 0.31), (0.29, sg * 0.335), (0.27, sg * 0.36), (0.24, sg * 0.375),
                   (0.25, sg * 0.40), (0.0, sg * 0.41)][::sg], depth=0.55)
        tube(g, [(sg * 0.235, -0.32), (sg * 0.225, -0.1), (sg * 0.225, 0.1), (sg * 0.235, 0.32)], 0.022, 0.05)
        ball(g, (sg * 0.226, 0), 0.036, 0.06)
    ring(g, (0, 0), 0.034, 0.014, 0.03, n=30)


def crown(g, e, r):
    for i, x in enumerate((-0.34, -0.17, 0, 0.17, 0.34)):
        L = (0.36, 0.44, 0.54, 0.44, 0.36)[i]
        flute(g, (x * 0.78, -0.20), UP - x * 0.75, L, 0.17, z=0.03 + 0.03 * (2 - abs(i - 2)), h=0.07, arch=0.03)
        a = UP - x * 0.75
        ball(r, (x * 0.78 + (L + 0.03) * math.cos(a), -0.20 + (L + 0.03) * math.sin(a)), 0.034, 0.07)
    for y, rr in ((-0.20, 0.026), (-0.33, 0.030)):
        tube(g, [(-0.32, y + 0.03), (-0.16, y), (0, y - 0.01), (0.16, y), (0.32, y + 0.03)], rr, 0.11)
    box(g, -0.30, -0.325, 0.30, -0.195, 0.04, 0.05)
    for x in (-0.20, 0, 0.20):
        ball(r, (x, -0.262 + abs(x) * 0.05), 0.036, 0.105)


def eye(g, e, r):
    t = np.linspace(0, 1, 50)
    for sg in (-1, 1):
        tube(g, np.column_stack([-0.43 + 0.86 * t, sg * 0.23 * np.sin(np.pi * t) ** 0.85]), 0.012 + 0.022 * np.sin(np.pi * t), 0.06)
    lathe(g, (0, 0), [(0.085, 0.05), (0.09, 0.10), (0.125, 0.115), (0.165, 0.09), (0.175, 0.03)])
    ball(r, (0, 0), 0.088, 0.07, flat=0.8)
    for i in range(24):
        a = TAU * i / 24
        blade(g, (0.10 * math.cos(a), 0.10 * math.sin(a)), a, 0.07, 0.016, z=0.095, h=0.015, arch=0)
    for i in range(7):
        a = UP + (i - 3) * 0.34
        for sg in (1, -1):
            blade(g, (0.40 * math.cos(a) * 0.95, sg * (0.10 + 0.19 * math.sin(a))), sg * a, 0.17 if i % 2 else 0.23, 0.05, z=0.02, h=0.04)


SYMBOLS = dict(sun=sun, moon=moon, star=star, lily=lily, gem=gemstone, tower=tower, quill=quill, leaf=sprig,
               swords=swords, flame=flame, key=keyed, chalice=chalice, hourglass=hourglass, crown=crown, eye=eye)
