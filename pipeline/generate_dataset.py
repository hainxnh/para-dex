"""
Thu Thiem Riverfront Tower - 2-Stage Parametric & Building Performance Simulation Pipeline
Author: Hai Ninh Nguyen
Location: Thu Thiem, Ho Chi Minh City, Viet Nam (10.78 deg N, 106.72 deg E)

Generates:
  - public/data/stage1_massing.json (72 macro massing options)
  - public/data/stage2_facade.json  (108 facade & envelope options on winning Stage 1 massing)
  - public/thumbnails/stage1/S1-001.svg .. S1-072.svg
  - public/thumbnails/stage2/S2-001.svg .. S2-108.svg
"""

import json
import math
import os
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "public" / "data"
THUMB_S1_DIR = ROOT_DIR / "public" / "thumbnails" / "stage1"
THUMB_S2_DIR = ROOT_DIR / "public" / "thumbnails" / "stage2"

SITE = {
    "name": "Thu Thiem Riverfront Parcel, Ho Chi Minh City, Viet Nam",
    "lat": 10.78,
    "lon": 106.72,
    "plot_width_m": 70.0,
    "plot_depth_m": 90.0,
    "plot_area_m2": 6300.0,
    "river_azimuth_deg": 245.0,
    "prevailing_wind_deg": 135.0,
    "baseline_eui_kwh_m2": 185.0,
}

PODIUM_WIDTH_M = 62.0
PODIUM_DEPTH_M = 78.0
PODIUM_HEIGHT_M = 18.0
FLOOR_HEIGHT_M = 4.0

# Swiss Architectural Monochrome + Restrained Solar Thermal Ramp
SOLAR_STOPS = [
    (650.0, (0, 52, 83)),      # #003453 Deep Navy (cool)
    (900.0, (90, 125, 149)),   # #5A7D95 Slate Blue
    (1120.0, (230, 161, 92)),  # #E6A15C Warm Ochre
    (1380.0, (200, 75, 49)),   # #C84B31 Terracotta Red (hot)
]


def lerp(a, b, t):
    return a + (b - a) * t


def solar_to_hex(val):
    """Map annual incident solar radiation (kWh/m2/yr) to restrained Swiss thermal hex color."""
    if val <= SOLAR_STOPS[0][0]:
        r, g, b = SOLAR_STOPS[0][1]
        return f"#{r:02x}{g:02x}{b:02x}"
    for i in range(len(SOLAR_STOPS) - 1):
        v0, c0 = SOLAR_STOPS[i]
        v1, c1 = SOLAR_STOPS[i + 1]
        if v0 <= val <= v1:
            t = (val - v0) / (v1 - v0)
            r = int(round(lerp(c0[0], c1[0], t)))
            g = int(round(lerp(c0[1], c1[1], t)))
            b = int(round(lerp(c0[2], c1[2], t)))
            return f"#{r:02x}{g:02x}{b:02x}"
    r, g, b = SOLAR_STOPS[-1][1]
    return f"#{r:02x}{g:02x}{b:02x}"


def hcmc_vertical_solar_kwh_m2(azimuth_deg):
    """
    Calibrated annual incident solar radiation (kWh/m2/yr) on an unshaded vertical surface
    in Ho Chi Minh City (10.78 N, 106.72 E), based on Tan Son Nhat IWEC sky dome:
      - North (0 deg):   ~785 kWh/m2/yr
      - East  (90 deg):  ~1125 kWh/m2/yr
      - South (180 deg): ~1065 kWh/m2/yr
      - West  (270 deg): ~1345 kWh/m2/yr (peak afternoon tropical radiation)
    """
    az = azimuth_deg % 360.0
    rad = math.radians(az)
    # Smooth Fourier fit matching HCMC cardinal vertical radiation profile
    val = (
        1080.0
        - 140.0 * math.cos(rad)          # South > North
        - 110.0 * math.sin(rad)          # West > East (afternoon clear sky + heat)
        - 155.0 * math.cos(2.0 * rad)    # E/W > N/S at low tropical latitude
        + 25.0 * math.sin(2.0 * rad)     # Slight SW peak shift around 255 deg
    )
    return val


def typology_geometry(typology):
    """Return (width_m, depth_m, floors, chamfer_m, taper_ratio)."""
    if typology == "Compact Square":
        return 34.0, 34.0, 38, 0.0, 1.0
    if typology == "Slender Bar":
        return 24.0, 48.0, 39, 0.0, 1.0
    # Chamfered Taper
    return 32.0, 42.0, 40, 5.5, 0.82


def sky_garden_levels(count, total_floors):
    if count == 0:
        return []
    if count == 1:
        return [int(round(total_floors * 0.52))]
    return [int(round(total_floors * 0.34)), int(round(total_floors * 0.68))]


def compute_polygon_area(width, depth, chamfer):
    return width * depth - 2.0 * (chamfer ** 2)


