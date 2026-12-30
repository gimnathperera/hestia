"""Shared ornament kit: materials, lighting, carved primitives, render passes.

Units: 1 Blender unit = 100 CSS px. Ornament lies in the XY plane with relief
toward +Z, seen by an orthographic camera looking straight down.

All light comes from the world shader as a function of direction only. With an
orthographic camera that makes shading independent of position, so repeating
rail tiles match at their joins.
"""
import math
import os
import sys

import bpy
import numpy as np

TAU = math.tau
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out")

# ---------------------------------------------------------------- courts
# One shape, three sets of materials and light. Pass `court=<name>` to any script.
# `boxes` colours the five soft boxes in build_world: window, window's edge, right strip, glow below, front.
COURTS = {
    "crimson": dict(
        gold=((0.90, 0.60, 0.215), (0.050, 0.019, 0.008)), rough=0.0,
        antique=((0.82, 0.565, 0.235), (0.020, 0.009, 0.005)), seeds=(0.55, 0.34, 0.12),
        gem=(0.42, 0.004, 0.018), cut=(0.50, 0.004, 0.016), enamel=(0.110, 0.002, 0.010), enamel2=(0.075, 0.003, 0.030),
        wax=(0.36, 0.006, 0.014), glass=((0.16, 0.0, 0.006), (0.98, 0.016, 0.018)), unlit=(0.012, 0.002, 0.004), glow=1.0,
        boxes=((1.0, 0.93, 0.80), (1.0, 0.86, 0.66), (0.86, 0.88, 1.0), (1.0, 0.36, 0.14), (1.0, 0.85, 0.62)), base=(0.075, 0.050, 0.038),
        stone=(0.17, 0.125, 0.115), polish=0.6, vein=None, floor=(0.045, 0.016, 0.018), dark=(0.030, 0.006, 0.008), pane=(0.22, 0.0, 0.006),
        candle=((1.0, 0.52, 0.22), 60), fire=(1.0, 0.56, 0.20), window=((1.0, 0.05, 0.03), 560), vault=((1.0, 0.10, 0.05), 130)),
    "amethyst": dict(
        gold=((0.97, 0.720, 0.385), (0.050, 0.024, 0.036)), rough=0.0,
        antique=((0.97, 0.715, 0.385), (0.018, 0.009, 0.018)), seeds=(0.62, 0.47, 0.42),
        gem=(0.17, 0.020, 0.50), cut=(0.20, 0.030, 0.56), enamel=(0.034, 0.006, 0.105), enamel2=(0.070, 0.006, 0.090),
        wax=(0.135, 0.022, 0.330), glass=((0.030, 0.003, 0.190), (0.40, 0.060, 0.98)), opal=(0.90, 0.42, 1.0), unlit=(0.006, 0.003, 0.014), glow=1.15,
        boxes=((1.0, 0.965, 0.92), (1.0, 0.92, 0.86), (0.74, 0.78, 1.0), (0.52, 0.30, 1.0), (1.0, 0.93, 0.86)), base=(0.056, 0.045, 0.062),
        stone=(0.190, 0.180, 0.235), polish=0.55, vein=None, floor=(0.030, 0.024, 0.060), dark=(0.012, 0.009, 0.036), pane=(0.070, 0.008, 0.270),
        candle=((1.0, 0.66, 0.40), 34), fire=(1.0, 0.74, 0.46), window=((0.36, 0.16, 1.0), 640), vault=((0.42, 0.40, 1.0), 260)),
    "obsidian": dict(
        gold=((1.0, 0.700, 0.290), (0.022, 0.011, 0.005)), rough=-0.08,
        antique=((1.0, 0.690, 0.290), (0.010, 0.006, 0.003)), seeds=(0.80, 0.50, 0.14),
        gem=(0.62, 0.105, 0.003), cut=(0.70, 0.125, 0.004), enamel=(0.008, 0.007, 0.008), enamel2=(0.026, 0.013, 0.004),
        wax=(0.400, 0.080, 0.004), glass=((0.030, 0.005, 0.001), (1.0, 0.190, 0.006)), unlit=(0.006, 0.005, 0.005), glow=0.85,
        boxes=((1.0, 0.95, 0.86), (1.0, 0.88, 0.68), (0.94, 0.94, 1.0), (1.0, 0.56, 0.16), (1.0, 0.88, 0.66)), base=(0.050, 0.044, 0.040),
        stone=(0.017, 0.016, 0.018), polish=0.24, vein=(0.62, 0.36, 0.09), floor=(0.012, 0.011, 0.012), dark=(0.014, 0.010, 0.006), pane=(0.110, 0.016, 0.001),
        candle=((1.0, 0.60, 0.26), 95), fire=(1.0, 0.62, 0.24), window=((1.0, 0.27, 0.03), 800), vault=((1.0, 0.46, 0.14), 120)),
}
NAME = next((a[6:] for a in sys.argv if a.startswith("court=")), "crimson")
COURT = COURTS[NAME]
if NAME != "crimson":
    OUT = os.path.join(OUT, NAME)


