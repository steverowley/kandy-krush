"""Turn a generated 4x4 pose sheet into the game's sprite sheet and its bloom.

    python scripts/slice_sheet.py <sheet.png> <name> [options]

      --redraw file.png 9,10,11   replace poses with ones from a 3x2 sheet whose
                                  first pose is the idle (it sets the scale); the
                                  list says where poses 2 to 6 go, "-" to skip
      --tilt 9=2:-24              make pose 9 by leaning pose 2 back 24 degrees
      --preview file.png

Writes src/art/img/<name>.webp (16 poses, one scale, feet on one line) and
src/art/img/<name>-glow.webp (a blurred copy of only the red eyes).
Pose order is documented in src/art/clips.ts. Needs Pillow, numpy, scipy.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

CELL = 480
OUT = Path(__file__).resolve().parent.parent / "src" / "art" / "img"


def cut_poses(sheet: str, cols: int, rows: int):
    """Cut a sheet into its poses, each with its box on the sheet."""
    im = Image.open(sheet).convert("RGBA")
    if im.width > 2880:
        im = im.resize((2880, round(im.height * 2880 / im.width)), Image.LANCZOS)
    pixels = np.array(im)
    alpha = pixels[..., 3]
    cw, ch = im.width / cols, im.height / rows

    # Whole pieces go to the cell their middle is in, so a raised spoon that
    # strays over a cell's edge isn't cut off.
    solid = alpha > 40
    labels, n = nd.label(solid, structure=np.ones((3, 3)))
    ids = range(1, n + 1)
    sizes = nd.sum(solid, labels, ids)
    centres = nd.center_of_mass(solid, labels, ids)
    cells: dict[int, list[int]] = {i: [] for i in range(cols * rows)}
    for i, box in enumerate(nd.find_objects(labels)):
        if sizes[i] < 30:
            continue
        cy, cx = centres[i]
        cell = min(rows - 1, int(cy / ch)) * cols + min(cols - 1, int(cx / cw))
        cells[cell].append(i + 1)
        h, w = box[0].stop - box[0].start, box[1].stop - box[1].start
        if h > ch * 1.15 or w > cw * 1.2:
            print(f"  warning: pose {cell} has a {w}x{h} piece; two poses may touch")

    poses = []
    for i, parts in cells.items():
        if not parts:
            raise SystemExit(f"{sheet}: pose {i} is empty")
        mask = nd.binary_dilation(np.isin(labels, parts), iterations=2)
        cut = pixels.copy()
        cut[..., 3] = np.where(mask, alpha, 0)
        box = Image.fromarray((mask * 255).astype("uint8")).getbbox()
        poses.append((Image.fromarray(cut).crop(box), box))
    return poses, cw, ch


def main(sheet, name, redraw=None, tilt=(), preview=None) -> None:
    poses, cw, ch = cut_poses(sheet, 4, 4)
    floor = [max(poses[r * 4 + c][1][3] for c in range(4)) for r in range(4)]
    lift = [box[3] - floor[i // 4] for i, (_, box) in enumerate(poses)]
    drift = [(b[0] + b[2]) / 2 - (i % 4 + 0.5) * cw for i, (_, b) in enumerate(poses)]

    if redraw:
        fresh, _, _ = cut_poses(redraw[0], 3, 2)
        size = poses[0][0].height / fresh[0][0].height
        for (pose, box), to in zip(fresh[1:], redraw[1].split(",")):
            if to == "-":
                continue
            grown = pose.resize(
                (round(pose.width * size), round(pose.height * size)), Image.LANCZOS
            )
            poses[int(to)] = (grown, box)
            lift[int(to)] = drift[int(to)] = 0
    for rule in tilt:
        to, rest = rule.split("=")
        source, degrees = rest.split(":")
        leaned = poses[int(source)][0].rotate(-float(degrees), Image.BICUBIC, expand=True)
        poses[int(to)] = (leaned.crop(leaned.getbbox()), poses[int(to)][1])
        lift[int(to)] = drift[int(to)] = 0

    scale = min(
        (CELL - 16) / max(p.width for p, _ in poses),
        (CELL - 16) / max(p.height - lift[i] for i, (p, _) in enumerate(poses)),
    )
    atlas = Image.new("RGBA", (CELL * 4, CELL * 4))
    for i, (pose, _) in enumerate(poses):
        small = pose.resize(
            (max(1, round(pose.width * scale)), max(1, round(pose.height * scale))),
            Image.LANCZOS,
        )
        shift = drift[i] * scale * 0.5
        x = min(max(CELL / 2 + shift - small.width / 2, 4), CELL - 4 - small.width)
        y = max(4, CELL - 8 - small.height + lift[i] * scale)
        atlas.paste(small, (i % 4 * CELL + round(x), i // 4 * CELL + round(y)))
    atlas.save(OUT / f"{name}.webp", quality=82, method=6, alpha_quality=90)

    # Bloom: small round reds are eyes; cloaks, tongues and chalk marks aren't.
    c = np.array(atlas).astype(int)
    red = (c[..., 0] > 170) & (c[..., 1] < 95) & (c[..., 2] < 95) & (c[..., 3] > 200)
    red = nd.binary_closing(red, iterations=3)
    labels, _ = nd.label(red)
    eyes = np.zeros_like(red)
    for i, box in enumerate(nd.find_objects(labels)):
        blob = labels[box] == i + 1
        h, w = blob.shape
        if 90 < blob.sum() < 3200 and 0.45 < w / h < 2.2 and blob.mean() > 0.58:
            eyes[box] |= blob
    small = Image.fromarray((eyes * 255).astype("uint8")).resize((CELL, CELL), Image.LANCZOS)
    light = np.array(small).astype(float)
    halo = nd.gaussian_filter(light, 1.2) * 0.25 + nd.gaussian_filter(light, 4) * 0.75
    glow = np.zeros((CELL, CELL, 4), dtype="uint8")
    glow[...] = (255, 60, 44, 0)
    glow[..., 3] = np.clip(halo, 0, 150)
    glow_im = Image.fromarray(glow)
    glow_im.save(OUT / f"{name}-glow.webp", quality=80, method=6)

    print(f"{name}: scale {scale:.2f}, {(OUT / f'{name}.webp').stat().st_size // 1024} KB")
    if preview:
        view = Image.new("RGB", atlas.size, (26, 26, 26))
        view.paste(atlas, (0, 0), atlas)
        big = glow_im.resize(atlas.size)
        view.paste(big, (0, 0), big)
        view.resize((900, 900)).save(preview)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("sheet")
    cli.add_argument("name")
    cli.add_argument("--redraw", nargs=2)
    cli.add_argument("--tilt", nargs="*", default=[])
    cli.add_argument("--preview")
    main(**vars(cli.parse_args()))
