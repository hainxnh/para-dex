import {
  AxisBrushes,
  AxisDefinition,
  AxisKey,
  ColorByMetric,
  DesignOption,
  Stage1Params,
  Stage2Params,
  StageNumber,
} from '../types/explorer';

const KPI_AXES: AxisDefinition[] = [
  {
    key: 'gfa_m2',
    label: 'Gross Floor Area',
    shortLabel: 'GFA',
    unit: 'm²',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: false,
    accessor: (o) => o.kpis.gfa_m2,
    format: (v) => `${Math.round(Number(v)).toLocaleString()}`,
  },
  {
    key: 'river_view_pct',
    label: 'River View Ratio',
    shortLabel: 'RIVER VIEW',
    unit: '%',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: false,
    accessor: (o) => o.kpis.river_view_pct,
    format: (v) => `${Number(v).toFixed(1)}%`,
  },
  {
    key: 'solar_rad_kwh_m2',
    label: 'Solar Radiation',
    shortLabel: 'SOLAR RAD',
    unit: 'kWh/m²',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: true,
    accessor: (o) => o.kpis.solar_rad_kwh_m2,
    format: (v) => `${Math.round(Number(v))}`,
  },
  {
    key: 'sda_pct',
    label: 'Daylight sDA',
    shortLabel: 'sDA',
    unit: '%',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: false,
    benchmark: {
      value: 55,
      label: 'LEED >= 55%',
      color: '#2E7D5B',
    },
    accessor: (o) => o.kpis.sda_pct,
    format: (v) => `${Number(v).toFixed(1)}%`,
  },
  {
    key: 'eui_kwh_m2',
    label: 'Energy Use Intensity',
    shortLabel: 'EUI',
    unit: 'kWh/m²·yr',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: true,
    benchmark: {
      value: 120,
      label: 'QCVN 09',
      color: '#003453',
    },
    accessor: (o) => o.kpis.eui_kwh_m2,
    format: (v) => `${Number(v).toFixed(1)}`,
  },
  {
    key: 'wind_score',
    label: 'Wind Comfort',
    shortLabel: 'WIND',
    unit: '/100',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: false,
    accessor: (o) => o.kpis.wind_score,
    format: (v) => `${Number(v).toFixed(1)}`,
  },
  {
    key: 'embodied_carbon_kg_m2',
    label: 'Embodied Carbon',
    shortLabel: 'CARBON',
    unit: 'kgCO₂e/m²',
    kind: 'kpi',
    type: 'numeric',
    lowerIsBetter: true,
    accessor: (o) => o.kpis.embodied_carbon_kg_m2,
    format: (v) => `${Math.round(Number(v))}`,
  },
];

export const STAGE1_AXES: AxisDefinition[] = [
  {
    key: 'typology',
    label: 'Tower Typology',
    shortLabel: 'TYPOLOGY',
    kind: 'input',
    type: 'categorical',
    categories: ['Compact Square', 'Slender Bar', 'Chamfered Taper'],
    accessor: (o) => (o.params as Stage1Params).typology,
    format: (v) => String(v),
  },
  {
    key: 'orientation_deg',
    label: 'Orientation',
    shortLabel: 'ANGLE',
    unit: 'deg',
    kind: 'input',
    type: 'numeric',
    accessor: (o) => (o.params as Stage1Params).orientation_deg,
    format: (v) => `${v}°`,
  },
  {
    key: 'sky_gardens',
    label: 'Sky Gardens',
    shortLabel: 'SKY GRDN',
    unit: 'lvls',
    kind: 'input',
    type: 'numeric',
    accessor: (o) => (o.params as Stage1Params).sky_gardens,
    format: (v) => `${v}`,
  },
  {
    key: 'podium_porosity',
    label: 'Podium Porosity',
    shortLabel: 'PODIUM',
    kind: 'input',
    type: 'categorical',
    categories: ['Solid Podium', 'Stepped Wind-Passage'],
    accessor: (o) => (o.params as Stage1Params).podium_porosity,
    format: (v) => (String(v) === 'Stepped Wind-Passage' ? 'Stepped' : 'Solid'),
  },
  ...KPI_AXES,
];

export const STAGE2_AXES: AxisDefinition[] = [
  {
    key: 'wwr_river_pct',
    label: 'WWR River (W/SW)',
    shortLabel: 'WWR RIVER',
    unit: '%',
    kind: 'input',
    type: 'numeric',
    accessor: (o) => (o.params as Stage2Params).wwr_river_pct,
    format: (v) => `${v}%`,
  },
  {
    key: 'wwr_other_pct',
    label: 'WWR Other',
    shortLabel: 'WWR OTHER',
    unit: '%',
    kind: 'input',
    type: 'numeric',
    accessor: (o) => (o.params as Stage2Params).wwr_other_pct,
    format: (v) => `${v}%`,
  },
  {
    key: 'shading_type',
    label: 'Shading Type',
    shortLabel: 'SHADING',
    kind: 'input',
    type: 'categorical',
    categories: ['Horizontal Fins', 'Vertical Fins', 'Egg-Crate Louvers'],
    accessor: (o) => (o.params as Stage2Params).shading_type,
    format: (v) => {
      const s = String(v);
      if (s === 'Horizontal Fins') return 'Horiz. Fins';
      if (s === 'Vertical Fins') return 'Vert. Fins';
      return 'Egg-Crate';
    },
  },
  {
    key: 'shading_depth_m',
    label: 'Shading Depth',
    shortLabel: 'DEPTH',
    unit: 'm',
    kind: 'input',
    type: 'numeric',
    accessor: (o) => (o.params as Stage2Params).shading_depth_m,
    format: (v) => `${Number(v).toFixed(1)}m`,
  },
  {
    key: 'glazing_spec',
    label: 'Glazing Spec',
    shortLabel: 'GLAZING',
    kind: 'input',
    type: 'categorical',
    categories: ['Double Clear SHGC 0.58', 'Low-E Perf SHGC 0.32'],
    accessor: (o) => (o.params as Stage2Params).glazing_spec,
    format: (v) => (String(v).includes('Low-E') ? 'Low-E 0.32' : 'Clear 0.58'),
  },
  ...KPI_AXES,
];

