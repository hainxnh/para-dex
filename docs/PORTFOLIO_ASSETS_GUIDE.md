# Portfolio Assets & Interview Talking Points Guide

**Project:** Thu Thiem Riverfront Tower - Performance-Driven Parametric Design Explorer  
**Author:** Hai Ninh Nguyen  
**Target Organizations:** DMD Sun Group (Viet Nam) & Royal HaskoningDHV (New Zealand / Global)

---

## 1. Executive Summary of Winning Options

### Stage 1 Winning Base Massing: `S1-066`
- **Configuration:** `Chamfered Taper` | `30°` clockwise rotation | `2 Sky-Gardens` | `Stepped Wind-Passage` podium
- **Why It Wins (Pareto + TOPSIS Optimum):**
  - **Gross Floor Area / FAR:** `56,527 m²` (`FAR 8.97`), preserving high commercial yield on the `6,300 m²` Thu Thiem parcel.
  - **Saigon River View Ratio:** `61.0%` (captures panoramic W/SW District 1 skyline vistas via chamfered corners and `30°` plan rotation).
  - **Annual Facade Solar Radiation:** `988.8 kWh/m²/yr` (near the lowest across all 72 massing options due to tapering, chamfered edge diffusion, and sky-garden self-shading).
  - **Daylight Autonomy (`sDA300/50%`):** `66.4%` (**LEED v4.1 Pass**, `>= 55%`).
  - **Wind Comfort & Ventilation Score:** `96.0 / 100` (top-ranked across Stage 1: the stepped podium channels the prevailing `135°` SE monsoon breeze, while 2 double-height sky-gardens relieve downdraft pressure).
  - **Schematic EUI:** `131.0 kWh/m²/yr` (`29.2%` reduction vs. `185.0 kWh/m²/yr` Ho Chi Minh City baseline; **QCVN 09 Pass**).
  - **Upfront Embodied Carbon (A1–A3):** `453.6 kgCO2e/m²` (tapered upper floors reduce lateral wind overturning moment and structural steel/concrete intensity).

### Stage 2 Winning Envelope: `S2-094` (Built on `S1-066`)
- **Configuration:** `WWR 60% (River) / 45% (Other)` | `Horizontal Fins 0.8 m` | `Low-E Perf SHGC 0.32`
- **Performance Leap over Stage 1 Schematic Base:**
  - **Saigon River View Ratio:** `66.0%` (`+5.0%` visual openness toward District 1).
  - **Annual Facade Solar Radiation:** `868.3 kWh/m²/yr` (`-12.2%` vs. unshaded Stage 1 base).
  - **Daylight Autonomy (`sDA300/50%`):** `57.3%` (**LEED v4.1 Pass** maintained despite Low-E glazing and 0.8 m fins).
  - **Operational EUI:** `114.2 kWh/m²/yr` (`38.3%` reduction vs. `185.0 kWh/m²/yr` baseline; **QCVN 09 Pass**).
  - **Upfront Embodied Carbon (A1–A3):** `477.1 kgCO2e/m²` (`+23.5 kgCO2e/m²` over schematic base, avoiding the heavy `+34 kgCO2e/m²` aluminum penalty of `1.6 m` egg-crate louvers).

---

## 2. Key Pareto Trade-Offs to Demonstrate Live

1. **Developer Yield vs. Tropical Solar Load (`Stage 1`):**
   - `Slender Bar` at `0°` delivers strong daylight (`sDA > 65%`) and river frontage, but exposes its broad 48 m elevation directly to intense W/SW afternoon sun (`> 1,100 kWh/m²/yr`), driving up cooling EUI and lateral outrigger embodied carbon (`> 480 kgCO2e/m²`).
   - Rotating to `30°` with a `Chamfered Taper` form (`S1-066`) resolves this tension cleanly.
