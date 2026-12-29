#!/usr/bin/env python3
"""Measure a video's style: contact sheets, cuts, colour and camera motion.

Usage: measure.py VIDEO --out DIR
Needs ffmpeg, numpy and opencv-python-headless.
"""
import argparse
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np

FPS, W, H = 30, 180, 320      # analysis size; other shapes are padded
COLS, ROWS = 10, 6            # 60 frames = 2 seconds per sheet
GAP = 15                      # compare frames 0.5 s apart to catch slow moves
CUT = 0.5                     # histogram distance that counts as a hard cut


def frames(path):
    vf = (f"fps={FPS},scale={W}:{H}:force_original_aspect_ratio=decrease,"
          f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2")
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-vf", vf,
           "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as p:
        while len(buf := p.stdout.read(W * H * 3)) == W * H * 3:
            yield np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    if p.returncode:
        raise SystemExit(f"ffmpeg could not read {path}")


def camera(a, b):
    """Return (shift in % of width, zoom in %) from a to b, or None."""
    pts = cv2.goodFeaturesToTrack(a, 200, 0.01, 6)
    if pts is None or len(pts) < 12:
        return None
    new, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, pts, None)
    ok = ok.ravel() == 1
    if ok.sum() < 12:
        return None
    m, inliers = cv2.estimateAffinePartial2D(pts[ok], new[ok])
    if m is None or inliers.sum() < 0.3 * ok.sum():
        return None
    centre = np.array([W / 2, H / 2])
    shift = np.linalg.norm(m[:, :2] @ centre + m[:, 2] - centre)
    return 100 * shift / W, 100 * (np.hypot(m[0, 0], m[1, 0]) - 1)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video", type=Path)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    sheet, greys, stats, cuts = [], [], [], []
    sheets, prev = 0, None

    def save():
        nonlocal sheets
        cells = sheet + [np.zeros((H, W, 3), np.uint8)] * (COLS * ROWS - len(sheet))
        img = np.vstack([np.hstack(cells[r * COLS:(r + 1) * COLS]) for r in range(ROWS)])
        cv2.imwrite(str(args.out / f"sheet_{sheets:03d}.jpg"), img)
        sheets += 1
        sheet.clear()

    for i, f in enumerate(frames(args.video)):
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
        grey = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        hist = cv2.calcHist([hsv], [0, 1, 2], None, [12, 6, 6], [0, 180, 0, 256, 0, 256])
        cv2.normalize(hist, hist, 1, 0, cv2.NORM_L1)
        if prev is not None and cv2.compareHist(prev, hist, cv2.HISTCMP_BHATTACHARYYA) > CUT:
            cuts.append(i)
        prev = hist
        greys.append(grey)
        stats.append((grey.mean(), grey.std(), hsv[..., 1].mean(), np.percentile(grey, 1)))
        sheet.append(f)
        if len(sheet) == COLS * ROWS:
            save()
    if not stats:
        raise SystemExit("no video frames found")
    if sheet:
        save()

    moves = [camera(greys[i], greys[i + GAP]) for i in range(len(greys) - GAP)
             if not any(i < c <= i + GAP for c in cuts)]
    known = np.array([m for m in moves if m])
    moving = (known[:, 0] > 1) | (abs(known[:, 1]) > 1) if len(known) else None

    def summary(rows):
        keys = ("brightness", "contrast", "saturation", "darkest_1pct")
        return dict(zip(keys, np.mean(rows, axis=0).round(1).tolist()))

    edges = [0, *cuts, len(stats)]
    report = {
        "video": args.video.name,
        "seconds": round(len(stats) / FPS, 2),
        "frames": len(stats),
        "sheets": sheets,
        "hard_cuts_sec": [round(c / FPS, 2) for c in cuts],
        "overall_0_255": summary(stats),
        "shots": [{"start_sec": round(a / FPS, 2), **summary(stats[a:b])}
                  for a, b in zip(edges, edges[1:])],
        "camera_over_half_second": {
            "moving_share": round(float(moving.mean()), 2) if moving is not None else None,
            "median_shift_pct_width": round(float(np.median(known[:, 0])), 2) if len(known) else None,
            "median_zoom_pct": round(float(np.median(known[:, 1])), 2) if len(known) else None,
            "unmeasured_share": round(1 - len(known) / len(moves), 2) if moves else None,
            "note": "Estimate. Large moving characters can read as camera motion; check the sheets.",
        },
    }
    (args.out / "report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
