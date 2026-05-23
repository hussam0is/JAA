#!/usr/bin/env python3
"""
Skoda Octavia Mk4 – Rear Trunk Spoiler STL Generator
=====================================================
Generates a 3-D printable STL model of a ducktail/lip spoiler
sized for the Skoda Octavia Mk4 (2020-present).

Official car dimensions (Skoda press data):
  Overall length  : 4698 mm
  Overall width   : 1829 mm
  Overall height  : 1470 mm
  Wheelbase       : 2686 mm
  Trunk-lid width : ~1380 mm  (estimated from body proportions)

Spoiler anatomy:
  ┌──────────────────────────────────────────┐
  │            BLADE  (aerofoil wing)        │
  └──────┬───────────────────────┬───────────┘
         │  pedestal L           │  pedestal R
  ═══════╧═══════════════════════╧═══════════  ← trunk lid surface
         [flange L]             [flange R]

Output : skoda_octavia_mk4_spoiler.stl
Requires: pip install numpy numpy-stl
"""

import numpy as np
from stl import mesh

# ── Official Skoda Octavia Mk4 reference dimensions (mm) ──────────────────
CAR_WIDTH   = 1829   # body width (excl. mirrors)
CAR_LENGTH  = 4698
CAR_HEIGHT  = 1470
WHEELBASE   = 2686

# ── Derived trunk-lid estimate ─────────────────────────────────────────────
# Trunk lid spans ~75.6 % of body width based on body-in-white proportions.
TRUNK_WIDTH = int(CAR_WIDTH * 0.756)  # ≈ 1383 mm

# ── Blade geometry ─────────────────────────────────────────────────────────
SPAN        = int(TRUNK_WIDTH * 0.915)  # ≈ 1265 mm  (left ↔ right, Y-axis)
CHORD       = 230                       # mm   (front ↔ rear,  X-axis)
THICKNESS   = 44                        # mm   max aerofoil thickness (~19 % chord)
AOA_DEG     = 11                        # degrees – slight upward angle of attack

# ── Pedestal geometry (2× symmetric about centreline) ─────────────────────
PED_HEIGHT  = 74     # mm – pedestal height above trunk surface  (Z-axis)
PED_DEPTH   = 54     # mm – pedestal fore-aft depth
PED_THICK   = 22     # mm – pedestal lateral (Y) wall thickness
PED_INSET   = 310    # mm – distance from each blade end to pedestal centre

# ── Mounting flange geometry (one per pedestal) ───────────────────────────
BASE_L      = 130    # mm – flange fore-aft length
BASE_W      = 92     # mm – flange span-wise width
BASE_H      = 7      # mm – flange plate thickness (sits below z=0)

# ── Resolution ────────────────────────────────────────────────────────────
NP          = 48     # sample points per half-profile (total closed loop = 2*NP-2)


# ══════════════════════════════════════════════════════════════════════════
#  Geometry helpers
# ══════════════════════════════════════════════════════════════════════════

def naca_profile(chord: float, thickness: float) -> np.ndarray:
    """
    Closed NACA 00-series aerofoil profile in the XZ plane.
    Returns (2*NP-2, 2) array of (x, z) coordinates.
    Traversal order: upper surface LE→TE, then lower surface TE→LE.
    """
    t = np.linspace(0.0, 1.0, NP)
    # NACA 4-digit symmetric thickness distribution
    yt = 5.0 * (thickness / chord) * (
          0.2969 * np.sqrt(t)
        - 0.1260 * t
        - 0.3516 * t ** 2
        + 0.2843 * t ** 3
        - 0.1015 * t ** 4
    )
    upper = np.column_stack([ t       * chord,  yt       * chord])
    lower = np.column_stack([ t[::-1] * chord, -yt[::-1] * chord])
    return np.vstack([upper, lower[1:-1]])   # (2*NP-2, 2)


def rotate_xz(pts_xz: np.ndarray, angle_deg: float) -> np.ndarray:
    """Rotate 2-D (x, z) points around the origin by angle_deg."""
    a = np.radians(angle_deg)
    R = np.array([[np.cos(a), -np.sin(a)],
                  [np.sin(a),  np.cos(a)]])
    return pts_xz @ R.T


def loft_rings(ring_a: np.ndarray, ring_b: np.ndarray) -> np.ndarray:
    """
    Build a closed cylindrical surface connecting two profile rings.
    ring_a, ring_b : (N, 3) – same vertex count, compatible winding.
    Returns (2*N, 3, 3) triangles.
    """
    N = len(ring_a)
    tris = []
    for i in range(N):
        j = (i + 1) % N
        tris.append([ring_a[i], ring_a[j], ring_b[i]])
        tris.append([ring_b[i], ring_a[j], ring_b[j]])
    return np.array(tris, dtype=np.float64)


def cap_fan(ring: np.ndarray, flip: bool = False) -> np.ndarray:
    """
    Fan-triangulate a flat end cap from the ring centroid.
    flip=True reverses winding (for the far-side cap).
    Returns (N, 3, 3) triangles.
    """
    c = ring.mean(axis=0)
    N = len(ring)
    tris = []
    for i in range(N):
        j = (i + 1) % N
        if flip:
            tris.append([c, ring[j], ring[i]])
        else:
            tris.append([c, ring[i], ring[j]])
    return np.array(tris, dtype=np.float64)


