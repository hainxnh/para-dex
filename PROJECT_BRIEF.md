# Thu Thiem Riverfront Tower - Performance-Driven Parametric Design Explorer

**Author:** Hai Ninh Nguyen  
**Context:** Computational Design & Building Performance Portfolio (Viet Nam / New Zealand)  
**Target Benchmarks:** QCVN 09:2017/BXD (Energy Efficiency in Buildings, Viet Nam) & LEED v4.1 BD+C (Indoor Environmental Quality - Daylight, Optimize Energy Performance)

---

## 1. Site & Climate Brief

- **Location:** Thu Thiem New Urban Area, Thu Duc City, Ho Chi Minh City, Viet Nam (10.78°N, 106.72°E; Koppen climate Aw - tropical savanna).
- **Parcel Geometry:** 70 m (W-E) x 90 m (N-S) riverfront plot (6,300 m² site area), situated on the eastern bank of the Saigon River.
- **View & Urban Context:** Panoramic unobstructed views across the Saigon River toward the District 1 skyline lie directly to the West and Southwest (azimuth 225°–270°, centered at 245° WSW).
- **Microclimate & Wind Rose:**
  - Prevailing cool monsoon breezes arrive predominantly from the Southeast (135° SE) during the dry-to-wet transition and Southwest (225° SW) during the wet season, with annual mean wind speeds of 3.2–4.0 m/s at 10 m reference height.
  - Peak ambient dry-bulb temperatures reach 35–38°C with high relative humidity (70–85%), making solar heat gain control and natural pedestrian ventilation critical.
- **Core Architectural Tension:**
  - The highest-value real-estate frontage (Saigon River and District 1 skyline to the W/SW) coincides directly with the harshest low-angle tropical afternoon solar radiation. Maximizing river views without intelligent massing rotation, self-shading geometry, and calibrated facade shading causes severe cooling load spikes (EUI) and visual glare.

---

## 2. Program & Regulatory Targets

| Metric | Target / Compliance Threshold | Standard / Rationale |
|---|---|---|
| Site Area | 6,300 m² (70 m x 90 m) | Thu Thiem riverfront mixed-use parcel |
| Target GFA / FAR | ~54,000–62,000 m² (FAR 8.5–9.8) | Commercial office tower + active retail podium |
| Spatial Daylight Autonomy (`sDA300/50%`) | `>= 55%` (LEED v4.1 Pass; `>= 75%` stretch) | LEED v4.1 BD+C EQ Daylight credit |
| Energy Use Intensity (`EUI`) | `<= 135 kWh/m²/yr` (Stage 2 target `< 115`) | QCVN 09:2017/BXD & ASHRAE 90.1-2019 tropical baseline (`185 kWh/m²/yr`) |
| Facade Solar Radiation | Minimize W/SW incident load (`<= 1,100 kWh/m²/yr`) | QCVN 09 OTTV (`<= 60 W/m²` envelope equivalent) |
| Wind Comfort & Ventilation Score | `>= 75 / 100` | Pedestrian podium comfort + sky-garden cross-ventilation |
| Upfront Embodied Carbon (A1–A3) | Minimize (`<= 475 kgCO2e/m²` target) | Whole-life carbon trade-off against aluminum shading & glazing |

---

## 3. Two-Stage Parametric Optimization Workflow

To mirror real-world high-rise design delivery from Concept Design (RIBA Stage 2 / Schematic) to Facade Engineering (RIBA Stage 3 / Design Development), the study separates macro-scale geometry from envelope detailing:

### Stage 1: Macro Massing Study (72 Design Options)
Evaluates how tower typology, plan rotation, sky-garden porosity, and podium stepping balance Saigon River views against solar exposure, wind flow, and structural embodied carbon.
- **Typology (3):** `Compact Square`, `Slender Bar`, `Chamfered Taper`
- **Orientation Rotation (4):** `0°`, `15°`, `30°`, `45°` (clockwise from N-S axis)
- **Sky-Gardens (3):** `0`, `1`, `2` (double-height vegetated wind-relief & daylight decks)
- **Podium Porosity (2):** `Solid Podium`, `Stepped Wind-Passage` (SE-to-NW breezeway)
- **Outcome:** Identifies the Pareto frontier and selects a single **Recommended Base Massing** carried forward into Stage 2.

### Stage 2: Facade & Envelope Optimization (108 Design Options)
Locks the winning Stage 1 massing and systematically tunes the building skin across river-facing (W/SW) and secondary elevations.
- **River-Facing WWR (3):** `30%`, `45%`, `60%`
- **Other Elevations WWR (2):** `30%`, `45%`
- **Shading System (3):** `Horizontal Fins`, `Vertical Fins`, `Egg-Crate Louvers`
- **Shading Depth (3):** `0.0 m`, `0.8 m`, `1.6 m`
- **Glazing Specification (2):** `Double Clear SHGC 0.58`, `Low-E Perf SHGC 0.32`
- **Outcome:** Exposes the multi-objective trade-off between daylighting (`sDA`), operational energy (`EUI`), visual connection (`River View`), and upfront facade carbon (`A1–A3`), allowing developers, architects, and sustainability engineers to converge on an evidence-backed final envelope.

---

## 4. Technical Architecture

1. **Agentic CAD & Parametric Authoring (`rhino_gh/`):** Rhino 8 / Grasshopper Python (`GHPython`) parametric generator structured for Ladybug Tools solar/daylight analysis and Rhino MCP automation.
2. **Physics-Grounded Simulation Pipeline (`pipeline/generate_dataset.py`):** Calibrated Ho Chi Minh City (10.78°N) solar azimuth/altitude model, SE monsoon wind-tunnel proxy, Radiance-calibrated sDA response surface, QCVN 09 / ASHRAE 90.1 cooling EUI balance, and A1–A3 structural + facade embodied carbon accounting, exporting JSON datasets and isometric false-color SVG thumbnails.
3. **Interactive Performance Explorer (`src/`):** Browser-based Parallel Coordinates, sortable thumbnail grid, real-time Three.js 3D massing/facade viewer with Solar Heat Map toggle, side-by-side comparison matrix, and deterministic AI Decision Co-pilot.
