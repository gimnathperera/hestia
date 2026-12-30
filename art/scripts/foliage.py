"""Carved royal foliage: acanthus fronds, flowers and the dark ground behind them.

A frond is a bundle of gouged ribs that run along a curved spine and peel away
from it one after another, each to a flicked point; the spine rolls into a hook.
"""
import math

import numpy as np

from kit import COURT, TAU, Sculpt, _mat, ball


def spine(start, angle, length, bend=0.0, hook=0.0, p=4.0, n=260):
    """Curve that leaves `start` along `angle`, turns by `bend`, then curls by `hook` at its end."""
    t = np.linspace(0, 1, n)
    th = angle + bend * t + hook * t ** p
    d = length / (n - 1)
    x = start[0] + np.concatenate([[0], np.cumsum(np.cos(th[:-1]) * d)])
    y = start[1] + np.concatenate([[0], np.cumsum(np.sin(th[:-1]) * d)])
    return np.column_stack([x, y]), th


def bow(start, angle, runs, n=300):
    """Curve made of (length, turn) runs, joined smoothly."""
    per = [max(3, round(n * L / sum(r[0] for r in runs))) for L, _ in runs]
    rate = np.concatenate([np.full(m, turn / L) for m, (L, turn) in zip(per, runs)])
    step = np.concatenate([np.full(m, L / m) for m, (L, _) in zip(per, runs)])
    k = max(3, n // 14)
    rate = np.convolve(np.pad(rate, k, mode="edge"), np.ones(2 * k + 1) / (2 * k + 1), "valid")
    th = angle + np.concatenate([[0], np.cumsum(rate * step)[:-1]])
    x = start[0] + np.concatenate([[0], np.cumsum(np.cos(th) * step)[:-1]])
    y = start[1] + np.concatenate([[0], np.cumsum(np.sin(th) * step)[:-1]])
    return np.column_stack([x, y]), th


def smooth(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def blade(s, P, half, Z0, h, flutes=2, groove=0.42, nv=27, lean=0.0):
    """Gouged strip along a path. half, Z0, h: per point. lean tips the crest to one side."""
    d = np.gradient(P, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    v = np.linspace(-1, 1, nv)
    H, V = half[:, None], v[None, :]
    X = P[:, :1] - d[:, 1:] * V * H
    Y = P[:, 1:] + d[:, :1] * V * H
    q = V - lean * (1 - V ** 2)
    pillow = np.sqrt(np.clip(1 - (0.99 * V) ** 2, 0, 1))
    cut = 1 - groove * (0.5 + 0.5 * np.cos(np.pi * flutes * q + (np.pi if flutes % 2 else 0))) * (1 - np.abs(V) ** 6)
    Z = Z0[:, None] + h[:, None] * pillow * cut
    Z[:, [0, -1]] = Z0[:, None] - 0.03
    s.grid(np.stack([X, Y, Z], -1))


def frond(s, path, width, left=(5, 1.0), right=(4, 0.6), z=0.0, h=0.07, rise=0.0, begin=0.02, end=0.80,
          reach=0.40, curl=0.20, body=0.34, knob=1.0, peak=False, wide=0.30):
    """Acanthus: long ribs that run with the spine and peel away from it one after another.

    left/right: (ribs, share of width) on each side. The spine itself ends in a rolled hook.
    """
    P, th = path
    n = len(P)
    u = np.linspace(0, 1, n)
    N = np.column_stack([-np.sin(th), np.cos(th)])
    at = lambda t, c: np.interp(t, u, c)
    lift = z + rise * smooth(0.4, 1.0, u)
    swell = lambda t: 0.30 + 0.70 * np.sin(np.pi * np.clip(0.02 + 0.86 * t, 0, 1)) ** 0.9
    for sg, (ribs, share) in ((1, left), (-1, right)):
        for i in range(ribs):
            f = i / max(1, ribs - 1)
            a = begin + (end - 0.30 - begin) * f         # leaves the spine here
            b = min(1.0, a + reach * (1.0 - 0.25 * f))   # and points this far along it
            m = 80
            k = np.linspace(0, 1, m)
            t = a + (b - a) * k
            D = width * share * (0.92 * (1 - 0.60 * f ** 1.3) if peak else swell((a + b) / 2))
            # peel away gently, then the point flicks back outwards
            off = D * (0.02 + 0.98 * k ** 1.35)
            back = curl * D * smooth(0.55, 1, k) ** 2    # the point lags behind, like a hook
            Q = np.column_stack([at(t, P[:, 0]) + sg * at(t, N[:, 0]) * off - at(t, N[:, 1]) * back,
                                 at(t, P[:, 1]) + sg * at(t, N[:, 1]) * off + at(t, N[:, 0]) * back])
            half = D * wide * (0.30 + 0.70 * np.sin(np.pi * np.clip(0.06 + 0.80 * k, 0, 1)) ** 0.8) * np.sqrt(np.clip(1 - k ** 5, 0.0004, 1)) * (1 - 0.30 * smooth(0.6, 1, k))
            tall = h * (0.55 + 0.45 * swell(a)) * (0.62 + 0.38 * np.sin(np.pi * k ** 0.9))
            blade(s, Q, half, at(t, lift) + 0.10 * h * i + 0.55 * h * smooth(0.35, 0.95, k), tall, flutes=2,
                  lean=0.18 * sg)
    # the stem, three ribs rolled together, thins and turns over at the tip
    half = width * body * 0.5 * (0.45 + 0.55 * smooth(0, 0.30, u)) * (1 - 0.50 * smooth(0.45, 0.93, u))
    end_ = smooth(0.90, 1.0, u)
    if peak:
        half = half * (1 - smooth(0.50, 0.66, u) * 0.97)
    half = half * (1 + 0.9 * knob * np.sin(np.pi * np.clip((u - 0.86) / 0.15, 0, 1))) * np.where(u > 0.985, 0.6, 1)
    blade(s, P, half, lift + 0.55 * h + 0.4 * h * end_, np.full(n, h * 1.05) * (0.75 + 0.25 * smooth(0, 0.3, u)), flutes=3, groove=0.30, nv=37)
    if peak:                                             # an upright leaf ends in one tall point
        t = np.linspace(0.40, 1.0, 80)
        k = np.linspace(0, 1, 80)
        blade(s, np.column_stack([at(t, P[:, 0]), at(t, P[:, 1])]),
              width * 0.36 * (0.12 + 0.88 * np.sin(np.pi * np.clip(0.02 + 0.72 * k, 0, 1))) * np.clip(1 - k ** 2.6, 0.004, 1), at(t, lift) + 0.5 * h * ribs ** 0.5 * 0.6,
              np.full(80, h * 1.15), flutes=3, groove=0.40, nv=41)
    if knob:
        ball(s, P[-1], width * body * 0.27 * knob, lift[-1] + h * 1.0, flat=0.85)


def flower(s, seeds, c, R, z=0.0, petals=8, turn=0.0, h=0.05):
    """Open blossom: broad cupped petals with a vein, over a ring of sepals, round a seeded heart."""
    for layer, (scale, dz, da) in enumerate(((1.0, 0.0, 0.5), (0.90, 0.35, 0.0))):
        for i in range(petals):
            a = turn + TAU * (i + da) / petals
            u = np.linspace(0, 1, 34)
            v = np.linspace(-1, 1, 33)
            U, V = np.meshgrid(u, v, indexing="ij")
            L = R * scale * (0.86 + 0.14 * np.sqrt(np.clip(1 - V ** 2, 0, 1)) - 0.045 * np.exp(-(V / 0.16) ** 2))
            r = R * 0.12 + (L - R * 0.12) * U
            half = R * scale * 0.40 * np.sin(np.pi * np.clip(0.10 + 0.76 * U, 0, 1)) ** 0.75
            w = half * V
            X = c[0] + r * np.cos(a) - w * np.sin(a)
            Y = c[1] + r * np.sin(a) + w * np.cos(a)
            cup = np.sqrt(np.clip(1 - (0.98 * V) ** 2, 0, 1)) * np.sqrt(np.clip(1 - (0.99 * U) ** 6, 0, 1))
            vein = 0.42 * np.exp(-(V / 0.13) ** 2) + 0.14 * np.exp(-((np.abs(V) - 0.52) / 0.10) ** 2)
            Z = z + h * dz + h * cup * (0.62 + 0.55 * U ** 1.5 - vein * (1 - 0.4 * U)) - 0.03 * (cup < 0.02)
            s.grid(np.stack([X, Y, Z], -1))
    heart = R * 0.27
    ball(s, c, heart, z + h * 0.7, flat=0.55, nu=16, nv=30)
    for ring_r, count in ((0.86, 14), (0.52, 8), (0.0, 1)):
        for i in range(count):
            a = TAU * i / count
            q = heart * ring_r
            ball(seeds, (c[0] + q * math.cos(a), c[1] + q * math.sin(a)), heart * 0.21,
                 z + h * 0.7 + heart * 0.55 * math.sqrt(1 - ring_r ** 2 * 0.9), nu=8, nv=12)


def ground(s, outline, z=0.0, n=44):
    """The carved bed behind the leaves; `outline` must be visible from its centre."""
    o = np.asarray(outline, float)
    c = o.mean(0)
    f = np.linspace(1, 0.001, n)
    s.grid(np.stack([np.column_stack([c + (o - c) * k, np.full(len(o), z - (0.05 if k == 1 else 0))]) for k in f]), close_v=True)


def antique(name="antique", light=COURT["antique"][0], wash=COURT["antique"][1], cavity=0.16,
            scale=1.0, rough=0.36 + COURT["rough"], even=False):
    """Old carved gilding: rubbed bright on every ridge, black-brown wash in every hollow."""
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Metallic"].default_value = 1.0
    pos = N.new("ShaderNodeNewGeometry")

    def noise(freq, detail):
        t = N.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = freq / scale
        t.inputs["Detail"].default_value = detail
        L.new(pos.outputs["Position"], t.inputs["Vector"])
        return t.outputs["Fac"]

    def ao(dist, lo, hi):
        a = N.new("ShaderNodeAmbientOcclusion")
        a.inputs["Distance"].default_value = dist * scale
        a.samples = 12
        r = N.new("ShaderNodeMapRange")
        r.interpolation_type = "SMOOTHSTEP"
        r.inputs["From Min"].default_value = lo
        r.inputs["From Max"].default_value = hi
        L.new(a.outputs["AO"], r.inputs["Value"])
        return r.outputs["Result"]

    def math2(op, a, b):
        q = N.new("ShaderNodeMath")
        q.operation = op
        q.use_clamp = True
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)):
                q.inputs[i].default_value = x
            else:
                L.new(x, q.inputs[i])
        return q.outputs[0]

    # broad hollows and tight creases each hold their own grime
    clean = math2("MULTIPLY", ao(cavity, 0.30, 0.92), ao(cavity * 0.28, 0.42, 0.95))
    if not even:
        clean = math2("MULTIPLY", clean, math2("ADD", noise(14, 6), 0.52))
    mix = N.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (*wash, 1)
    mix.inputs["B"].default_value = (*light, 1)
    L.new(clean, mix.inputs["Factor"])
    L.new(mix.outputs["Result"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    if not even:
        r = N.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.3, 0.7
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = rough - 0.10, rough + 0.14
        L.new(noise(24, 4), r.inputs["Value"])
        L.new(r.outputs["Result"], p.inputs["Roughness"])
        bump = N.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.30
        bump.inputs["Distance"].default_value = 0.012 * scale
        L.new(noise(42, 4), bump.inputs["Height"])
        L.new(bump.outputs["Normal"], p.inputs["Normal"])
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


def bed(name="bed", scale=1.0):
    """Punched, blackened metal for the ground."""
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Metallic"].default_value = 0.8
    p.inputs["Roughness"].default_value = 0.5
    pos = N.new("ShaderNodeNewGeometry")
    t = N.new("ShaderNodeTexNoise")
    t.inputs["Scale"].default_value = 26 / scale
    t.inputs["Detail"].default_value = 5
    L.new(pos.outputs["Position"], t.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.42, 0.72
    ramp.color_ramp.elements[0].color = (0.012, 0.007, 0.005, 1)
    ramp.color_ramp.elements[1].color = (0.20, 0.115, 0.045, 1)
    L.new(t.outputs["Fac"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], p.inputs["Base Color"])
    b = N.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 1.0
    b.inputs["Distance"].default_value = 0.05 * scale
    L.new(t.outputs["Fac"], b.inputs["Height"])
    L.new(b.outputs["Normal"], p.inputs["Normal"])
    L.new(p.outputs[0], out.inputs["Surface"])
    return m
