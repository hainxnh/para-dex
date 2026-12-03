import {
  AxisBrushes,
  AxisDefinition,
  AxisKey,
  DesignOption,
  OptionKPIs,
  Stage1Params,
  Stage2Params,
  StageNumber,
} from '../types/explorer';
import { computeAxisExtents, filterOptions, getAxesForStage } from './axes';

export type PresetId = 'developer' | 'leed' | 'pareto';

export interface RankedRecommendation {
  option: DesignOption;
  score: number; // 0..100
  highlight: string;
}

export interface CopilotResult {
  title: string;
  queryLabel: string;
  appliedBrushes: AxisBrushes;
  leedOnly: boolean;
  paretoOnly: boolean;
  matchedCount: number;
  relaxedNote?: string;
  topOptions: RankedRecommendation[];
  tradeOffSummary: string;
  recommendations: string[];
}

type Weights = Record<
  'gfa_m2' | 'river_view_pct' | 'solar_rad_kwh_m2' | 'sda_pct' | 'eui_kwh_m2' | 'wind_score' | 'embodied_carbon_kg_m2',
  number
>;

const LOWER_IS_BETTER: Record<keyof Weights, boolean> = {
  gfa_m2: false,
  river_view_pct: false,
  solar_rad_kwh_m2: true,
  sda_pct: false,
  eui_kwh_m2: true,
  wind_score: false,
  embodied_carbon_kg_m2: true,
};