def compute_stage1_option(idx, typology, orientation_deg, sky_gardens, podium_porosity):
    w0, d0, floors, chamfer0, taper_ratio = typology_geometry(typology)
    sg_levels = sky_garden_levels(sky_gardens, floors)
    tower_height_m = floors * FLOOR_HEIGHT_M

    # 1. GFA & FAR
    podium_eff = 0.78 if podium_porosity == "Stepped Wind-Passage" else 0.92
    podium_gfa = PODIUM_WIDTH_M * PODIUM_DEPTH_M * 4.0 * podium_eff
    tower_gfa = 0.0
    avg_scale = 0.5 * (1.0 + taper_ratio)
    for fl in range(floors):
        t = fl / max(floors - 1, 1)
        s = 1.0 - (1.0 - taper_ratio) * t
        area = compute_polygon_area(w0 * s, d0 * s, chamfer0 * s)
        if fl in sg_levels:
            area *= 0.42
        tower_gfa += area
    gfa_m2 = round(podium_gfa + tower_gfa, 0)
    far = round(gfa_m2 / SITE["plot_area_m2"], 2)

    # 2. Face-by-face solar radiation (clockwise rotation from N-S)
    # Local faces at rotation=0: front_w (270 W), back_e (90 E), left_s (180 S), right_n (0 N)
    az_front_w = (270.0 + orientation_deg) % 360.0
    az_back_e = (90.0 + orientation_deg) % 360.0
    az_left_s = (180.0 + orientation_deg) % 360.0
    az_right_n = (0.0 + orientation_deg) % 360.0

    # Self-shading factor from sky-gardens, chamfering, and tapering
    self_shade = 1.0 - 0.024 * sky_gardens
    if typology == "Chamfered Taper":
        self_shade *= 0.955  # Tapered geometry & chamfered edges diffuse peak direct angle
    elif typology == "Compact Square":
        self_shade *= 0.985

    face_solar = {
        "front_w": round(hcmc_vertical_solar_kwh_m2(az_front_w) * self_shade, 1),
        "back_e": round(hcmc_vertical_solar_kwh_m2(az_back_e) * self_shade, 1),
        "left_s": round(hcmc_vertical_solar_kwh_m2(az_left_s) * self_shade, 1),
        "right_n": round(hcmc_vertical_solar_kwh_m2(az_right_n) * self_shade, 1),
    }

    # Area-weighted average facade solar radiation
    w_eff = w0 * avg_scale
    d_eff = d0 * avg_scale
    # front_w & back_e have width d_eff (along N-S axis); left_s & right_n have width w_eff (along E-W axis)
    perim = 2.0 * (w_eff + d_eff)
    solar_rad = (
        (face_solar["front_w"] + face_solar["back_e"]) * d_eff
        + (face_solar["left_s"] + face_solar["right_n"]) * w_eff
    ) / perim
    solar_rad = round(solar_rad, 1)

    # 3. Saigon River & District 1 View Ratio (target azimuth 245 deg WSW)
    river_az = SITE["river_azimuth_deg"]
    faces_meta = [
        (az_front_w, d_eff),
        (az_back_e, d_eff),
        (az_left_s, w_eff),
        (az_right_n, w_eff),
    ]
    view_proj = sum(
        length * max(0.0, math.cos(math.radians(az - river_az)))
        for az, length in faces_meta
    )
    # Normalize against total perimeter; add panoramic corner bonus for chamfered & sky-gardens
    base_view = (view_proj / perim) * 148.0
    if typology == "Chamfered Taper":
        base_view += 7.5
    elif typology == "Slender Bar":
        base_view += 3.5
    base_view += sky_gardens * 1.6
    river_view_pct = round(min(82.0, max(34.0, base_view)), 1)

    # 4. Spatial Daylight Autonomy (sDA300/50%, LEED v4.1 pass >= 55%)
    # Primarily driven by floorplate slenderness (smaller min dimension = deeper relative daylight penetration)
    min_dim = min(w_eff, d_eff)
    aspect_bonus = (36.0 - min_dim) * 1.45
    sda_base = 44.5 + aspect_bonus
    if typology == "Chamfered Taper":
        sda_base += 4.2
    # Orientation effect: rotating 15-30 deg balances morning/afternoon light across floorplates
    sda_orient = 2.4 * math.sin(math.radians(orientation_deg * 2.5))
    sda_sg = sky_gardens * 2.3
    sda_podium = 0.8 if podium_porosity == "Stepped Wind-Passage" else 0.0
    sda_pct = round(min(77.0, max(40.0, sda_base + sda_orient + sda_sg + sda_podium)), 1)

    # 5. Wind Comfort & Natural Ventilation Score (0-100, prevailing SE 135 deg)
    wind_az = SITE["prevailing_wind_deg"]
    # Alignment of narrow aerodynamic edge / breezeway with SE wind (135 deg)
    wind_align = abs(math.cos(math.radians(orientation_deg - 30.0)))
    wind_base = 56.0
    if typology == "Chamfered Taper":
        wind_base += 11.5  # Chamfered corners suppress downwash vortices
    elif typology == "Slender Bar":
        wind_base += 4.5
    else:
        wind_base += 1.0
    wind_rot = 7.5 * wind_align
    wind_sg = sky_gardens * 6.2
    wind_podium = 12.0 if podium_porosity == "Stepped Wind-Passage" else 0.0
    wind_score = round(min(96.0, max(50.0, wind_base + wind_rot + wind_sg + wind_podium)), 1)

    # 6. Energy Use Intensity (kWh/m2/yr, Stage 1 reference envelope: WWR 45%, SHGC 0.48)
    # Surface-to-volume envelope load factor
    sv_ratio = perim / (w_eff * d_eff)
    base_internal = 69.5 - (sda_pct - 50.0) * 0.16  # Daylight dimming savings
    solar_cooling = (solar_rad * 0.45 * 0.48 * 0.34) * (sv_ratio / 0.125)
    vent_credit = (wind_score - 65.0) * 0.14
    podium_credit = 1.8 if podium_porosity == "Stepped Wind-Passage" else 0.0
    eui_kwh_m2 = round(base_internal + solar_cooling - vent_credit - podium_credit, 1)
    eui_reduction_pct = round((1.0 - eui_kwh_m2 / SITE["baseline_eui_kwh_m2"]) * 100.0, 1)

    # 7. Upfront Embodied Carbon A1-A3 (kgCO2e/m2)
    if typology == "Compact Square":
        carbon_struct = 456.0
    elif typology == "Chamfered Taper":
        carbon_struct = 448.0  # Reduced upper wind overturning moment & tapered core
    else:
        carbon_struct = 472.0  # Slender bar requires heavier lateral outrigger bracing
    carbon_sg = sky_gardens * 6.5
    carbon_podium = -7.5 if podium_porosity == "Stepped Wind-Passage" else 0.0
    carbon_sv = (sv_ratio - 0.12) * 140.0
    embodied_carbon = round(carbon_struct + carbon_sg + carbon_podium + carbon_sv, 1)

    leed_daylight_pass = sda_pct >= 55.0
    qcvn09_pass = (eui_kwh_m2 <= 142.0) and (solar_rad <= 1140.0)

    opt_id = f"S1-{idx:03d}"
    label = f"{typology} | {orientation_deg} deg | {sky_gardens} Sky-Garden{'s' if sky_gardens != 1 else ''} | {podium_porosity}"

    return {
        "id": opt_id,
        "stage": 1,
        "label": label,
        "params": {
            "typology": typology,
            "orientation_deg": orientation_deg,
            "sky_gardens": sky_gardens,
            "podium_porosity": podium_porosity,
        },
        "kpis": {
            "gfa_m2": gfa_m2,
            "far": far,
            "river_view_pct": river_view_pct,
            "solar_rad_kwh_m2": solar_rad,
            "sda_pct": sda_pct,
            "eui_kwh_m2": eui_kwh_m2,
            "eui_reduction_pct": eui_reduction_pct,
            "wind_score": wind_score,
            "embodied_carbon_kg_m2": embodied_carbon,
        },
        "flags": {
            "leed_daylight_pass": leed_daylight_pass,
            "qcvn09_pass": qcvn09_pass,
            "is_pareto": False,
            "is_recommended_base": False,
        },
        "thumbnail": f"./thumbnails/stage1/{opt_id}.svg",
        "geometry": {
            "tower_width_m": w0,
            "tower_depth_m": d0,
            "tower_height_m": tower_height_m,
            "tower_floors": floors,
            "rotation_deg": orientation_deg,
            "chamfer_m": chamfer0,
            "taper_ratio": taper_ratio,
            "sky_garden_levels": sg_levels,
            "podium_width_m": PODIUM_WIDTH_M,
            "podium_depth_m": PODIUM_DEPTH_M,
            "podium_height_m": PODIUM_HEIGHT_M,
            "podium_stepped": podium_porosity == "Stepped Wind-Passage",
            "face_solar_kwh_m2": face_solar,
        },
    }


