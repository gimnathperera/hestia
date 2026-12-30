"""Turn cut frames into a GIF of modest size.

A pixel keeps its value until it has changed enough to notice, so the shimmer of
a dark hall is not drawn again in every frame. One palette serves the whole film.

usage: python3 gif.py <folder of cut-*.png> <out.gif> <fps> <width> <x,y,w,h or -> [hold 0-255]
"""
import glob
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

folder, out, fps, width, crop = sys.argv[1:6]
hold = float(sys.argv[6]) if len(sys.argv) > 6 else 9
box = None if crop == "-" else [int(v) for v in crop.split(",")]
with tempfile.TemporaryDirectory() as tmp:
    shown = None
    for i, f in enumerate(sorted(glob.glob(os.path.join(folder, "cut-*.png")))):
        im = Image.open(f).convert("RGB")
        if box:
            im = im.crop((box[0], box[1], box[0] + box[2], box[1] + box[3]))
        im = im.resize((int(width), round(im.height * int(width) / im.width)), Image.LANCZOS)
        a = np.asarray(im).astype(np.int16)
        if shown is None:
            shown = a.copy()
        else:
            moved = np.abs(a - shown).max(-1) > hold
            shown[moved] = a[moved]
        Image.fromarray(shown.astype(np.uint8)).save(os.path.join(tmp, f"{i:04d}.png"), compress_level=1)
    graph = "split[a][b];[a]palettegen=max_colors=255:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", fps, "-i", os.path.join(tmp, "%04d.png"), "-filter_complex", graph, out], check=True)
print(os.path.basename(out), Image.open(out).size, os.path.getsize(out) // 1024, "KB")