export function getAxesForStage(stage: StageNumber): AxisDefinition[] {
  const base = stage === 1 ? STAGE1_AXES : STAGE2_AXES;
  return base.map((axis) => {
    if (axis.key === 'eui_kwh_m2') {
      return {
        ...axis,
        benchmark: {
          value: stage === 1 ? 142 : 122,
          label: stage === 1 ? 'QCVN 09 <= 142' : 'QCVN 09 <= 122',
          color: '#003453',
        },
      };
    }
    return axis;
  });
}

export function getNumericValue(axis: AxisDefinition, option: DesignOption): number {
  const raw = axis.accessor(option);
  if (axis.type === 'categorical' && axis.categories) {
    const idx = axis.categories.indexOf(String(raw));
    return idx >= 0 ? idx : 0;
  }
  return Number(raw);
}

export function computeAxisExtents(
  axes: AxisDefinition[],
  options: DesignOption[]
): Record<AxisKey, [number, number]> {
  const extents = {} as Record<AxisKey, [number, number]>;
  for (const axis of axes) {
    if (axis.type === 'categorical' && axis.categories) {
      extents[axis.key] = [0, Math.max(1, axis.categories.length - 1)];
    } else {
      let min = Infinity;
      let max = -Infinity;
      for (const opt of options) {
        const v = getNumericValue(axis, opt);
        if (v < min) min = v;
        if (v > max) max = v;
      }
      if (!Number.isFinite(min) || !Number.isFinite(max)) {
        min = 0;
        max = 1;
      } else if (min === max) {
        min -= 1;
        max += 1;
      }
      // Include benchmark in extent if close or outside
      if (axis.benchmark) {
        if (axis.benchmark.value < min) min = Math.floor(axis.benchmark.value - 2);
        if (axis.benchmark.value > max) max = Math.ceil(axis.benchmark.value + 2);
      }
      extents[axis.key] = [min, max];
    }
  }
  return extents;
}

export function filterOptions(
  options: DesignOption[],
  axes: AxisDefinition[],
  brushes: AxisBrushes,
  leedOnly: boolean,
  paretoOnly: boolean
): DesignOption[] {
  return options.filter((opt) => {
    if (leedOnly && !opt.flags.leed_daylight_pass) return false;
    if (paretoOnly && !opt.flags.is_pareto) return false;

    for (const axis of axes) {
      const range = brushes[axis.key];
      if (!range) continue;
      const val = getNumericValue(axis, opt);
      const eps = axis.type === 'categorical' ? 0.05 : 1e-6;
      if (val < range[0] - eps || val > range[1] + eps) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Swiss thermal/performance ramp:
 * t = 0 (best / cool) -> #003453 (Swiss Navy)
 * t = 0.35 -> #5A7D95 (Swiss Slate)
 * t = 0.7 -> #E6A15C (Warm Ochre)
 * t = 1.0 (worst / hot) -> #C84B31 (Thermal Alert)
 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) =>
    Math.max(0, Math.min(255, Math.round(c)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const RAMP_STOPS: Array<{ t: number; rgb: [number, number, number] }> = [
  { t: 0.0, rgb: hexToRgb('#003453') },
  { t: 0.35, rgb: hexToRgb('#5A7D95') },
  { t: 0.72, rgb: hexToRgb('#E6A15C') },
  { t: 1.0, rgb: hexToRgb('#C84B31') },
];

export function sampleSwissThermalColor(tRaw: number): string {
  const t = Math.max(0, Math.min(1, tRaw));
  for (let i = 0; i < RAMP_STOPS.length - 1; i++) {
    const a = RAMP_STOPS[i];
    const b = RAMP_STOPS[i + 1];
    if (t >= a.t && t <= b.t) {
      const localT = (t - a.t) / (b.t - a.t);
      return rgbToHex(
        lerp(a.rgb[0], b.rgb[0], localT),
        lerp(a.rgb[1], b.rgb[1], localT),
        lerp(a.rgb[2], b.rgb[2], localT)
      );
    }
  }
  return '#C84B31';
}

export function getOptionStrokeColor(
  opt: DesignOption,
  colorBy: ColorByMetric,
  extents: Record<AxisKey, [number, number]>
): string {
  const [min, max] = extents[colorBy] || [0, 1];
  const val = opt.kpis[colorBy];
  let norm = max > min ? (val - min) / (max - min) : 0.5;
  // For river_view_pct, higher is better (so invert so high view = cool Swiss Navy)
  if (colorBy === 'river_view_pct') {
    norm = 1 - norm;
  }
  return sampleSwissThermalColor(norm);
}

export const COLOR_BY_OPTIONS: Array<{
  key: ColorByMetric;
  label: string;
  lowLabel: string;
  highLabel: string;
}> = [
  { key: 'eui_kwh_m2', label: 'EUI (kWh/m²·yr)', lowLabel: 'Low EUI', highLabel: 'High EUI' },
  { key: 'solar_rad_kwh_m2', label: 'Solar Radiation', lowLabel: 'Cool', highLabel: 'Hot' },
  { key: 'river_view_pct', label: 'River View %', lowLabel: 'High View', highLabel: 'Low View' },
  {
    key: 'embodied_carbon_kg_m2',
    label: 'Embodied Carbon',
    lowLabel: 'Low CO₂',
    highLabel: 'High CO₂',
  },
];