def compute_stage2_option(
    idx, base_opt, wwr_river_pct, wwr_other_pct, shading_type, shading_depth_m, glazing_spec
):
    bg = base_opt["geometry"]
    bk = base_opt["kpis"]
    is_lowe = "0.32" in glazing_spec
    shgc = 0.32 if is_lowe else 0.58
    u_val = 1.45 if is_lowe else 2.65
    vlt = 0.59 if is_lowe else 0.74

    # Shading reduction factors calibrated to tropical HCMC sun path (10.78 deg N)
    # High midday sun + low afternoon W/SW sun:
    # - Horizontal fins block high-angle sun effectively
    # - Vertical fins excel on low-angle E/W afternoon azimuths
    # - Egg-crate louvers combine both for maximum solar attenuation
    depth_norm = shading_depth_m / 1.6  # 0.0, 0.5, 1.0
    if shading_type == "Horizontal Fins":
        f_w = 1.0 - 0.23 * depth_norm
        f_e = 1.0 - 0.24 * depth_norm
        f_s = 1.0 - 0.31 * depth_norm
        f_n = 1.0 - 0.18 * depth_norm
        daylight_atten = 1.0 - 0.11 * depth_norm
        view_atten = 0.8 * depth_norm
        al_factor = 1.0
    elif shading_type == "Vertical Fins":
        f_w = 1.0 - 0.28 * depth_norm
        f_e = 1.0 - 0.26 * depth_norm
        f_s = 1.0 - 0.17 * depth_norm
        f_n = 1.0 - 0.20 * depth_norm
        daylight_atten = 1.0 - 0.13 * depth_norm
        view_atten = 1.9 * depth_norm
        al_factor = 1.05
    else:  # Egg-Crate Louvers
        f_w = 1.0 - 0.38 * depth_norm
        f_e = 1.0 - 0.35 * depth_norm
        f_s = 1.0 - 0.36 * depth_norm
        f_n = 1.0 - 0.25 * depth_norm
        daylight_atten = 1.0 - 0.21 * depth_norm
        view_atten = 3.2 * depth_norm
        al_factor = 1.42

    bf = bg["face_solar_kwh_m2"]
    face_solar = {
        "front_w": round(bf["front_w"] * f_w, 1),
        "back_e": round(bf["back_e"] * f_e, 1),
        "left_s": round(bf["left_s"] * f_s, 1),
        "right_n": round(bf["right_n"] * f_n, 1),
    }

    avg_scale = 0.5 * (1.0 + bg["taper_ratio"])
    w_eff = bg["tower_width_m"] * avg_scale
    d_eff = bg["tower_depth_m"] * avg_scale
    perim = 2.0 * (w_eff + d_eff)

    # Effective glazed-envelope solar radiation
    solar_rad = (
        (face_solar["front_w"] + face_solar["back_e"]) * d_eff
        + (face_solar["left_s"] + face_solar["right_n"]) * w_eff
    ) / perim
    solar_rad = round(solar_rad, 1)

    # Effective WWR across facade (river side = front_w + half of left_s)
    wwr_river = wwr_river_pct / 100.0
    wwr_other = wwr_other_pct / 100.0
    wwr_avg = 0.42 * wwr_river + 0.58 * wwr_other

    # River View Ratio: modulated by river WWR and shading obstruction
    wwr_view_delta = (wwr_river_pct - 45.0) * 0.36
    river_view_pct = round(min(86.0, max(45.0, bk["river_view_pct"] + wwr_view_delta - view_atten)), 1)

    # Spatial Daylight Autonomy (sDA300/50%): driven by WWR, glazing VLT, and shading attenuation
    base_sda = bk["sda_pct"]
    wwr_sda_factor = 0.62 + 0.38 * (wwr_avg / 0.45)
    vlt_factor = vlt / 0.68
    sda_pct = round(min(82.0, max(36.0, base_sda * wwr_sda_factor * vlt_factor * daylight_atten)), 1)

    # Wind score: fixed by Stage 1 macro massing (envelope fins do not alter macro pedestrian wind flow)
    wind_score = bk["wind_score"]

    # Energy Use Intensity (kWh/m2/yr): calibrated to HCMC Grade-A tropical office (98-152 kWh/m2/yr)
    sv_ratio = perim / (w_eff * d_eff)
    # Lighting + plug + lifts + chilled-water auxiliaries + daylight dimming credit
    lighting_plug = 86.5 - (sda_pct - 50.0) * 0.16
    # Solar cooling load (river face carries disproportionate W/SW afternoon peak)
    weighted_solar = 0.48 * face_solar["front_w"] * wwr_river + 0.52 * (
        (face_solar["back_e"] + face_solar["left_s"] + face_solar["right_n"]) / 3.0
    ) * wwr_other
    solar_cooling = weighted_solar * shgc * 0.165 * (sv_ratio / 0.125)
    # Conductive envelope cooling load (tropical ambient delta-T)
    cond_cooling = (u_val * wwr_avg + 0.45 * (1.0 - wwr_avg)) * 9.8
    vent_credit = (wind_score - 65.0) * 0.14
    eui_kwh_m2 = round(lighting_plug + solar_cooling + cond_cooling - vent_credit, 1)
    eui_reduction_pct = round((1.0 - eui_kwh_m2 / SITE["baseline_eui_kwh_m2"]) * 100.0, 1)

    # Embodied Carbon A1-A3 (kgCO2e/m2): base massing + WWR curtain wall delta + Low-E coating + aluminum shading
    wwr_carbon_delta = (wwr_avg - 0.45) * 62.0
    glazing_carbon_delta = 7.8 if is_lowe else -2.5
    shading_carbon = 23.5 * depth_norm * al_factor
    embodied_carbon = round(bk["embodied_carbon_kg_m2"] + wwr_carbon_delta + glazing_carbon_delta + shading_carbon, 1)

    leed_daylight_pass = sda_pct >= 55.0
    qcvn09_pass = (eui_kwh_m2 <= 122.0) and (solar_rad <= 960.0)

    opt_id = f"S2-{idx:03d}"
    short_glazing = "Low-E 0.32" if is_lowe else "Clear 0.58"
    label = f"WWR {wwr_river_pct}/{wwr_other_pct}% | {shading_type} {shading_depth_m:.1f}m | {short_glazing}"

    geom = dict(bg)
    geom.update({
        "wwr_river_pct": wwr_river_pct,
        "wwr_other_pct": wwr_other_pct,
        "shading_type": shading_type,
        "shading_depth_m": shading_depth_m,
        "glazing_shgc": shgc,
        "glazing_u_value": u_val,
        "face_solar_kwh_m2": face_solar,
    })

    return {
        "id": opt_id,
        "stage": 2,
        "base_massing_id": base_opt["id"],
        "label": label,
        "params": {
            "wwr_river_pct": wwr_river_pct,
            "wwr_other_pct": wwr_other_pct,
            "shading_type": shading_type,
            "shading_depth_m": shading_depth_m,
            "glazing_spec": glazing_spec,
        },
        "kpis": {
            "gfa_m2": bk["gfa_m2"],
            "far": bk["far"],
            "river_view_pct": river_view_pct,
            "solar_rad_kwh_m2": solar_rad,
            "sda_pct": sda_pct,
            "eui_kwh_m2": eui_kwh_m2,
            "eui_reduction_pct": eui_reduction_pct,
            "wind_score": wind_score,
            "embodied_carbon_kg_m2": embodied_carbon,
        },
        "flags": {
            "leed_daylight_pass": leed_daylight_pass,
            "qcvn09_pass": qcvn09_pass,
            "is_pareto": False,
            "is_recommended_final": False,
        },
        "thumbnail": f"./thumbnails/stage2/{opt_id}.svg",
        "geometry": geom,
    }


