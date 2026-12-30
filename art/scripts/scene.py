"""The nave. usage: Blender -b -P scene.py -- <wide|tall> [height_px] [samples] [guide]

With `guide` it renders the same view as data for the live nave:
red = nearness (1 at the lens, 0 far away), green = polished floor, blue = flame (1) or glass (0.5).
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403
from kit import _mat  # noqa: E402


def stone(name, colour, rough=0.6, vein=None):
    m, nt, out = _mat(name)
    N, L = nt.nodes, nt.links
    p = N.new("ShaderNodeBsdfPrincipled")
    n = N.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 3.0
    n.inputs["Detail"].default_value = 9.0
    r = N.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.32, (*[c * 0.35 for c in colour], 1)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 0.70, (*colour, 1)
    g = N.new("ShaderNodeNewGeometry")
    L.new(g.outputs["Position"], n.inputs["Vector"])
    L.new(n.outputs["Fac"], r.inputs["Fac"])
    tint = r.outputs["Color"]
    if vein:  # gold threads where a warped noise crosses its middle
        w = N.new("ShaderNodeTexNoise")
        w.inputs["Scale"].default_value, w.inputs["Detail"].default_value, w.inputs["Distortion"].default_value = 0.55, 6.0, 1.6
        L.new(g.outputs["Position"], w.inputs["Vector"])
        k = N.new("ShaderNodeValToRGB")
        for at, v in ((0.488, 0), (0.5, 1), (0.512, 0)):
            el = k.color_ramp.elements.new(at)
            el.color = (v, v, v, 1)
        k.color_ramp.elements[0].color = k.color_ramp.elements[-1].color = (0, 0, 0, 1)
        L.new(w.outputs["Fac"], k.inputs["Fac"])
        mix = N.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["B"].default_value = (*vein, 1)
        L.new(k.outputs["Color"], mix.inputs["Factor"])
        L.new(tint, mix.inputs["A"])
        L.new(k.outputs["Color"], p.inputs["Metallic"])
        tint = mix.outputs["Result"]
    L.new(tint, p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    b = N.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = 0.35
    b.inputs["Distance"].default_value = 0.05
    L.new(n.outputs["Fac"], b.inputs["Height"])
    L.new(b.outputs["Normal"], p.inputs["Normal"])
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


def light(name, colour, strength):
    m, nt, out = _mat(name)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value, e.inputs["Strength"].default_value = (*colour, 1), strength
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    return m


def point(p, colour, watts, size=0.15):
    d = bpy.data.lights.new("l", "POINT")
    d.color, d.energy, d.shadow_soft_size = colour, watts, size
    o = bpy.data.objects.new("l", d)
    o.location = p
    bpy.context.collection.objects.link(o)


def arch(x0, x1, y, spring, rise, n=36):
    """Two-centred pointed arch in the XZ plane."""
    w = x1 - x0
    t = np.linspace(0, 1, n)
    left = np.column_stack([x0 + w / 2 * (1 - np.cos(t * math.pi / 2)) ** 0.92, np.full(n, y), spring + rise * np.sin(t * math.pi / 2)])
    right = left[::-1] * [-1, 1, 1] + [x0 + x1, 0, 0]
    return np.vstack([left, right[1:]])


def bar(s, P, r, seg=10):
    P = np.asarray(P, float)
    d = np.gradient(P, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    ref = np.where(np.abs(d[:, 1:2]) < 0.9, [[0, 1.0, 0]], [[1.0, 0, 0]])
    a = np.cross(d, ref)
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    b = np.cross(d, a)
    t = np.linspace(0, TAU, seg, endpoint=False)
    s.grid(P[:, None] + r * (a[:, None] * np.cos(t)[None, :, None] + b[:, None] * np.sin(t)[None, :, None]), close_v=True)


def column(s, trim, x, y, h):
    for i in range(8):  # clustered shafts
        a = TAU * i / 8
        px, py = x + 0.30 * math.cos(a), y + 0.30 * math.sin(a)
        bar(s, [(px, py, 0), (px, py, h * 0.5), (px, py, h)], 0.13)
    for prof, tgt in (([(0.62, 0), (0.62, 0.35), (0.52, 0.45), (0.52, 0.7), (0.44, 0.8), (0.40, 0.85)], s),
                      ([(0.40, h - 0.5), (0.47, h - 0.46), (0.42, h - 0.40), (0.50, h - 0.15), (0.62, h), (0.62, h + 0.1), (0.3, h + 0.12)], trim)):
        b = np.linspace(0, TAU, 40, endpoint=False)
        pr = np.array(prof)
        tgt.grid(np.stack([x + pr[:, :1] * np.cos(b), y + pr[:, :1] * np.sin(b), np.repeat(pr[:, 1:], 40, 1)], -1), close_v=True)


a = script_args()
tall = a[0] == "tall"
H = int(a[1]) if len(a) > 1 else 400
sc = reset(int(a[2]) if len(a) > 2 else 48)
sc.render.film_transparent = False
sc.world.node_tree.nodes.clear()
o = sc.world.node_tree.nodes.new("ShaderNodeOutputWorld")
bg = sc.world.node_tree.nodes.new("ShaderNodeBackground")
bg.inputs["Color"].default_value = (*COURT["dark"], 1)
bg.inputs["Strength"].default_value = 0.35
sc.world.node_tree.links.new(bg.outputs[0], o.inputs[0])

st, trim, glass, wax_, fire = Sculpt(), Sculpt(), Sculpt(), Sculpt(), Sculpt()
half, bay, bays, h = 2.9, 3.6, 5, 5.4
end = bays * bay
for sg in (-1, 1):
    for i in range(bays + 1):
        column(st, trim, sg * half, i * bay, h)
    for i in range(bays):
        A = arch(0, bay, 0, h, 2.0)
        P = np.column_stack([np.full(len(A), sg * half), i * bay + A[:, 0], A[:, 2]])
        bar(st, P, 0.20)
        bar(trim, P - [sg * 0.17, 0, 0.10], 0.05)
    st.grid(np.array([[(sg * 6.2, -4, 0), (sg * 6.2, end, 0)], [(sg * 6.2, -4, 12), (sg * 6.2, end, 12)]], float))
for i in range(bays + 1):
    A = arch(-half, half, i * bay, h, 3.7)
    bar(st, A, 0.17)
    bar(trim, A - [0, 0.15, 0.07], 0.035)
for i in range(bays):
    for sg in (-1, 1):  # vault ribs cross over each bay
        A = arch(-half, half, 0, h, 3.7)
        t = np.linspace(0, 1, len(A))
        bar(st, np.column_stack([A[:, 0], i * bay + (t if sg > 0 else 1 - t) * bay, A[:, 2]]), 0.09)
A = arch(-half, half, 0, h, 3.72)
st.grid(np.stack([np.column_stack([A[:, 0] * 1.02, np.full(len(A), y), A[:, 2] + 0.12]) for y in np.linspace(-4, end, 12)]))
st.grid(np.array([[(-7, end + 0.5, 0), (7, end + 0.5, 0)], [(-7, end + 0.5, 12), (7, end + 0.5, 12)]], float))

y = end + 0.38  # great window: rose above five lancets
cz, R = 6.5, 1.75
for i in range(12):
    a0, a1 = TAU * (i + 0.09) / 12, TAU * (i + 0.91) / 12
    for r0, r1 in ((0.42, 0.98), (1.06, R)):
        t = np.linspace(a0, a1, 10)
        glass.grid(np.stack([np.column_stack([r * np.cos(t), np.full(10, y), cz + r * np.sin(t)]) for r in (r0, r1)]))
for r, th in ((R + 0.08, 0.11), (1.02, 0.05), (0.36, 0.06)):
    t = np.linspace(0, TAU, 90)
    bar(trim, np.column_stack([r * np.cos(t), np.full(90, y - 0.05), cz + r * np.sin(t)]), th)
for i in range(5):
    x = (i - 2) * 0.86
    A = arch(x - 0.33, x + 0.33, y, 3.35 - abs(i - 2) * 0.1, 0.65, 14)
    glass.grid(np.stack([A, A * [1, 1, 0] + [0, 0, 1.3]]))
    bar(trim, np.vstack([[(x - 0.36, y - 0.04, 1.3)], arch(x - 0.36, x + 0.36, y - 0.04, 3.35 - abs(i - 2) * 0.1, 0.70, 14), [(x + 0.36, y - 0.04, 1.3)]]), 0.05)

rng = np.random.default_rng(7)
for sg in (-1, 1):
    for i in range(bays + 1):
        for k in range(7):
            x = sg * (half - 0.72 - 0.16 * rng.random() - (0.16 if k % 2 else 0))
            yy, hh = i * bay - 0.45 + 0.15 * k, 0.25 + 0.55 * rng.random()
            bar(wax_, [(x, yy, 0), (x, yy, hh / 2), (x, yy, hh)], 0.052)
            b = np.linspace(0, TAU, 10, endpoint=False)
            pr = np.array([(0.004, 0.02), (0.026, 0.07), (0.018, 0.13), (0.002, 0.21)])
            fire.grid(np.stack([x + pr[:, :1] * np.cos(b), yy + pr[:, :1] * np.sin(b), hh + np.repeat(pr[:, 1:], 10, 1)], -1), close_v=True)
        point((sg * (half - 1.0), i * bay, 1.05), *COURT["candle"], 0.2)
st.emit("stone", stone("stone", COURT["stone"], COURT["polish"], COURT["vein"]))
trim.emit("trim", gold("trim", rough=0.34 + COURT["rough"], cavity=0.2, scale=4))
glass.emit("glass", stained_glass("glass", True, deep=COURT["pane"]))
wax_.emit("wax", tallow())
fire.emit("fire", light("fire", COURT["fire"], 14))
fl = Sculpt()
fl.grid(np.array([[(-7, -5, 0), (-7, end + 1, 0)], [(7, -5, 0), (7, end + 1, 0)]], float))
fl.emit("floor", stone("marble", COURT["floor"], 0.16, COURT["vein"]))
point((0, end - 1.6, 5.6), *COURT["window"], 1.2)
point((0, end - 6, 7.5), *COURT["vault"], 1.0)

cam = bpy.data.cameras.new("cam")
cam.sensor_fit = "VERTICAL"
cam.lens = 25 if tall else 27
cam.sensor_height = 24
ob = bpy.data.objects.new("cam", cam)
ob.location = (0, -3.2, 1.75)
ob.rotation_euler = (math.radians(90 + (13 if tall else 9)), 0, 0)
bpy.context.collection.objects.link(ob)
sc.camera = ob
sc.render.resolution_y = H
sc.render.resolution_x = round(H * (0.56 if tall else 1.78))
sc.render.image_settings.color_mode = "RGB"
if a[-1] != "guide":
    render(f"scene-{a[0]}.png")
else:
    for name, (g, b) in {"stone": (0, 0), "trim": (0, 0), "glass": (0, 0.5), "wax": (0, 0), "fire": (0, 1), "floor": (1, 0)}.items():
        m, nt, out = _mat(f"guide-{name}")
        view = nt.nodes.new("ShaderNodeCameraData")
        near = nt.nodes.new("ShaderNodeMapRange")
        near.inputs["From Min"].default_value, near.inputs["From Max"].default_value = 2.0, end + 4
        near.inputs["To Min"].default_value, near.inputs["To Max"].default_value = 1, 0
        mix = nt.nodes.new("ShaderNodeCombineColor")
        mix.inputs["Green"].default_value, mix.inputs["Blue"].default_value = g, b
        e = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(view.outputs["View Z Depth"], near.inputs["Value"])
        nt.links.new(near.outputs["Result"], mix.inputs["Red"])
        nt.links.new(mix.outputs[0], e.inputs["Color"])
        nt.links.new(e.outputs[0], out.inputs["Surface"])
        for ob in bpy.data.objects:
            if ob.type == "MESH" and ob.data.materials and ob.data.materials[0].name.split(".")[0] in (name, {"floor": "marble", "wax": "tallow"}.get(name)):
                ob.data.materials[0] = m
    sc.view_settings.view_transform = "Raw"
    sc.cycles.samples = 16
    sc.cycles.use_denoising = False
    render(f"scene-{a[0]}-guide.png")
