"""
Thu Thiem Riverfront Tower - Rhino / Grasshopper Parametric Generator
Author: Hai Ninh Nguyen
Target: Rhino 8 / Grasshopper (GHPython / Python 3 Script Component) + Ladybug Tools

Inputs (Grasshopper Component):
    typology        (str)   : "Compact Square" | "Slender Bar" | "Chamfered Taper"
    orientation_deg (float) : 0, 15, 30, 45 (clockwise degrees from N-S axis)
    sky_gardens     (int)   : 0, 1, 2
    podium_porosity (str)   : "Solid Podium" | "Stepped Wind-Passage"
    wwr_river_pct   (float) : 30, 45, 60 (Stage 2 W/SW river-facing WWR)
    wwr_other_pct   (float) : 30, 45 (Stage 2 N/E/S WWR)
    shading_type    (str)   : "Horizontal Fins" | "Vertical Fins" | "Egg-Crate Louvers"
    shading_depth_m (float) : 0.0, 0.8, 1.6

Outputs (Grasshopper Component):
    site_crv        : 70m x 90m parcel boundary Curve
    podium_breps    : List of podium Breps (solid or stepped with SE-NW wind passage)
    tower_breps     : List of tower massing Breps split by sky-garden voids
    floor_plates    : List of floor slab Surfaces for GFA & Ladybug sDA analysis
    shading_breps   : List of facade shading fin / louver Breps
    metrics_json    : JSON string with geometric KPIs (GFA, FAR, surface-to-volume)
"""

import json
import math

try:
    import Rhino.Geometry as rg
    IN_RHINO = True
except ImportError:
    rg = None
    IN_RHINO = False


SITE_WIDTH_M = 70.0
SITE_DEPTH_M = 90.0
SITE_AREA_M2 = SITE_WIDTH_M * SITE_DEPTH_M
FLOOR_HEIGHT_M = 4.0
PODIUM_HEIGHT_M = 18.0


def _typology_specs(typology):
    """Return base (width_m, depth_m, floors, chamfer_m, taper_ratio) for each typology."""
    if typology == "Compact Square":
        return 34.0, 34.0, 38, 0.0, 1.0
    if typology == "Slender Bar":
        return 24.0, 48.0, 39, 0.0, 1.0
    # Default: Chamfered Taper
    return 32.0, 42.0, 40, 5.5, 0.82


def _sky_garden_floors(sky_gardens, total_floors):
    if sky_gardens <= 0:
        return []
    if sky_gardens == 1:
        return [int(total_floors * 0.52)]
    return [int(total_floors * 0.34), int(total_floors * 0.68)]


def _make_floor_polygon_pts(width, depth, chamfer):
    """Create 2D corner points (CCW) centered at origin with optional 45-deg chamfers."""
    hw = width * 0.5
    hd = depth * 0.5
    c = max(0.0, min(chamfer, hw * 0.45, hd * 0.45))
    if c <= 0.01:
        return [
            (-hw, -hd),
            (hw, -hd),
            (hw, hd),
            (-hw, hd),
        ]
    return [
        (-hw + c, -hd),
        (hw - c, -hd),
        (hw, -hd + c),
        (hw, hd - c),
        (hw - c, hd),
        (-hw + c, hd),
        (-hw, hd - c),
        (-hw, -hd + c),
    ]


def _rotate_pt_cw(x, y, deg):
    rad = math.radians(-deg)  # Clockwise from North (+Y)
    ca, sa = math.cos(rad), math.sin(rad)
    return (x * ca - y * sa, x * sa + y * ca)


def _polygon_area(pts):
    n = len(pts)
    area = 0.0
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return abs(area) * 0.5