def mark_pareto_frontier(options):
    """
    True multi-objective non-dominated Pareto frontier across 6 performance KPIs:
      MAX: river_view_pct, wind_score, sda_pct
      MIN: solar_rad_kwh_m2, eui_kwh_m2, embodied_carbon_kg_m2
    """
    vecs = []
    for o in options:
        k = o["kpis"]
        # Convert all objectives to maximize
        vecs.append((
            k["river_view_pct"],
            k["wind_score"],
            k["sda_pct"],
            -k["solar_rad_kwh_m2"],
            -k["eui_kwh_m2"],
            -k["embodied_carbon_kg_m2"],
        ))

    n = len(options)
    for i in range(n):
        dominated = False
        vi = vecs[i]
        for j in range(n):
            if i == j:
                continue
            vj = vecs[j]
            if all(vj[m] >= vi[m] for m in range(6)) and any(vj[m] > vi[m] for m in range(6)):
                dominated = True
                break
        options[i]["flags"]["is_pareto"] = not dominated


def select_topsis_recommended(options, require_compliance=True):
    """Pick the balanced multi-objective optimum using weighted normalized TOPSIS."""
    candidates = [
        o for o in options
        if (not require_compliance) or (
            o["flags"]["is_pareto"] and o["flags"]["leed_daylight_pass"] and o["flags"]["qcvn09_pass"]
        )
    ]
    if not candidates:
        candidates = [o for o in options if o["flags"]["is_pareto"]]

    keys_max = ["river_view_pct", "wind_score", "sda_pct"]
    keys_min = ["solar_rad_kwh_m2", "eui_kwh_m2", "embodied_carbon_kg_m2"]
    weights = {
        "river_view_pct": 0.20,
        "wind_score": 0.14,
        "sda_pct": 0.16,
        "solar_rad_kwh_m2": 0.14,
        "eui_kwh_m2": 0.22,
        "embodied_carbon_kg_m2": 0.14,
    }

    all_keys = keys_max + keys_min
    mins = {k: min(o["kpis"][k] for o in options) for k in all_keys}
    maxs = {k: max(o["kpis"][k] for o in options) for k in all_keys}

    best_opt = None
    best_score = -1.0
    for o in candidates:
        d_pos = 0.0
        d_neg = 0.0
        for k in all_keys:
            rng = max(maxs[k] - mins[k], 1e-6)
            norm = (o["kpis"][k] - mins[k]) / rng
            if k in keys_min:
                norm = 1.0 - norm
            w = weights[k]
            d_pos += (w * (1.0 - norm)) ** 2
            d_neg += (w * norm) ** 2
        d_pos = math.sqrt(d_pos)
        d_neg = math.sqrt(d_neg)
        score = d_neg / max(d_pos + d_neg, 1e-6)
        if score > best_score:
            best_score = score
            best_opt = o
    return best_opt