def script_args():
    return [a for a in sys.argv[sys.argv.index("--") + 1:] if not a.startswith("court=")] if "--" in sys.argv else []


# ------------------------------------------------------------------ scene

def reset(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.look = "None"
    build_world(sc)
    return sc


def build_world(sc):
    """Dark chapel: tall window high left, cool-warm strip right, candle glow below."""
    w = bpy.data.worlds.new("chapel")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    geo = nt.nodes.new("ShaderNodeTexCoord")
    total = None
    # direction, strength, inner and outer cosine of the soft box
    boxes = [
        ((-0.55, 0.62, 0.56), 6.5, 0.965, 0.87),
        ((-0.10, 0.90, 0.42), 1.9, 0.94, 0.80),
        ((0.80, 0.25, 0.55), 1.5, 0.97, 0.90),
        ((0.15, -0.88, 0.44), 0.75, 0.93, 0.72),
        ((0.0, 0.0, 1.0), 0.20, 0.99, 0.60),
    ]
    for (d, power, inner, outer), col in zip(boxes, COURT["boxes"]):
        n = math.sqrt(sum(c * c for c in d))
        dot = nt.nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        nt.links.new(geo.outputs["Generated"], dot.inputs[0])
        dot.inputs[1].default_value = [c / n for c in d]
        ramp = nt.nodes.new("ShaderNodeMapRange")
        ramp.interpolation_type = "SMOOTHSTEP"
        ramp.inputs["From Min"].default_value = outer
        ramp.inputs["From Max"].default_value = inner
        ramp.inputs["To Max"].default_value = power
        nt.links.new(dot.outputs["Value"], ramp.inputs["Value"])
        bg = nt.nodes.new("ShaderNodeBackground")
        bg.inputs["Color"].default_value = (*col, 1)
        nt.links.new(ramp.outputs["Result"], bg.inputs["Strength"])
        if total is None:
            total = bg
        else:
            add = nt.nodes.new("ShaderNodeAddShader")
            nt.links.new(total.outputs[0], add.inputs[0])
            nt.links.new(bg.outputs[0], add.inputs[1])
            total = add
    base = nt.nodes.new("ShaderNodeBackground")
    base.inputs["Color"].default_value = (*COURT["base"], 1)
    base.inputs["Strength"].default_value = 0.55
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(total.outputs[0], add.inputs[0])
    nt.links.new(base.outputs[0], add.inputs[1])
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(add.outputs[0], out.inputs[0])


# -------------------------------------------------------------- materials

def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out


def gold(name="gold", light=COURT["gold"][0], patina=COURT["gold"][1],
         rough=0.25 + COURT["rough"], cavity=0.11, scale=1.0, even=False):
    """Antique gold: bright on the ridges, dark wax caught in the recesses.

    even=True drops the random wear, for rails that must match when repeated.
    """
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Metallic"].default_value = 1.0
    ao = N.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = cavity * scale
    ao.samples = 8
    ramp = N.new("ShaderNodeMapRange")
    ramp.interpolation_type = "SMOOTHSTEP"
    ramp.inputs["From Min"].default_value = 0.34
    ramp.inputs["From Max"].default_value = 0.96
    L.new(ao.outputs["AO"], ramp.inputs["Value"])
    coord = N.new("ShaderNodeNewGeometry")
    wear = N.new("ShaderNodeTexNoise")
    wear.inputs["Scale"].default_value = 9.0 / scale
    wear.inputs["Detail"].default_value = 5.0
    L.new(coord.outputs["Position"], wear.inputs["Vector"])
    mix = N.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (*patina, 1)
    mix.inputs["B"].default_value = (*light, 1)
    L.new(ramp.outputs["Result"], mix.inputs["Factor"])
    L.new(mix.outputs["Result"], p.inputs["Base Color"])
    r = N.new("ShaderNodeMapRange")
    r.inputs["From Min"].default_value = 0.3
    r.inputs["From Max"].default_value = 0.7
    r.inputs["To Min"].default_value = rough - 0.07
    r.inputs["To Max"].default_value = rough + 0.13
    L.new(wear.outputs["Fac"], r.inputs["Value"])
    p.inputs["Roughness"].default_value = rough
    if not even:
        L.new(r.outputs["Result"], p.inputs["Roughness"])
    fine = N.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 55.0 / scale
    fine.inputs["Detail"].default_value = 3.0
    L.new(coord.outputs["Position"], fine.inputs["Vector"])
    bump = N.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.10
    bump.inputs["Distance"].default_value = 0.01 * scale
    L.new(fine.outputs["Fac"], bump.inputs["Height"])
    if not even:
        L.new(bump.outputs["Normal"], p.inputs["Normal"])
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


def gem(name="ruby", colour=COURT["gem"], glow=0.25):
    m, nt, out = _mat(name)
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*colour, 1)
    p.inputs["Roughness"].default_value = 0.06
    p.inputs["Coat Weight"].default_value = 1.0
    p.inputs["Coat Roughness"].default_value = 0.02
    p.inputs["Emission Color"].default_value = (*colour, 1)
    p.inputs["Emission Strength"].default_value = glow
    nt.links.new(p.outputs[0], out.inputs["Surface"])
    return m