function scoreTopsis(
  candidates: DesignOption[],
  allOptions: DesignOption[],
  weights: Weights
): Array<{ option: DesignOption; score: number }> {
  const keys = Object.keys(weights) as Array<keyof Weights>;
  const weightSum = keys.reduce((acc, k) => acc + weights[k], 0) || 1;

  // Compute min/max over full stage dataset for stable scoring
  const bounds: Record<string, [number, number]> = {};
  for (const k of keys) {
    let min = Infinity;
    let max = -Infinity;
    for (const opt of allOptions) {
      const v = opt.kpis[k];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    bounds[k] = [min, max === min ? min + 1 : max];
  }

  return candidates
    .map((opt) => {
      let distPos = 0;
      let distNeg = 0;
      for (const k of keys) {
        const w = weights[k] / weightSum;
        const [min, max] = bounds[k];
        const norm = (opt.kpis[k] - min) / (max - min);
        const benefit = LOWER_IS_BETTER[k] ? 1 - norm : norm;
        distPos += w * Math.pow(1 - benefit, 2);
        distNeg += w * Math.pow(benefit, 2);
      }
      const dPos = Math.sqrt(distPos);
      const dNeg = Math.sqrt(distNeg);
      const closeness = dPos + dNeg === 0 ? 0.5 : dNeg / (dPos + dNeg);
      return { option: opt, score: Math.round(closeness * 100) };
    })
    .sort((a, b) => b.score - a.score);
}

function buildOptionHighlight(opt: DesignOption): string {
  const k = opt.kpis;
  const parts = [
    `EUI ${k.eui_kwh_m2.toFixed(1)} kWh/m²·yr`,
    `sDA ${k.sda_pct.toFixed(1)}%`,
    `River ${k.river_view_pct.toFixed(1)}%`,
    `CO₂ ${Math.round(k.embodied_carbon_kg_m2)} kg/m²`,
  ];
  return parts.join(' | ');
}

function buildDesignRecommendations(
  top: DesignOption | undefined,
  stage: StageNumber
): string[] {
  if (!top) {
    return ['Relax one or more active axis constraints to restore feasible options.'];
  }
  const recs: string[] = [];
  const k = top.kpis;

  if (k.sda_pct >= 55) {
    recs.push(
      `LEED v4.1 EQ Daylight: Passes threshold at sDA ${k.sda_pct.toFixed(1)}% (>= 55% required), supporting 2 to 3 LEED points.`
    );
  } else {
    recs.push(
      `LEED v4.1 EQ Daylight: sDA is ${k.sda_pct.toFixed(1)}% (below 55% target). Increase river/perimeter WWR or reduce shading depth.`
    );
  }

  if (top.flags.qcvn09_pass) {
    recs.push(
      `QCVN 09:2017/BXD Compliance: Achieves ${k.eui_reduction_pct.toFixed(1)}% energy reduction vs. Ho Chi Minh City baseline (${k.eui_kwh_m2.toFixed(1)} kWh/m²·yr).`
    );
  } else {
    recs.push(
      `QCVN 09:2017/BXD Advisory: EUI (${k.eui_kwh_m2.toFixed(1)} kWh/m²·yr) exceeds target. Prioritize Low-E SHGC 0.32 glazing and deeper W/SW shading.`
    );
  }

  if (stage === 1) {
    const p = top.params as Stage1Params;
    recs.push(
      `Massing Strategy: ${p.typology} rotated ${p.orientation_deg}° with ${p.sky_gardens} sky garden(s) and ${p.podium_porosity} balances SE breeze capture (Wind ${k.wind_score.toFixed(0)}/100) against W/SW afternoon solar load.`
    );
  } else {
    const p = top.params as Stage2Params;
    recs.push(
      `Envelope Strategy: ${p.shading_type} (${p.shading_depth_m.toFixed(1)}m) paired with ${p.glazing_spec} and ${p.wwr_river_pct}% river WWR controls western thermal gain while preserving District 1 views.`
    );
  }

  return recs;
}

export function runStakeholderPreset(
  preset: PresetId,
  options: DesignOption[],
  stage: StageNumber
): CopilotResult {
  const axes = getAxesForStage(stage);
  const extents = computeAxisExtents(axes, options);

  let title = '';
  let queryLabel = '';
  let brushes: AxisBrushes = {};
  let leedOnly = false;
  let paretoOnly = false;
  let weights: Weights;
  let tradeOffSummary = '';

  if (preset === 'developer') {
    title = 'Developer / River View Optimum';
    queryLabel = 'Preset: Prioritize River View Ratio, GFA yield, and QCVN 09 compliance';
    const [rvMin, rvMax] = extents.river_view_pct;
    const rvCutoff = Math.round((rvMin + (rvMax - rvMin) * 0.45) * 10) / 10;
    const qcvnCap = stage === 1 ? 142 : 122;
    brushes = {
      river_view_pct: [rvCutoff, rvMax],
      eui_kwh_m2: [extents.eui_kwh_m2[0], Math.min(qcvnCap, extents.eui_kwh_m2[1])],
    };
    weights = {
      gfa_m2: 0.28,
      river_view_pct: 0.34,
      eui_kwh_m2: 0.16,
      sda_pct: 0.08,
      solar_rad_kwh_m2: 0.05,
      wind_score: 0.05,
      embodied_carbon_kg_m2: 0.04,
    };
    tradeOffSummary =
      'Maximizes commercial GFA and unobstructed W/SW Saigon River frontage while holding operational EUI within QCVN 09 limits. Moderate embodied carbon trade-off is accepted to secure premium river-facing floor plates.';
  } else if (preset === 'leed') {
    title = 'LEED Gold / Net-Zero Pathway';
    queryLabel = 'Preset: Enforce LEED v4.1 sDA >= 55%, minimize EUI and Embodied Carbon';
    leedOnly = true;
    const [euiMin, euiMax] = extents.eui_kwh_m2;
    const euiCap = Math.round((euiMin + (euiMax - euiMin) * 0.55) * 10) / 10;
    brushes = {
      eui_kwh_m2: [euiMin, euiCap],
    };
    weights = {
      eui_kwh_m2: 0.34,
      embodied_carbon_kg_m2: 0.28,
      sda_pct: 0.16,
      solar_rad_kwh_m2: 0.12,
      wind_score: 0.06,
      river_view_pct: 0.02,
      gfa_m2: 0.02,
    };
    tradeOffSummary =
      'Filters strictly to LEED v4.1 daylight-compliant schemes (sDA >= 55%) and minimizes operational EUI and upfront embodied carbon. Accepts slightly tighter river WWR or deeper shading fins to cut afternoon cooling demand.';
  } else {
    title = 'Balanced Pareto (TOPSIS)';
    queryLabel = 'Preset: Multi-objective Pareto frontier optimum across all 7 KPIs';
    paretoOnly = true;
    weights = {
      river_view_pct: 0.18,
      eui_kwh_m2: 0.20,
      sda_pct: 0.16,
      embodied_carbon_kg_m2: 0.15,
      solar_rad_kwh_m2: 0.12,
      wind_score: 0.11,
      gfa_m2: 0.08,
    };
    tradeOffSummary =
      'Applies TOPSIS multi-criteria ranking across the non-dominated Pareto frontier, balancing Saigon River views, tropical solar protection, LEED daylighting, pedestrian wind comfort, and embodied carbon without extreme compromises.';
  }

  let matched = filterOptions(options, axes, brushes, leedOnly, paretoOnly);
  let relaxedNote: string | undefined;

  if (matched.length === 0) {
    brushes = {};
    matched = filterOptions(options, axes, {}, leedOnly, false);
    if (matched.length === 0) {
      leedOnly = false;
      matched = options;
    }
    relaxedNote = 'Strict preset bounds yielded 0 exact matches; ranked closest feasible options.';
  }

  const ranked = scoreTopsis(matched, options, weights)
    .slice(0, 3)
    .map((r) => ({
      option: r.option,
      score: r.score,
      highlight: buildOptionHighlight(r.option),
    }));

  return {
    title,
    queryLabel,
    appliedBrushes: brushes,
    leedOnly,
    paretoOnly,
    matchedCount: matched.length,
    relaxedNote,
    topOptions: ranked,
    tradeOffSummary,
    recommendations: buildDesignRecommendations(ranked[0]?.option, stage),
  };
}

function extractThreshold(
  text: string,
  patterns: RegExp[]
): { op: 'gt' | 'lt'; value: number } | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const opWord = (m[1] || '').toLowerCase();
      const val = parseFloat(m[2]);
      if (Number.isFinite(val)) {
        const isLt =
          opWord.includes('<') ||
          opWord.includes('under') ||
          opWord.includes('below') ||
          opWord.includes('max') ||
          opWord.includes('less');
        return { op: isLt ? 'lt' : 'gt', value: val };
      }
    }
  }
  return null;
}