2. **Operational Energy (EUI) vs. Upfront Carbon (A1–A3) (`Stage 2`):**
   - Pushing shading depth from `0.8 m` to `1.6 m` with `Egg-Crate Louvers` drives EUI down toward `101–108 kWh/m²/yr`, but adds `+15–22 kgCO2e/m²` of extruded aluminum embodied carbon and drops `sDA` below the `55%` LEED threshold on lower-WWR options.
   - `Low-E Perf SHGC 0.32` paired with `0.8 m` `Horizontal Fins` (`S2-094`) hits the sweet spot: `< 115 kWh/m²/yr` EUI, LEED daylight compliance, high river views, and disciplined facade carbon.
3. **Glazing Spec Sensitivity (`Double Clear 0.58` vs. `Low-E 0.32`):**
   - Switching to `Low-E Perf SHGC 0.32` cuts cooling EUI by `~14–22 kWh/m²/yr` at a modest `+10 kgCO2e/m²` upfront glazing carbon delta, paying back its embodied carbon in under 1.5 years of Ho Chi Minh City grid operation.

---

## 3. Tailored Talking Points

### For DMD Sun Group (Viet Nam)
- **Commercial Value Protected by Physics:** "In Thu Thiem, the Saigon River and District 1 skyline view to the West/Southwest is the primary commercial revenue driver, yet it faces the harshest afternoon solar radiation in Ho Chi Minh City. Instead of sacrificing river views with small windows or blowing out HVAC CAPEX/OPEX with unshaded glass, this two-stage parametric explorer lets development directors and architects inspect 180 validated massing and facade options in real time."
- **Local Code & Market Alignment:** "Every option is screened automatically against Viet Nam's QCVN 09:2017/BXD energy code and LEED v4.1 daylighting (`sDA >= 55%`), while preserving high commercial GFA (`~56,500 m²`, `FAR 8.97`) and `66%` unobstructed river views."
- **Executive Decision Speed:** "The built-in Stakeholder Presets (`Developer / River View`, `LEED Gold / Net-Zero`, `Balanced Pareto`) turn weeks of static PDF option-eering into a 5-minute interactive boardroom alignment."

### For Royal HaskoningDHV (New Zealand / Global Engineering)
- **Whole-Life Carbon & Multi-Objective Rigor:** "Rather than optimizing operational energy (EUI) in isolation, the pipeline quantifies upfront A1–A3 embodied carbon alongside solar radiation, daylighting (`sDA300/50%`), and pedestrian wind comfort. The Pareto frontier makes the operational-vs-embodied carbon trade-off of deep aluminum louvers explicit."
- **Transparent, Reproducible Computational Pipeline:** "The geometry is authored as a clean Rhino 8 / Grasshopper Python (`GHPython`) component ready for Ladybug/Honeybee and Rhino MCP integration, paired with a deterministic Python simulation engine and a zero-backend React + Three.js web explorer that deploys cleanly on static hosting."
- **Climate-Specific Engineering:** "Calibrated to Ho Chi Minh City's 10.78°N solar geometry and 135° SE monsoon wind rose, the same modular architecture adapts directly to New Zealand (NZBC H1 / Green Star NZ) or global urban microclimates by swapping the EPW solar/wind calibration profile."

---

## 4. Portfolio Visual Capture Checklist

Recommended screenshots / interactive views for portfolio slides and case study pages:
1. **Stage 1 Overview (Parallel Coordinates + Isometric Grid):** Highlight `S1-066` on the Pareto frontier with `LEED Daylight Pass Only` active.
2. **Stage 2 Trade-Off View (Parallel Coordinates + 3D Solar Heat Map):** Compare `S2-094` (Balanced Optimum) vs. an unshaded `Double Clear` baseline and a `1.6 m Egg-Crate` low-EUI extreme in Compare Mode.
3. **AI Decision Co-pilot Query:** Run `"LEED daylight pass with river view > 60% and lowest carbon"` to demonstrate natural-language constraint filtering and ranked engineering recommendations.