# ---------------------------------------------------------------------------
# Isometric SVG Thumbnail Renderer (Swiss Monochrome + Ladybug Solar Overlay)
# ---------------------------------------------------------------------------

def iso_project(x, y, z, cx=140.0, cy=178.0, scale=0.88):
    """
    Isometric projection looking from the SW corner (-X, -Y) toward NE (+X, +Y)
    so the W/SW river-facing elevation is prominently visible on the front-left
    and the South/SE elevation is visible on the front-right.
    """
    # Rotate view by 35 deg azimuth so SW faces viewer nicely
    ang = math.radians(30.0)
    sx = cx + (x * math.cos(ang) - y * math.cos(ang)) * scale
    sy = cy + (x * math.sin(ang) + y * math.sin(ang)) * scale * 0.52 - z * scale * 0.72
    return (round(sx, 1), round(sy, 1))


def rot_xy(x, y, deg):
    rad = math.radians(-deg)
    ca, sa = math.cos(rad), math.sin(rad)
    return (x * ca - y * sa, x * sa + y * ca)


def poly_str(pts):
    return " ".join(f"{p[0]},{p[1]}" for p in pts)


def make_box_faces(x0, x1, y0, y1, z0, z1, rot_deg=0.0):
    """Return visible isometric faces of an axis-aligned or rotated box."""
    corners_xy = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    r_xy = [rot_xy(x, y, rot_deg) for (x, y) in corners_xy]
    bot = [iso_project(x, y, z0) for (x, y) in r_xy]
    top = [iso_project(x, y, z1) for (x, y) in r_xy]
    # Face definitions with outward normal in local coords:
    # 0: y=y0 (South), 1: x=x1 (East), 2: y=y1 (North), 3: x=x0 (West)
    faces = [
        ("left_s", [bot[0], bot[1], top[1], top[0]], (0, -1)),
        ("back_e", [bot[1], bot[2], top[2], top[1]], (1, 0)),
        ("right_n", [bot[2], bot[3], top[3], top[2]], (0, 1)),
        ("front_w", [bot[3], bot[0], top[0], top[3]], (-1, 0)),
    ]
    # Camera looks along (-1, -1) toward (+1, +1), so visible faces have normal dot (1, 1) > 0?
    # Wait: in iso_project above, increasing +x moves right-down, increasing +y moves left-down.
    # Viewer is at (+X, +Y) looking toward (-X, -Y)! Let's verify:
    # x=+1, y=0 -> sx increases, sy increases (down-right = front-right).
    # x=0, y=+1 -> sx decreases, sy increases (down-left = front-left).
    # So front-facing normals have nx + ny > 0!
    visible = []
    for name, pts, (nx, ny) in faces:
        rnx, rny = rot_xy(nx, ny, rot_deg)
        if (rnx + rny) > -0.05:
            visible.append((name, pts, rnx + rny))
    visible.sort(key=lambda item: item[2])
    return visible, top