def enamel(name="enamel", colour=COURT["enamel"]):
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*colour, 1)
    p.inputs["Roughness"].default_value = 0.30
    p.inputs["Coat Weight"].default_value = 0.6
    p.inputs["Coat Roughness"].default_value = 0.12
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


def wax(name="wax", colour=COURT["wax"]):
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    p = N.new("ShaderNodeBsdfPrincipled")
    ao = N.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.10
    mix = N.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (*[c * 0.18 for c in colour], 1)
    mix.inputs["B"].default_value = (*colour, 1)
    L.new(ao.outputs["AO"], mix.inputs["Factor"])
    L.new(mix.outputs["Result"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.34
    p.inputs["Coat Weight"].default_value = 0.45
    p.inputs["Coat Roughness"].default_value = 0.22
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


def tallow(name="tallow", colour=(0.72, 0.55, 0.34)):
    m, nt, out = _mat(name)
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*colour, 1)
    p.inputs["Roughness"].default_value = 0.42
    p.inputs["Emission Color"].default_value = (0.9, 0.45, 0.15, 1)
    p.inputs["Emission Strength"].default_value = 0.05
    nt.links.new(p.outputs[0], out.inputs["Surface"])
    return m


def stained_glass(name, lit, deep=COURT["glass"][0], hot=COURT["glass"][1]):
    """Mouth-blown glass: mottled depth, seeds and streaks, lit from behind."""
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    pos = N.new("ShaderNodeNewGeometry")
    cloud = N.new("ShaderNodeTexNoise")
    cloud.inputs["Scale"].default_value = 5.0
    cloud.inputs["Detail"].default_value = 7.0
    cloud.inputs["Distortion"].default_value = 1.4
    L.new(pos.outputs["Position"], cloud.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (*deep, 1)
    ramp.color_ramp.elements[1].position = 0.74
    ramp.color_ramp.elements[1].color = (*hot, 1)
    if "opal" in COURT:  # a milky flash where the glass is thickest
        milk = ramp.color_ramp.elements.new(0.80)
        milk.color = (*COURT["opal"], 1)
        ramp.color_ramp.elements[1].position = 0.60
    L.new(cloud.outputs["Fac"], ramp.inputs["Fac"])
    p = N.new("ShaderNodeBsdfPrincipled")
    dim = N.new("ShaderNodeMix")
    dim.data_type = "RGBA"
    dim.inputs["Factor"].default_value = 0.90 if not lit else 0.25
    dim.inputs["B"].default_value = (*COURT["unlit"], 1)
    L.new(ramp.outputs["Color"], dim.inputs["A"])
    L.new(dim.outputs["Result"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.13
    p.inputs["Coat Weight"].default_value = 0.7
    L.new(ramp.outputs["Color"], p.inputs["Emission Color"])
    ao = N.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.16
    ao.samples = 12
    pool = N.new("ShaderNodeMapRange")
    pool.interpolation_type = "SMOOTHSTEP"
    pool.inputs["From Min"].default_value = 0.42
    pool.inputs["From Max"].default_value = 1.0
    pool.inputs["To Min"].default_value = 0.10 if lit else 0.001
    pool.inputs["To Max"].default_value = 0.80 * COURT["glow"] if lit else 0.010
    L.new(ao.outputs["AO"], pool.inputs["Value"])
    L.new(pool.outputs["Result"], p.inputs["Emission Strength"])
    bump = N.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.03
    L.new(cloud.outputs["Fac"], bump.inputs["Height"])
    L.new(bump.outputs["Normal"], p.inputs["Normal"])
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


# --------------------------------------------------------------- geometry

class Sculpt:
    """Collects vertices and faces, then emits one smooth mesh."""

    def __init__(self):
        self.v, self.f, self.n = [], [], 0

    def grid(self, P, close_u=False, close_v=False):
        nu, nv = P.shape[:2]
        self.v.append(P.reshape(-1, 3))
        iu = np.arange(nu if close_u else nu - 1)
        iv = np.arange(nv if close_v else nv - 1)
        a, b = np.meshgrid(iu, iv, indexing="ij")
        a2, b2 = (a + 1) % nu, (b + 1) % nv
        q = np.stack([a * nv + b, a2 * nv + b, a2 * nv + b2, a * nv + b2], -1)
        self.f.append(q.reshape(-1, 4) + self.n)
        self.n += nu * nv

    def merge(self, other, M=np.eye(3), t=(0, 0, 0)):
        V = np.concatenate(other.v) @ np.asarray(M).T + np.asarray(t)
        F = np.concatenate(other.f)
        if np.linalg.det(M) < 0:
            F = F[:, ::-1]
        self.v.append(V)
        self.f.append(F + self.n)
        self.n += len(V)

    def emit(self, name, mat, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(np.concatenate(self.v).tolist(), [], np.concatenate(self.f).tolist())
        me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
        me.materials.append(mat)
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        return ob


def rot(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def leaflet(s, base, angle, length, width, bend=0.0, z=0.0, h=0.06, arch=0.05,
            tip=0.55, groove=0.5, nu=30, nv=17, blunt=0.85, flutes=1):
    """One carved lobe: a pillowed blade with a central groove and a rising arch."""
    u = np.linspace(0, 1, nu)
    v = np.linspace(-1, 1, nv)
    th = angle + bend * u
    step = length / (nu - 1)
    x = base[0] + np.concatenate([[0], np.cumsum(np.cos(th[:-1]) * step)])
    y = base[1] + np.concatenate([[0], np.cumsum(np.sin(th[:-1]) * step)])
    env = np.sin(np.pi * np.clip(u, 0, 1) ** tip) ** blunt
    env = np.maximum(env, 0.42 * (1 - u) ** 2)
    env[-1] = 0.004
    w = 0.5 * width * env
    U, V = np.meshgrid(u, v, indexing="ij")
    W = w[:, None]
    X = x[:, None] - np.sin(th)[:, None] * V * W
    Y = y[:, None] + np.cos(th)[:, None] * V * W
    pillow = np.sqrt(np.clip(1 - V ** 2, 0, 1))
    if flutes == 1:
        cut = 1 - groove * np.exp(-(V / 0.17) ** 2) * (1 - U * 0.6)
    else:                                    # gouged channels fanning to the lip
        cut = 1 - groove * (0.5 + 0.5 * np.cos(np.pi * flutes * V)) * (1 - U ** 3 * 0.8)
    relief = h * pillow * cut * (0.35 + 0.65 * env[:, None])
    Z = z + relief + arch * np.sin(np.pi * U * 0.92) - 0.02 * (1 - pillow)
    s.grid(np.stack([X, Y, Z], -1))


def tube(s, pts, radius, z=0.0, squash=1.0, seg=14, close=False):
    """Round bar along a path. pts: (n,2) or (n,3); radius: scalar or per-point."""
    pts = np.asarray(pts, float)
    if pts.shape[1] == 2:
        pts = np.column_stack([pts, np.broadcast_to(np.asarray(z, float), len(pts))])
    n = len(pts)
    r = np.full(n, float(radius)) if np.isscalar(radius) else np.asarray(radius, float)
    if close:
        d = np.roll(pts, -1, 0) - np.roll(pts, 1, 0)
    else:
        d = np.gradient(pts, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    side = np.column_stack([-d[:, 1], d[:, 0], np.zeros(n)])
    side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
    up = np.cross(d, side)
    a = np.linspace(0, TAU, seg, endpoint=False)
    P = (pts[:, None] + side[:, None] * (np.cos(a)[None, :, None] * r[:, None, None])
         + up[:, None] * (np.sin(a)[None, :, None] * r[:, None, None] * squash))
    s.grid(P, close_u=close, close_v=True)


def ball(s, c, r, z=0.0, flat=1.0, nu=14, nv=24):
    a = np.linspace(0, np.pi, nu)
    b = np.linspace(0, TAU, nv, endpoint=False)
    A, B = np.meshgrid(a, b, indexing="ij")
    P = np.stack([c[0] + r * np.sin(A) * np.cos(B), c[1] + r * np.sin(A) * np.sin(B),
                  z + r * flat * np.cos(A)], -1)
    s.grid(P, close_v=True)


def turned(s, profile, c=(0, 0), z=0.0, depth=0.6, nv=48):
    """Upright turned object (cup, candle, tower) seen from the front: (radius, y) pairs."""
    pr = np.asarray(profile, float)
    b = np.linspace(0, TAU, nv, endpoint=False)
    P = np.stack([c[0] + pr[:, :1] * np.cos(b), np.repeat(c[1] + pr[:, 1:], nv, 1),
                  z + pr[:, :1] * np.sin(b) * depth], -1)
    s.grid(P[:, ::-1], close_v=True)


def boss(s, outline, z=0.0, h=0.05, edge=0.8):
    """Chiselled plate raised from any outline that its centre can see."""
    o = np.asarray(outline, float)
    c = o.mean(0)
    rows = [(1.0, -0.03), (1.0, h * 0.55), (0.5 + 0.5 * edge, h * 0.92), (edge * 0.7, h), (0.001, h)]
    s.grid(np.stack([np.column_stack([c + (o - c) * f, np.full(len(o), z + dz)]) for f, dz in rows]), close_v=True)


def box(s, x0, y0, x1, y1, z=0.0, h=0.05):
    t = np.linspace(0, 1, 7)[:-1]
    P = [np.column_stack([a + (b - a) * t for a, b in ((p[0], q[0]), (p[1], q[1]))])
         for p, q in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0)))]
    boss(s, np.vstack(P), z, h, 0.94)


def lathe(s, c, profile, nv=160):
    """Revolve (radius, height) pairs about a centre."""
    pr = np.asarray(profile, float)
    b = np.linspace(0, TAU, nv, endpoint=False)
    P = np.stack([c[0] + pr[:, :1] * np.cos(b), c[1] + pr[:, :1] * np.sin(b),
                  np.repeat(pr[:, 1:], nv, 1)], -1)
    s.grid(P, close_v=True)


def ring(s, c, R, r, z=0.0, squash=1.0, n=200):
    a = np.linspace(0, TAU, n, endpoint=False)
    tube(s, np.column_stack([c[0] + R * np.cos(a), c[1] + R * np.sin(a)]), r, z, squash, close=True)


def bead_ring(s, c, R, r, count, z=0.0):
    for i in range(count):
        a = TAU * i / count
        ball(s, (c[0] + R * math.cos(a), c[1] + R * math.sin(a)), r, z, nu=9, nv=14)


def volute(start, angle, size, turns=1.35, hand=1, n=90, tight=0.26):
    """Scroll path that leaves `start` along `angle` and winds into an eye."""
    t = np.linspace(0, 1, n)
    th = angle + hand * TAU * turns * t ** 1.25
    speed = size * (1 - t) ** 1.05 + size * tight * 0.12
    dx, dy = np.cos(th) * speed, np.sin(th) * speed
    k = turns * 4.4 / n
    x = start[0] + np.concatenate([[0], np.cumsum(dx[:-1])]) * k
    y = start[1] + np.concatenate([[0], np.cumsum(dy[:-1])]) * k
    return np.column_stack([x, y]), th


def scroll(s, start, angle, size, hand=1, turns=1.35, r=0.045, z=0.05,
           leaves=6, leaf=0.34, inner=True):
    """Volute bar clad on its outer edge with overlapping acanthus lobes."""
    P, th = volute(start, angle, size, turns, hand)
    n = len(P)
    t = np.linspace(0, 1, n)
    tube(s, P, r * (1.0 - 0.55 * t), z + 0.035 * t, squash=1.15)
    ball(s, P[-1], r * 1.35, z + 0.055)
    for i in range(leaves):
        f = 0.03 + 0.62 * (i / max(1, leaves - 1)) ** 0.95
        k = int(f * (n - 1))
        L = leaf * size * (1.0 - 0.55 * f)
        leaflet(s, P[k], th[k] - hand * 0.72, L, L * 0.62, bend=hand * 1.35,
                z=z - 0.02 + 0.004 * i, h=0.075 * size, arch=0.06 * size, tip=0.80, blunt=0.6,
                flutes=4, groove=0.42, nv=29)
        if inner and i % 2 == 0 and f < 0.4:
            leaflet(s, P[k], th[k] + hand * 0.62, L * 0.6, L * 0.32, bend=-hand * 0.8,
                    z=z - 0.02, h=0.04 * size, arch=0.03 * size)


def acanthus(s, start, angle, length, width, pairs=5, bend=0.0, z=0.03, h=0.06):
    """Carved acanthus: broad fluted lobes, each overlapping the one before."""
    n = 80
    t = np.linspace(0, 1, n)
    th = angle + bend * t
    P = np.column_stack([start[0] + np.concatenate([[0], np.cumsum(np.cos(th[:-1]))]) * length / n,
                         start[1] + np.concatenate([[0], np.cumsum(np.sin(th[:-1]))]) * length / n])
    pairs = max(3, pairs - 1)
    for i in range(pairs):
        f = 0.60 * i / (pairs - 1)
        k = int(f * (n - 1))
        L = width * (1.02 + 0.30 * math.sin(math.pi * min(1, f * 1.5)) - 0.55 * f)
        for sgn in (-1, 1):
            leaflet(s, P[k], th[k] + sgn * (0.88 - 0.55 * f), L, L * 0.74, bend=-sgn * 0.95,
                    z=z + 0.010 * i, h=h, arch=h * 0.75, tip=0.92, blunt=0.55, flutes=4,
                    groove=0.42, nu=34, nv=33)
    leaflet(s, P[int(0.46 * n)], th[int(0.46 * n)], length * 0.56, width * 0.70, bend=bend * 0.45,
            z=z + 0.010 * pairs, h=h * 1.1, arch=h * 0.8, tip=0.70, blunt=0.7, flutes=4, groove=0.45,
            nu=40, nv=33)
    tube(s, P[:int(0.72 * n)], np.linspace(0.026, 0.007, int(0.72 * n)) * (width / 0.30), z + h * 1.05)


def rosette(s, c, R, petals=8, z=0.05, h=0.05):
    for layer, (scale, dz) in enumerate(((1.0, 0.0), (0.68, 0.035))):
        for i in range(petals):
            a = TAU * (i + 0.5 * layer) / petals
            leaflet(s, (c[0] + math.cos(a) * R * 0.18, c[1] + math.sin(a) * R * 0.18), a,
                    R * 0.86 * scale, R * 0.60 * scale, z=z + dz, h=h, arch=h * 0.6, tip=0.8)


# ----------------------------------------------------------------- render

def camera(cx, cy, w, h, px_per_unit):
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = max(w, h)
    cam.clip_end = 100
    ob = bpy.data.objects.new("cam", cam)
    ob.location = (cx, cy, 20)
    bpy.context.collection.objects.link(ob)
    sc.camera = ob
    sc.render.resolution_x = round(w * px_per_unit)
    sc.render.resolution_y = round(h * px_per_unit)
    sc.render.resolution_percentage = 100


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, path)
    bpy.ops.render.render(write_still=True)


def render_normals(path):
    """Second pass: surface direction encoded as colour, for live relighting."""
    sc = bpy.context.scene
    m, nt, out = _mat("normals")
    g = nt.nodes.new("ShaderNodeNewGeometry")
    mul = nt.nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY_ADD"
    mul.inputs[1].default_value = (0.5, 0.5, 0.5)
    mul.inputs[2].default_value = (0.5, 0.5, 0.5)
    e = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(g.outputs["Normal"], mul.inputs[0])
    nt.links.new(mul.outputs[0], e.inputs["Color"])
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    keep = (sc.view_settings.view_transform, sc.view_settings.look, sc.cycles.samples)
    bpy.context.view_layer.material_override = m
    sc.view_settings.look = "None"
    sc.view_settings.view_transform = "Raw"
    sc.cycles.samples = 16
    sc.cycles.use_denoising = False
    render(path)
    bpy.context.view_layer.material_override = None
    sc.view_settings.view_transform, sc.view_settings.look, sc.cycles.samples = keep
    sc.cycles.use_denoising = True
