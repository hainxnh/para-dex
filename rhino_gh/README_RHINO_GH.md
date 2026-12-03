# Agentic CAD & Rhino/Grasshopper Integration Guide

This directory bridges **Rhino 8 / Grasshopper + Ladybug Tools** with the web-based **Thu Thiem Riverfront Tower Performance-Driven Parametric Design Explorer**.

---

## 1. Agentic CAD Architecture (AI + Rhino MCP + Grasshopper)

In live desktop authoring sessions, the workflow connects three layers:

1. **AI Orchestrator (Rhino MCP):** Issues parametric geometry instructions and queries live Rhino 8 layers, Breps, and massing metrics via the Model Context Protocol (`rhino` MCP server).
   - *Headless Build Note:* During this automated repository build, the `rhino` MCP server was checked and was not active/open on the host machine. All 180 parametric design options, solar heat maps, and isometric vector thumbnails are generated deterministically by the calibrated Python physics engine in `pipeline/generate_dataset.py` using the exact same geometric definitions as `thu_thiem_parametric_gh.py`.
2. **Parametric Authoring (`thu_thiem_parametric_gh.py`):** A production-ready Rhino 8 / Grasshopper Python 3 script component that generates:
   - The `70 m x 90 m` Thu Thiem riverfront parcel boundary (`site_crv`).
   - Solid or stepped wind-passage podium Breps (`podium_breps`).
   - Rotated, tapered, and chamfered tower Breps split at sky-garden levels (`tower_breps`).
   - Clean planar floor plates (`floor_plates`) ready for Honeybee/Radiance `sDA300/50%` grids.
   - Stage 2 shading fins and louvers (`shading_breps`) ready for Ladybug Incident Radiation and EnergyPlus cooling load simulations.
3. **Design Explorer Export:** Grasshopper Colibri / TT Toolbox (or the Python batch engine in `pipeline/generate_dataset.py`) writes `public/data/stage1_massing.json` and `public/data/stage2_facade.json` directly into the React + Three.js explorer.

---

## 2. How to Run Inside Rhino 8 / Grasshopper

1. Open **Rhino 8** with document units set to **Meters** (`Tolerance: 0.01 m`).
2. Launch **Grasshopper** and drop a **Python 3 Script** component onto the canvas.
3. Rename the component inputs to:
   - `typology` (Item, `str`): `"Compact Square"`, `"Slender Bar"`, or `"Chamfered Taper"`
   - `orientation_deg` (Item, `float`): `0`, `15`, `30`, or `45`
   - `sky_gardens` (Item, `int`): `0`, `1`, or `2`
   - `podium_porosity` (Item, `str`): `"Solid Podium"` or `"Stepped Wind-Passage"`
   - `wwr_river_pct` (Item, `float`): `30`, `45`, or `60`
   - `wwr_other_pct` (Item, `float`): `30` or `45`
   - `shading_type` (Item, `str`): `"Horizontal Fins"`, `"Vertical Fins"`, or `"Egg-Crate Louvers"`
   - `shading_depth_m` (Item, `float`): `0.0`, `0.8`, or `1.6`
4. Rename the outputs to: `site_crv`, `podium_breps`, `tower_breps`, `floor_plates`, `shading_breps`, `metrics_json`.
5. Paste the contents of `rhino_gh/thu_thiem_parametric_gh.py` into the script editor and click **OK**.
6. Connect `tower_breps` and `shading_breps` to **Ladybug Incident Radiation** (loaded with the Ho Chi Minh City Tan Son Nhat EPW weather file, `VNM_Ho.Chi.Minh.489000_IWEC.epw`) and `floor_plates` to **Honeybee Annual Daylight** (`sDA300/50%`).

---

## 3. Standalone CLI Verification

The script degrades gracefully outside Rhino so its geometric GFA/FAR calculations can be unit-tested in standard Python 3:

```powershell
python rhino_gh/thu_thiem_parametric_gh.py
```