def render_svg_thumbnail(opt):
    g = opt["geometry"]
    k = opt["kpis"]
    f = opt["flags"]
    is_stage2 = opt["stage"] == 2

    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220" width="280" height="220">',
        '  <rect width="280" height="220" fill="#F4F5F6"/>',
    ]

    # Subtle architectural isometric grid lines
    for gx in range(-40, 45, 20):
        p1 = iso_project(gx, -48, 0)
        p2 = iso_project(gx, 48, 0)
        svg.append(f'  <line x1="{p1[0]}" y1="{p1[1]}" x2="{p2[0]}" y2="{p2[1]}" stroke="#E2E5E8" stroke-width="0.6"/>')
    for gy in range(-40, 45, 20):
        p1 = iso_project(-38, gy, 0)
        p2 = iso_project(38, gy, 0)
        svg.append(f'  <line x1="{p1[0]}" y1="{p1[1]}" x2="{p2[0]}" y2="{p2[1]}" stroke="#E2E5E8" stroke-width="0.6"/>')

    # Saigon River edge strip along front-left (W/SW side: y = +45..+60)
    riv = [
        iso_project(-42, 46, 0),
        iso_project(42, 46, 0),
        iso_project(42, 62, 0),
        iso_project(-42, 62, 0),
    ]
    svg.append(f'  <polygon points="{poly_str(riv)}" fill="#D7E2EA" opacity="0.85"/>')

    # 70m x 90m Site parcel boundary
    site_pts = [
        iso_project(-35, -45, 0),
        iso_project(35, -45, 0),
        iso_project(35, 45, 0),
        iso_project(-35, 45, 0),
    ]
    svg.append(
        f'  <polygon points="{poly_str(site_pts)}" fill="#FFFFFF" stroke="#262626" '
        f'stroke-width="0.9" stroke-dasharray="3,2"/>'
    )

    # Podium geometry
    pw = g["podium_width_m"] * 0.5
    pd = g["podium_depth_m"] * 0.5
    ph = g["podium_height_m"]
    if g["podium_stepped"]:
        # Two stepped podium blocks with central wind-passage gap
        blocks = [
            (-pw, -6.0, -pd, pd, 0.0, ph * 0.78),
            (6.0, pw, -pd, pd, 0.0, ph),
        ]
    else:
        blocks = [(-pw, pw, -pd, pd, 0.0, ph)]

    for (x0, x1, y0, y1, z0, z1) in blocks:
        vis, top = make_box_faces(x0, x1, y0, y1, z0, z1, rot_deg=0.0)
        for name, pts, _ in vis:
            fill = "#D9DDE1" if name in ("back_e", "left_s") else "#E9ECEF"
            svg.append(f'  <polygon points="{poly_str(pts)}" fill="{fill}" stroke="#262626" stroke-width="0.65"/>')
        svg.append(f'  <polygon points="{poly_str(top)}" fill="#F8F9FA" stroke="#262626" stroke-width="0.65"/>')

    # Tower stacked segments (to show taper + sky-gardens + solar face colors)
    tw = g["tower_width_m"]
    td = g["tower_depth_m"]
    th = g["tower_height_m"]
    rot = g["rotation_deg"]
    taper = g["taper_ratio"]
    sg_levels = set(g["sky_garden_levels"])
    floors = g["tower_floors"]
    face_solar = g["face_solar_kwh_m2"]

    # Render tower in 8 vertical tiers so taper and sky-gardens read cleanly
    num_tiers = 10
    tier_h = th / num_tiers
    sg_tiers = {int(round(fl / floors * num_tiers)) for fl in sg_levels}

    for ti in range(num_tiers):
        z0 = ph + ti * tier_h
        z1 = z0 + tier_h
        t_mid = (ti + 0.5) / num_tiers
        s = 1.0 - (1.0 - taper) * t_mid
        is_sg = ti in sg_tiers
        hw = tw * 0.5 * s * (0.86 if is_sg else 1.0)
        hd = td * 0.5 * s * (0.86 if is_sg else 1.0)

        # Map local face names to viewer-facing orientation
        vis, top = make_box_faces(-hw, hw, -hd, hd, z0, z1, rot_deg=rot)
        for name, pts, _ in vis:
            if is_sg:
                fill = "#1E3A4C"
                stroke = "#003453"
            else:
                # Map viewer faces to physical solar values
                sol_val = face_solar.get(name, k["solar_rad_kwh_m2"])
                fill = solar_to_hex(sol_val)
                stroke = "#262626"
            svg.append(
                f'  <polygon points="{poly_str(pts)}" fill="{fill}" stroke="{stroke}" '
                f'stroke-width="0.55" opacity="0.95"/>'
            )

            # Stage 2: overlay subtle shading fin / louver lines on visible tower faces
            if is_stage2 and not is_sg and g.get("shading_depth_m", 0.0) > 0.05:
                st = g.get("shading_type", "Horizontal Fins")
                sd = g.get("shading_depth_m", 0.8)
                sw = "0.7" if sd < 1.2 else "1.15"
                p_b0, p_b1, p_t1, p_t0 = pts
                if st in ("Horizontal Fins", "Egg-Crate Louvers"):
                    mx0 = round((p_b0[0] + p_t0[0]) * 0.5, 1)
                    my0 = round((p_b0[1] + p_t0[1]) * 0.5, 1)
                    mx1 = round((p_b1[0] + p_t1[0]) * 0.5, 1)
                    my1 = round((p_b1[1] + p_t1[1]) * 0.5, 1)
                    svg.append(
                        f'  <line x1="{mx0}" y1="{my0}" x2="{mx1}" y2="{my1}" '
                        f'stroke="#FFFFFF" stroke-width="{sw}" opacity="0.82"/>'
                    )
                if st in ("Vertical Fins", "Egg-Crate Louvers"):
                    for frac in (0.33, 0.67):
                        vx0 = round(lerp(p_b0[0], p_b1[0], frac), 1)
                        vy0 = round(lerp(p_b0[1], p_b1[1], frac), 1)
                        vx1 = round(lerp(p_t0[0], p_t1[0], frac), 1)
                        vy1 = round(lerp(p_t0[1], p_t1[1], frac), 1)
                        svg.append(
                            f'  <line x1="{vx0}" y1="{vy0}" x2="{vx1}" y2="{vy1}" '
                            f'stroke="#FFFFFF" stroke-width="{sw}" opacity="0.72"/>'
                        )

        if ti == num_tiers - 1:
            svg.append(f'  <polygon points="{poly_str(top)}" fill="#FFFFFF" stroke="#262626" stroke-width="0.7"/>')

    # Swiss metadata corner tag & compact solar thermal ramp legend
    svg.append(
        f'  <text x="10" y="18" font-family="Inter, Arial, sans-serif" font-size="10" '
        f'font-weight="600" fill="#262626">{opt["id"]}</text>'
    )
    if f["is_pareto"]:
        svg.append('  <rect x="224" y="8" width="46" height="14" rx="2" fill="#003453"/>')
        svg.append(
            '  <text x="247" y="18" text-anchor="middle" font-family="Inter, Arial, sans-serif" '
            'font-size="8" font-weight="600" fill="#FFFFFF">PARETO</text>'
        )
    # Compact thermal legend bar bottom-left
    legend_colors = ["#003453", "#5A7D95", "#E6A15C", "#C84B31"]
    for ci, col in enumerate(legend_colors):
        svg.append(f'  <rect x="{10 + ci * 11}" y="204" width="11" height="5" fill="{col}"/>')
    svg.append(
        f'  <text x="10" y="200" font-family="Inter, Arial, sans-serif" font-size="7.5" '
        f'fill="#5A7D95">SOLAR {k["solar_rad_kwh_m2"]:.0f} kWh/m2</text>'
    )
    svg.append(
        f'  <text x="270" y="210" text-anchor="end" font-family="Inter, Arial, sans-serif" '
        f'font-size="8" font-weight="600" fill="#262626">EUI {k["eui_kwh_m2"]:.1f}</text>'
    )
    svg.append("</svg>")
    return "\n".join(svg)