function setCategoryBrush(
  brushes: AxisBrushes,
  axes: AxisDefinition[],
  key: AxisKey,
  matchSubstring: string
) {
  const axis = axes.find((a) => a.key === key);
  if (!axis || !axis.categories) return;
  const idx = axis.categories.findIndex((c) =>
    c.toLowerCase().includes(matchSubstring.toLowerCase())
  );
  if (idx >= 0) {
    brushes[key] = [idx, idx];
  }
}

export function runNaturalLanguageQuery(
  rawQuery: string,
  options: DesignOption[],
  stage: StageNumber
): CopilotResult {
  const q = rawQuery.trim().toLowerCase();
  const axes = getAxesForStage(stage);
  const extents = computeAxisExtents(axes, options);

  const brushes: AxisBrushes = {};
  let leedOnly = false;
  let paretoOnly = false;

  const weights: Weights = {
    gfa_m2: 0.1,
    river_view_pct: 0.16,
    solar_rad_kwh_m2: 0.14,
    sda_pct: 0.16,
    eui_kwh_m2: 0.18,
    wind_score: 0.12,
    embodied_carbon_kg_m2: 0.14,
  };

  const parsedConstraints: string[] = [];

  // Boolean flags
  if (q.includes('leed') || q.includes('daylight pass')) {
    leedOnly = true;
    parsedConstraints.push('LEED sDA >= 55%');
  }
  if (q.includes('pareto') || q.includes('frontier') || q.includes('optimal')) {
    paretoOnly = true;
    parsedConstraints.push('Pareto frontier');
  }
  if (q.includes('qcvn')) {
    const [min, max] = extents.eui_kwh_m2;
    brushes.eui_kwh_m2 = [min, Math.min(120, max)];
    parsedConstraints.push('QCVN 09 (EUI <= 120)');
  }

  // Numeric threshold extraction
  const riverThresh = extractThreshold(q, [
    /river\s*(?:view)?\s*(>=|>|<=|<|above|over|under|below|at least|min|max)?\s*(\d+(?:\.\d+)?)\s*%?/,
    /(>=|>|above|over|at least)\s*(\d+(?:\.\d+)?)\s*%?\s*river/,
  ]);
  if (riverThresh) {
    const [min, max] = extents.river_view_pct;
    brushes.river_view_pct =
      riverThresh.op === 'gt'
        ? [Math.max(min, riverThresh.value), max]
        : [min, Math.min(max, riverThresh.value)];
    parsedConstraints.push(
      `River View ${riverThresh.op === 'gt' ? '>=' : '<='} ${riverThresh.value}%`
    );
  }

  const euiThresh = extractThreshold(q, [
    /eui\s*(<=|<|>=|>|under|below|above|over|max|min)?\s*(\d+(?:\.\d+)?)/,
    /(under|below|<=|<)\s*(\d+(?:\.\d+)?)\s*(?:kwh|eui)/,
  ]);
  if (euiThresh) {
    const [min, max] = extents.eui_kwh_m2;
    brushes.eui_kwh_m2 =
      euiThresh.op === 'lt'
        ? [min, Math.min(max, euiThresh.value)]
        : [Math.max(min, euiThresh.value), max];
    parsedConstraints.push(`EUI ${euiThresh.op === 'lt' ? '<=' : '>='} ${euiThresh.value}`);
  }

  const sdaThresh = extractThreshold(q, [
    /(?:sda|daylight)\s*(>=|>|<=|<|above|over|under|below|at least)?\s*(\d+(?:\.\d+)?)\s*%?/,
  ]);
  if (sdaThresh) {
    const [min, max] = extents.sda_pct;
    brushes.sda_pct =
      sdaThresh.op === 'gt'
        ? [Math.max(min, sdaThresh.value), max]
        : [min, Math.min(max, sdaThresh.value)];
    parsedConstraints.push(`sDA ${sdaThresh.op === 'gt' ? '>=' : '<='} ${sdaThresh.value}%`);
  }

  const carbonThresh = extractThreshold(q, [
    /(?:carbon|co2)\s*(<=|<|>=|>|under|below|max)?\s*(\d+(?:\.\d+)?)/,
  ]);
  if (carbonThresh) {
    const [min, max] = extents.embodied_carbon_kg_m2;
    brushes.embodied_carbon_kg_m2 =
      carbonThresh.op === 'lt'
        ? [min, Math.min(max, carbonThresh.value)]
        : [Math.max(min, carbonThresh.value), max];
    parsedConstraints.push(
      `Carbon ${carbonThresh.op === 'lt' ? '<=' : '>='} ${carbonThresh.value}`
    );
  }

  const windThresh = extractThreshold(q, [
    /wind(?:\s*comfort|\s*score)?\s*(>=|>|<=|<|above|over|at least)?\s*(\d+(?:\.\d+)?)/,
  ]);
  if (windThresh) {
    const [min, max] = extents.wind_score;
    brushes.wind_score =
      windThresh.op === 'gt'
        ? [Math.max(min, windThresh.value), max]
        : [min, Math.min(max, windThresh.value)];
    parsedConstraints.push(`Wind ${windThresh.op === 'gt' ? '>=' : '<='} ${windThresh.value}`);
  }

  // Stage-specific parameter matching
  if (stage === 1) {
    if (q.includes('chamfer') || q.includes('taper')) {
      setCategoryBrush(brushes, axes, 'typology', 'chamfered');
      parsedConstraints.push('Typology: Chamfered Taper');
    } else if (q.includes('slender') || q.includes('bar')) {
      setCategoryBrush(brushes, axes, 'typology', 'slender');
      parsedConstraints.push('Typology: Slender Bar');
    } else if (q.includes('compact') || q.includes('square')) {
      setCategoryBrush(brushes, axes, 'typology', 'compact');
      parsedConstraints.push('Typology: Compact Square');
    }

    if (q.includes('sky garden') || q.includes('sky-garden')) {
      brushes.sky_gardens = [1, 2];
      parsedConstraints.push('Sky Gardens >= 1');
    }
    if (q.includes('stepped') || q.includes('wind-passage') || q.includes('porous')) {
      setCategoryBrush(brushes, axes, 'podium_porosity', 'stepped');
      parsedConstraints.push('Podium: Stepped Wind-Passage');
    }
  } else {
    if (q.includes('horizontal')) {
      setCategoryBrush(brushes, axes, 'shading_type', 'horizontal');
      parsedConstraints.push('Shading: Horizontal Fins');
    } else if (q.includes('vertical')) {
      setCategoryBrush(brushes, axes, 'shading_type', 'vertical');
      parsedConstraints.push('Shading: Vertical Fins');
    } else if (q.includes('egg') || q.includes('louver')) {
      setCategoryBrush(brushes, axes, 'shading_type', 'egg-crate');
      parsedConstraints.push('Shading: Egg-Crate Louvers');
    }

    if (q.includes('low-e') || q.includes('0.32')) {
      setCategoryBrush(brushes, axes, 'glazing_spec', 'low-e');
      parsedConstraints.push('Glazing: Low-E 0.32');
    } else if (q.includes('clear') || q.includes('0.58')) {
      setCategoryBrush(brushes, axes, 'glazing_spec', 'clear');
      parsedConstraints.push('Glazing: Double Clear 0.58');
    }
  }

  // Objective weighting shifts
  if (q.includes('carbon') || q.includes('co2') || q.includes('embodied')) {
    weights.embodied_carbon_kg_m2 += 0.4;
  }
  if (q.includes('eui') || q.includes('energy') || q.includes('net-zero')) {
    weights.eui_kwh_m2 += 0.4;
  }
  if (q.includes('river') || q.includes('view')) {
    weights.river_view_pct += 0.35;
  }
  if (q.includes('wind') || q.includes('breeze') || q.includes('comfort')) {
    weights.wind_score += 0.4;
  }
  if (q.includes('solar') || q.includes('radiation') || q.includes('heat')) {
    weights.solar_rad_kwh_m2 += 0.35;
  }
  if (q.includes('daylight') || q.includes('sda')) {
    weights.sda_pct += 0.3;
  }
  if (q.includes('gfa') || q.includes('area') || q.includes('yield')) {
    weights.gfa_m2 += 0.35;
  }

  let matched = filterOptions(options, axes, brushes, leedOnly, paretoOnly);
  let relaxedNote: string | undefined;

  if (matched.length === 0) {
    // Try relaxing paretoOnly first
    if (paretoOnly) {
      paretoOnly = false;
      matched = filterOptions(options, axes, brushes, leedOnly, false);
      if (matched.length > 0) {
        relaxedNote = 'Relaxed Pareto-only filter to find options matching your numeric thresholds.';
      }
    }
  }

  if (matched.length === 0) {
    // Relax numeric brushes while keeping categorical/leed if possible
    const catOnly: AxisBrushes = {};
    for (const axis of axes) {
      if (axis.type === 'categorical' && brushes[axis.key]) {
        catOnly[axis.key] = brushes[axis.key];
      }
    }
    matched = filterOptions(options, axes, catOnly, leedOnly, false);
    if (matched.length > 0) {
      relaxedNote =
        'No option met every numeric threshold simultaneously; showing closest matches ranked by your priorities.';
    } else {
      matched = options;
      relaxedNote =
        'Constraints were mutually exclusive in this stage; ranked full dataset by your stated goals.';
    }
  }

  const ranked = scoreTopsis(matched, options, weights)
    .slice(0, 3)
    .map((r) => ({
      option: r.option,
      score: r.score,
      highlight: buildOptionHighlight(r.option),
    }));

  const top = ranked[0]?.option;
  const constraintText =
    parsedConstraints.length > 0
      ? `Applied filters: ${parsedConstraints.join(', ')}. `
      : 'Applied multi-objective ranking across all options. ';

  const tradeOffSummary = top
    ? `${constraintText}Top ranked option ${top.id} (${top.label}) scores ${ranked[0].score}/100, delivering ${top.kpis.eui_kwh_m2.toFixed(1)} kWh/m²·yr EUI, ${top.kpis.sda_pct.toFixed(1)}% sDA, and ${top.kpis.river_view_pct.toFixed(1)}% river frontage.`
    : `${constraintText}No feasible design options found.`;

  return {
    title: 'Query Analysis Result',
    queryLabel: `"${rawQuery.trim()}"`,
    appliedBrushes: relaxedNote ? {} : brushes,
    leedOnly,
    paretoOnly,
    matchedCount: matched.length,
    relaxedNote,
    topOptions: ranked,
    tradeOffSummary,
    recommendations: buildDesignRecommendations(top, stage),
  };
}

export function getExamplePrompts(stage: StageNumber): string[] {
  if (stage === 1) {
    return [
      'LEED daylight pass with river view > 60% and lowest carbon',
      'Best wind comfort and sky gardens with chamfered taper',
      'Lowest EUI under 136 with stepped wind-passage podium',
    ];
  }
  return [
    'LEED daylight pass with river view > 60% and lowest carbon',
    'Lowest EUI under 115 with horizontal fins',
    'Best daylight sDA with Low-E 0.32 and egg-crate louvers',
  ];
}

export function getKpiLabel(key: keyof OptionKPIs): string {
  const map: Record<keyof OptionKPIs, string> = {
    gfa_m2: 'GFA (m²)',
    far: 'FAR',
    river_view_pct: 'River View (%)',
    solar_rad_kwh_m2: 'Solar Rad (kWh/m²)',
    sda_pct: 'Daylight sDA (%)',
    eui_kwh_m2: 'EUI (kWh/m²·yr)',
    eui_reduction_pct: 'EUI Reduction (%)',
    wind_score: 'Wind Comfort (/100)',
    embodied_carbon_kg_m2: 'Embodied Carbon (kgCO₂e/m²)',
  };
  return map[key];
}