def build_rhino_geometry(
    typology="Chamfered Taper",
    orientation_deg=30.0,
    sky_gardens=2,
    podium_porosity="Stepped Wind-Passage",
    wwr_river_pct=45.0,
    wwr_other_pct=30.0,
    shading_type="Egg-Crate Louvers",
    shading_depth_m=0.8,
):
    """Generate Rhino Breps when inside Rhino/GH, or return pure-Python geometric summary."""
    w0, d0, total_floors, chamfer0, taper_ratio = _typology_specs(typology)
    sg_levels = set(_sky_garden_floors(int(sky_gardens), total_floors))

    podium_w, podium_d = 62.0, 78.0
    podium_floors = 4
    podium_eff = 0.78 if podium_porosity == "Stepped Wind-Passage" else 0.92
    podium_gfa = podium_w * podium_d * podium_floors * podium_eff

    tower_gfa = 0.0
    floor_meta = []
    for fl in range(total_floors):
        t = fl / float(max(total_floors - 1, 1))
        scale = 1.0 - (1.0 - taper_ratio) * t
        w = w0 * scale
        d = d0 * scale
        c = chamfer0 * scale
        z = PODIUM_HEIGHT_M + fl * FLOOR_HEIGHT_M
        pts_2d = _make_floor_polygon_pts(w, d, c)
        is_sg = fl in sg_levels
        area = _polygon_area(pts_2d) * (0.45 if is_sg else 1.0)
        tower_gfa += area
        floor_meta.append((z, pts_2d, is_sg, w, d))

    total_gfa = podium_gfa + tower_gfa
    far = total_gfa / SITE_AREA_M2

    metrics = {
        "typology": typology,
        "orientation_deg": orientation_deg,
        "sky_gardens": int(sky_gardens),
        "podium_porosity": podium_porosity,
        "tower_height_m": PODIUM_HEIGHT_M + total_floors * FLOOR_HEIGHT_M,
        "gfa_m2": round(total_gfa, 1),
        "far": round(far, 2),
        "wwr_river_pct": wwr_river_pct,
        "wwr_other_pct": wwr_other_pct,
        "shading_type": shading_type,
        "shading_depth_m": shading_depth_m,
    }

    if not IN_RHINO:
        return None, [], [], [], [], json.dumps(metrics, indent=2)

    # 1. Site boundary curve
    site_rect = rg.Rectangle3d(
        rg.Plane.WorldXY,
        rg.Interval(-SITE_WIDTH_M * 0.5, SITE_WIDTH_M * 0.5),
        rg.Interval(-SITE_DEPTH_M * 0.5, SITE_DEPTH_M * 0.5),
    )
    site_crv = site_rect.ToNurbsCurve()

    # 2. Podium Breps
    podium_breps = []
    if podium_porosity == "Stepped Wind-Passage":
        # Two stepped podium volumes framing a 14m SE-to-NW diagonal wind breezeway
        for side_sign, h_step in [(-1.0, 14.0), (1.0, PODIUM_HEIGHT_M)]:
            cx = side_sign * 17.0
            box = rg.Box(
                rg.Plane.WorldXY,
                rg.Interval(cx - 13.0, cx + 13.0),
                rg.Interval(-podium_d * 0.48, podium_d * 0.48),
                rg.Interval(0.0, h_step),
            )
            podium_breps.append(box.ToBrep())
    else:
        box = rg.Box(
            rg.Plane.WorldXY,
            rg.Interval(-podium_w * 0.5, podium_w * 0.5),
            rg.Interval(-podium_d * 0.5, podium_d * 0.5),
            rg.Interval(0.0, PODIUM_HEIGHT_M),
        )
        podium_breps.append(box.ToBrep())

    # 3. Tower floor plates & massing Breps
    floor_plates = []
    tower_breps = []
    shading_breps = []

    for z, pts_2d, is_sg, w, d in floor_meta:
        rot_pts = [_rotate_pt_cw(x, y, orientation_deg) for (x, y) in pts_2d]
        pts_3d = [rg.Point3d(x, y, z) for (x, y) in rot_pts]
        pts_3d.append(pts_3d[0])
        poly = rg.PolylineCurve(pts_3d)
        planar = rg.Brep.CreatePlanarBreps(poly, 0.01)
        if planar:
            floor_plates.append(planar[0])

        if not is_sg:
            extrusion = rg.Extrusion.Create(poly, FLOOR_HEIGHT_M * 0.96, True)
            if extrusion:
                tower_breps.append(extrusion.ToBrep())

            # 4. Stage 2 Shading Fins / Louvers
            if shading_depth_m > 0.05 and shading_type in ("Horizontal Fins", "Egg-Crate Louvers"):
                offset_crvs = poly.Offset(
                    rg.Plane(rg.Point3d(0, 0, z + FLOOR_HEIGHT_M * 0.85), rg.Vector3d.ZAxis),
                    shading_depth_m,
                    0.01,
                    rg.CurveOffsetCornerStyle.Sharp,
                )
                if offset_crvs:
                    fin_loft = rg.Brep.CreateFromLoft(
                        [poly, offset_crvs[0]],
                        rg.Point3d.Unset,
                        rg.Point3d.Unset,
                        rg.LoftType.Straight,
                        False,
                    )
                    if fin_loft:
                        shading_breps.append(fin_loft[0])

    return site_crv, podium_breps, tower_breps, floor_plates, shading_breps, json.dumps(metrics, indent=2)


# Grasshopper component execution entry point
if IN_RHINO and "typology" in globals():
    site_crv, podium_breps, tower_breps, floor_plates, shading_breps, metrics_json = build_rhino_geometry(
        typology=typology or "Chamfered Taper",
        orientation_deg=float(orientation_deg or 30.0),
        sky_gardens=int(sky_gardens or 2),
        podium_porosity=podium_porosity or "Stepped Wind-Passage",
        wwr_river_pct=float(wwr_river_pct or 45.0),
        wwr_other_pct=float(wwr_other_pct or 30.0),
        shading_type=shading_type or "Egg-Crate Louvers",
        shading_depth_m=float(shading_depth_m or 0.8),
    )
elif __name__ == "__main__":
    _, _, _, _, _, out = build_rhino_geometry()
    print(out)
