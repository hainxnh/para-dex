export type StageNumber = 1 | 2;

export interface SiteMetadata {
  name: string;
  lat: number;
  lon: number;
  plot_width_m: number;
  plot_depth_m: number;
  plot_area_m2: number;
  river_azimuth_deg: number;
  prevailing_wind_deg: number;
  baseline_eui_kwh_m2: number;
}

export interface DatasetSummary {
  total_options: number;
  pareto_count: number;
  leed_daylight_pass_count: number;
  qcvn09_pass_count: number;
}

export interface Stage1Params {
  typology: 'Compact Square' | 'Slender Bar' | 'Chamfered Taper';
  orientation_deg: 0 | 15 | 30 | 45;
  sky_gardens: 0 | 1 | 2;
  podium_porosity: 'Solid Podium' | 'Stepped Wind-Passage';
}

export interface Stage2Params {
  wwr_river_pct: 30 | 45 | 60;
  wwr_other_pct: 30 | 45;
  shading_type: 'Horizontal Fins' | 'Vertical Fins' | 'Egg-Crate Louvers';
  shading_depth_m: 0.0 | 0.8 | 1.6;
  glazing_spec: 'Double Clear SHGC 0.58' | 'Low-E Perf SHGC 0.32';
}

export interface OptionKPIs {
  gfa_m2: number;
  far: number;
  river_view_pct: number;
  solar_rad_kwh_m2: number;
  sda_pct: number;
  eui_kwh_m2: number;
  eui_reduction_pct: number;
  wind_score: number;
  embodied_carbon_kg_m2: number;
}

export interface OptionFlags {
  leed_daylight_pass: boolean;
  qcvn09_pass: boolean;
  is_pareto: boolean;
  is_recommended_base?: boolean;
  is_recommended_final?: boolean;
}

export interface FaceSolar {
  front_w: number;
  back_e: number;
  left_s: number;
  right_n: number;
}

export interface OptionGeometry {
  tower_width_m: number;
  tower_depth_m: number;
  tower_height_m: number;
  tower_floors: number;
  rotation_deg: number;
  chamfer_m: number;
  taper_ratio: number;
  sky_garden_levels: number[];
  podium_width_m: number;
  podium_depth_m: number;
  podium_height_m: number;
  podium_stepped: boolean;
  face_solar_kwh_m2: FaceSolar;
  // Stage 2 additions
  wwr_river_pct?: number;
  wwr_other_pct?: number;
  shading_type?: 'Horizontal Fins' | 'Vertical Fins' | 'Egg-Crate Louvers';
  shading_depth_m?: number;
  glazing_shgc?: number;
  glazing_u_value?: number;
}

export interface DesignOption {
  id: string;
  stage: StageNumber;
  label: string;
  params: Stage1Params | Stage2Params;
  kpis: OptionKPIs;
  flags: OptionFlags;
  thumbnail: string;
  geometry: OptionGeometry;
}

export interface StageDataset {
  stage: StageNumber;
  title: string;
  site: SiteMetadata;
  recommended_base_id?: string;
  base_massing_id?: string;
  base_massing_label?: string;
  recommended_option_id?: string;
  summary: DatasetSummary;
  options: DesignOption[];
}

export type ColorByMetric =
  | 'eui_kwh_m2'
  | 'solar_rad_kwh_m2'
  | 'river_view_pct'
  | 'embodied_carbon_kg_m2';

export type AxisKey =
  | 'typology'
  | 'orientation_deg'
  | 'sky_gardens'
  | 'podium_porosity'
  | 'wwr_river_pct'
  | 'wwr_other_pct'
  | 'shading_type'
  | 'shading_depth_m'
  | 'glazing_spec'
  | 'gfa_m2'
  | 'river_view_pct'
  | 'solar_rad_kwh_m2'
  | 'sda_pct'
  | 'eui_kwh_m2'
  | 'wind_score'
  | 'embodied_carbon_kg_m2';

export interface AxisDefinition {
  key: AxisKey;
  label: string;
  shortLabel: string;
  unit?: string;
  kind: 'input' | 'kpi';
  type: 'numeric' | 'categorical';
  categories?: string[];
  /** For numeric axes, lowerIsBetter helps color ramps & tooltips */
  lowerIsBetter?: boolean;
  /** Optional benchmark line on the axis */
  benchmark?: {
    value: number;
    label: string;
    color: string;
  };
  accessor: (opt: DesignOption) => number | string;
  format: (val: number | string) => string;
}

/**
 * Brush range in normalized [0, 1] domain (0 = bottom of axis, 1 = top of axis)
 * or actual numeric [min, max] for numeric axes.
 * We store actual numeric [min, max] for numeric axes, and for categorical axes
 * we map categories to indices 0..(n-1) and store [minIdx, maxIdx].
 */
export type AxisBrushes = Partial<Record<AxisKey, [number, number]>>;

export type SortKey = keyof OptionKPIs | 'id';
export type SortDirection = 'asc' | 'desc';