def make_box(x0, x1, y0, y1, z0, z1) -> np.ndarray:
    """Return 12 triangles forming a closed axis-aligned box."""
    v = np.array([
        [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
        [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ], dtype=np.float64)
    return np.array([
        [v[0], v[2], v[1]], [v[0], v[3], v[2]],   # bottom  (z=z0, -Z normal)
        [v[4], v[5], v[6]], [v[4], v[6], v[7]],   # top     (z=z1, +Z normal)
        [v[0], v[1], v[5]], [v[0], v[5], v[4]],   # front   (y=y0, -Y normal)
        [v[3], v[6], v[2]], [v[3], v[7], v[6]],   # back    (y=y1, +Y normal)
        [v[0], v[4], v[7]], [v[0], v[7], v[3]],   # left    (x=x0, -X normal)
        [v[1], v[2], v[6]], [v[1], v[6], v[5]],   # right   (x=x1, +X normal)
    ], dtype=np.float64)


# ══════════════════════════════════════════════════════════════════════════
#  Component builders
# ══════════════════════════════════════════════════════════════════════════

def build_blade() -> np.ndarray:
    """
    Wing blade: NACA 0019-like profile, extruded straight along the Y axis.
    The blade bottom sits at Z = PED_HEIGHT (top of the pedestals).
    """
    profile = naca_profile(CHORD, THICKNESS)        # (N, 2)  x, z
    profile = rotate_xz(profile, AOA_DEG)

    # Centre chord on X=0; shift Z so bottom of profile sits at Z=0
    profile[:, 0] -= CHORD / 2.0
    profile[:, 1] -= profile[:, 1].min()

    N = len(profile)
    z_offset = float(PED_HEIGHT)

    def make_ring(y_pos: float) -> np.ndarray:
        ring = np.zeros((N, 3), dtype=np.float64)
        ring[:, 0] = profile[:, 0]
        ring[:, 1] = y_pos
        ring[:, 2] = profile[:, 1] + z_offset
        return ring

    ring_L = make_ring(-SPAN / 2.0)
    ring_R = make_ring( SPAN / 2.0)

    side  = loft_rings(ring_L, ring_R)
    cap_L = cap_fan(ring_L, flip=False)
    cap_R = cap_fan(ring_R, flip=True)
    return np.vstack([side, cap_L, cap_R])


def build_pedestal(y_centre: float) -> np.ndarray:
    """Rectangular pedestal body connecting trunk surface to blade underside."""
    return make_box(
        -PED_DEPTH / 2.0, PED_DEPTH / 2.0,
        y_centre - PED_THICK / 2.0, y_centre + PED_THICK / 2.0,
        0.0, float(PED_HEIGHT),
    )


def build_flange(y_centre: float) -> np.ndarray:
    """Flat mounting flange that sits below the trunk surface (z < 0)."""
    return make_box(
        -BASE_L / 2.0, BASE_L / 2.0,
        y_centre - BASE_W / 2.0, y_centre + BASE_W / 2.0,
        -float(BASE_H), 0.0,
    )


# ══════════════════════════════════════════════════════════════════════════
#  Assembly
# ══════════════════════════════════════════════════════════════════════════

def build_spoiler() -> mesh.Mesh:
    ped_y = SPAN / 2.0 - PED_INSET   # Y-position of each pedestal centre

    all_tris = np.vstack([
        build_blade(),
        build_pedestal(-ped_y),
        build_pedestal( ped_y),
        build_flange(-ped_y),
        build_flange( ped_y),
    ])

    m = mesh.Mesh(np.zeros(len(all_tris), dtype=mesh.Mesh.dtype))
    m.vectors = all_tris
    m.update_normals()
    return m


# ══════════════════════════════════════════════════════════════════════════
#  Entry point
# ══════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    OUTPUT = "skoda_octavia_mk4_spoiler.stl"

    print("=" * 55)
    print("  Skoda Octavia Mk4 – Spoiler STL Generator")
    print("=" * 55)
    print(f"  Reference car width    : {CAR_WIDTH} mm")
    print(f"  Reference car length   : {CAR_LENGTH} mm")
    print(f"  Reference car height   : {CAR_HEIGHT} mm")
    print(f"  Estimated trunk width  : {TRUNK_WIDTH} mm")
    print()
    print(f"  Blade span             : {SPAN} mm")
    print(f"  Blade chord            : {CHORD} mm")
    print(f"  Blade max thickness    : {THICKNESS} mm  (~{THICKNESS/CHORD*100:.0f}% chord)")
    print(f"  Angle of attack        : {AOA_DEG}°")
    print(f"  Pedestal height        : {PED_HEIGHT} mm")
    print(f"  Mounting-flange size   : {BASE_L} × {BASE_W} mm")
    print()
    print("  Generating mesh …")

    spoiler = build_spoiler()
    spoiler.save(OUTPUT)

    verts = spoiler.vectors.reshape(-1, 3)
    ranges = {
        "X front↔rear (mm)" : (verts[:, 0].min(), verts[:, 0].max()),
        "Y left↔right (mm)" : (verts[:, 1].min(), verts[:, 1].max()),
        "Z down↔up    (mm)" : (verts[:, 2].min(), verts[:, 2].max()),
    }
    for label, (lo, hi) in ranges.items():
        print(f"  {label}: {lo:+.1f} → {hi:+.1f}   ({hi - lo:.1f} mm total)")

    n_tris = len(spoiler.vectors)
    print()
    print(f"  Triangles              : {n_tris}")
    print(f"  Saved → {OUTPUT}")
    print("=" * 55)