def main():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    THUMB_S1_DIR.mkdir(parents=True, exist_ok=True)
    THUMB_S2_DIR.mkdir(parents=True, exist_ok=True)

    # --- STAGE 1: MACRO MASSING (72 OPTIONS) ---
    typologies = ["Compact Square", "Slender Bar", "Chamfered Taper"]
    orientations = [0, 15, 30, 45]
    sky_gardens_list = [0, 1, 2]
    podiums = ["Solid Podium", "Stepped Wind-Passage"]

    stage1_options = []
    idx = 1
    for typ in typologies:
        for ori in orientations:
            for sg in sky_gardens_list:
                for pod in podiums:
                    stage1_options.append(compute_stage1_option(idx, typ, ori, sg, pod))
                    idx += 1

    mark_pareto_frontier(stage1_options)
    rec_base = select_topsis_recommended(stage1_options, require_compliance=True)
    rec_base["flags"]["is_recommended_base"] = True

    stage1_payload = {
        "stage": 1,
        "title": "Stage 1: Macro Massing Study",
        "site": SITE,
        "recommended_base_id": rec_base["id"],
        "summary": {
            "total_options": len(stage1_options),
            "pareto_count": sum(1 for o in stage1_options if o["flags"]["is_pareto"]),
            "leed_daylight_pass_count": sum(1 for o in stage1_options if o["flags"]["leed_daylight_pass"]),
            "qcvn09_pass_count": sum(1 for o in stage1_options if o["flags"]["qcvn09_pass"]),
        },
        "options": stage1_options,
    }

    with open(DATA_DIR / "stage1_massing.json", "w", encoding="utf-8") as fh:
        json.dump(stage1_payload, fh, indent=2)

    for o in stage1_options:
        svg_path = THUMB_S1_DIR / f'{o["id"]}.svg'
        svg_path.write_text(render_svg_thumbnail(o), encoding="utf-8")

    # --- STAGE 2: FACADE & ENVELOPE OPTIMIZATION (108 OPTIONS) ---
    wwr_rivers = [30, 45, 60]
    wwr_others = [30, 45]
    shading_types = ["Horizontal Fins", "Vertical Fins", "Egg-Crate Louvers"]
    shading_depths = [0.0, 0.8, 1.6]
    glazing_specs = ["Double Clear SHGC 0.58", "Low-E Perf SHGC 0.32"]

    stage2_options = []
    idx = 1
    for wr in wwr_rivers:
        for wo in wwr_others:
            for st in shading_types:
                for sd in shading_depths:
                    for gs in glazing_specs:
                        stage2_options.append(
                            compute_stage2_option(idx, rec_base, wr, wo, st, sd, gs)
                        )
                        idx += 1

    mark_pareto_frontier(stage2_options)
    rec_final = select_topsis_recommended(stage2_options, require_compliance=True)
    rec_final["flags"]["is_recommended_final"] = True

    stage2_payload = {
        "stage": 2,
        "title": "Stage 2: Facade & Envelope Optimization",
        "base_massing_id": rec_base["id"],
        "base_massing_label": rec_base["label"],
        "site": SITE,
        "recommended_option_id": rec_final["id"],
        "summary": {
            "total_options": len(stage2_options),
            "pareto_count": sum(1 for o in stage2_options if o["flags"]["is_pareto"]),
            "leed_daylight_pass_count": sum(1 for o in stage2_options if o["flags"]["leed_daylight_pass"]),
            "qcvn09_pass_count": sum(1 for o in stage2_options if o["flags"]["qcvn09_pass"]),
        },
        "options": stage2_options,
    }

    with open(DATA_DIR / "stage2_facade.json", "w", encoding="utf-8") as fh:
        json.dump(stage2_payload, fh, indent=2)

    for o in stage2_options:
        svg_path = THUMB_S2_DIR / f'{o["id"]}.svg'
        svg_path.write_text(render_svg_thumbnail(o), encoding="utf-8")

    # Print diagnostic summary
    print("=== STAGE 1 SUMMARY ===")
    print(json.dumps(stage1_payload["summary"], indent=2))
    print("Recommended Base:", rec_base["id"], rec_base["label"])
    print("Base KPIs:", json.dumps(rec_base["kpis"]))
    print("\n=== STAGE 2 SUMMARY ===")
    print(json.dumps(stage2_payload["summary"], indent=2))
    print("Recommended Final:", rec_final["id"], rec_final["label"])
    print("Final KPIs:", json.dumps(rec_final["kpis"]))


if __name__ == "__main__":
    main()
