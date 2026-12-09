"""Rebuild the Novum PNG logo as a sharp SVG: fitted circles for the mark, traced outlines for the wordmark."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure

src, out_dir = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert("RGBA")).astype(int)
H, W = im.shape[:2]
rgb, a = im[..., :3], im[..., 3]

def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)])

def near(colors, tol=18):
    m = np.zeros((H, W), bool)
    for c in colors:
        m |= (np.abs(rgb - hexc(c)).sum(-1) < tol) & (a > 200)
    return m

def fit_circle(mask, outer_only):
    """Least-squares circle through the mask's boundary (optionally only where it meets transparency)."""
    edge = mask & ~ndimage.binary_erosion(mask)
    if outer_only:
        edge &= ndimage.binary_dilation(a < 20, iterations=2)
    ys, xs = np.nonzero(edge)
    A = np.c_[2 * xs, 2 * ys, np.ones(len(xs))]
    b = xs**2 + ys**2
    cx, cy, c = np.linalg.lstsq(A, b, rcond=None)[0]
    return cx + 0.5, cy + 0.5, np.sqrt(c + cx**2 + cy**2) + 0.5

mark = (slice(None), slice(0, 430))
def only_mark(m):
    out = np.zeros_like(m)
    out[mark] = m[mark]
    return out

AQUA_OVER = {"blue": "#1f8f9d", "sun": "#b0b24f", "navy": "#354959", "deep": "#216677"}
BASE = {"blue": "#5397b5", "sun": "#fbd03b", "deep": "#396887", "navy": "#313f55"}
circles = {}
for k, col in BASE.items():
    circles[k] = fit_circle(only_mark(near([col, AQUA_OVER[k]])), outer_only=True)
# The aqua circle's edge is where its family of colours meets a base colour or transparency.
_aq = only_mark(near(["#a9d5d3", *AQUA_OVER.values()]))
_border = ndimage.binary_dilation(only_mark(near(list(BASE.values()))) | (a < 20), iterations=2)
_edge = _aq & ~ndimage.binary_erosion(_aq) & _border
_ys, _xs = np.nonzero(_edge)
_A = np.c_[2 * _xs, 2 * _ys, np.ones(len(_xs))]
_cx, _cy, _c = np.linalg.lstsq(_A, _xs**2 + _ys**2, rcond=None)[0]
circles["aqua"] = (_cx + 0.5, _cy + 0.5, np.sqrt(_c + _cx**2 + _cy**2) + 0.5)
for k, (x, y, r) in circles.items():
    print(f"{k:5s} cx={x:7.2f} cy={y:7.2f} r={r:6.2f}", file=sys.stderr)

def C(k, fill, extra=""):
    x, y, r = circles[k]
    return f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="{fill}"{extra}/>'

# z-order seen in the PNG: navy is drawn over the lower blue circle.
defs = "".join(f'<clipPath id="nv-{k}">{C(k, "#000")}</clipPath>' for k in AQUA_OVER)
parts = [C("blue", BASE["blue"]), C("sun", BASE["sun"]), C("deep", BASE["deep"]), C("navy", BASE["navy"]), C("aqua", "#a9d5d3")]
parts += [C("aqua", AQUA_OVER[k], f' clip-path="url(#nv-{k})"') for k in ["blue", "sun", "deep", "navy"]]

# Wordmark: trace alpha contours (sub-pixel) and simplify.
def trace(y0, y1):
    alpha = np.zeros((H + 2, W + 2))
    alpha[1:-1, 1:-1][y0:y1, 440:] = a[y0:y1, 440:] / 255.0
    d = []
    for cnt in measure.find_contours(alpha, 0.5):
        cnt = measure.approximate_polygon(cnt, tolerance=0.35)
        if len(cnt) < 3:
            continue
        pts = [f"{x - 0.5:.2f} {y - 0.5:.2f}" for y, x in cnt]
        d.append("M" + "L".join(pts) + "Z")
    return "".join(d)

word = trace(0, 270)
tag = trace(270, H)

def svg(word_col, tag_col, mark_on=True):
    body = (f"<defs>{defs}</defs>" + "".join(parts) if mark_on else "") + (
        f'<path fill="{word_col}" fill-rule="evenodd" d="{word}"/><path fill="{tag_col}" fill-rule="evenodd" d="{tag}"/>'
    )
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="Novum Pharmaceutical Research Services">{body}</svg>\n'

open(f"{out_dir}/novum-logo.svg", "w").write(svg("#313f55", "#396887"))
open(f"{out_dir}/novum-logo-white.svg", "w").write(svg("#ffffff", "#a9d5d3"))
mx = max(x + r for x, y, r in circles.values()) + 2
my = max(y + r for x, y, r in circles.values()) + 2
mark_svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {mx:.0f} {my:.0f}"><defs>{defs}</defs>{"".join(parts)}</svg>\n'
open(f"{out_dir}/novum-mark.svg", "w").write(mark_svg)
print("ok", len(word), len(tag), file=sys.stderr)
