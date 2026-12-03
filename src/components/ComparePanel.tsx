import React from 'react';
import { X } from 'lucide-react';
import {
  AxisKey,
  DesignOption,
  OptionKPIs,
  Stage1Params,
  Stage2Params,
  StageNumber,
} from '../types/explorer';

interface ComparePanelProps {
  options: DesignOption[];
  extents: Record<AxisKey, [number, number]>;
  stage: StageNumber;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onInspect: (id: string) => void;
}

const COMPARE_COLORS = ['#003453', '#5A7D95', '#C84B31'];
const COMPARE_LABELS = ['Option A', 'Option B', 'Option C'];

interface KpiRow {
  key: keyof OptionKPIs;
  axisKey?: AxisKey;
  label: string;
  unit: string;
  lowerIsBetter: boolean;
  format: (v: number) => string;
}

const KPI_ROWS: KpiRow[] = [
  {
    key: 'gfa_m2',
    axisKey: 'gfa_m2',
    label: 'Gross Floor Area',
    unit: 'm²',
    lowerIsBetter: false,
    format: (v) => Math.round(v).toLocaleString(),
  },
  {
    key: 'river_view_pct',
    axisKey: 'river_view_pct',
    label: 'River View Ratio',
    unit: '%',
    lowerIsBetter: false,
    format: (v) => `${v.toFixed(1)}%`,
  },
  {
    key: 'solar_rad_kwh_m2',
    axisKey: 'solar_rad_kwh_m2',
    label: 'Solar Radiation',
    unit: 'kWh/m²',
    lowerIsBetter: true,
    format: (v) => `${Math.round(v)}`,
  },
  {
    key: 'sda_pct',
    axisKey: 'sda_pct',
    label: 'Daylight sDA',
    unit: '%',
    lowerIsBetter: false,
    format: (v) => `${v.toFixed(1)}%`,
  },
  {
    key: 'eui_kwh_m2',
    axisKey: 'eui_kwh_m2',
    label: 'Energy Use Intensity',
    unit: 'kWh/m²·yr',
    lowerIsBetter: true,
    format: (v) => v.toFixed(1),
  },
  {
    key: 'wind_score',
    axisKey: 'wind_score',
    label: 'Wind Comfort Score',
    unit: '/100',
    lowerIsBetter: false,
    format: (v) => v.toFixed(1),
  },
  {
    key: 'embodied_carbon_kg_m2',
    axisKey: 'embodied_carbon_kg_m2',
    label: 'Embodied Carbon',
    unit: 'kgCO₂e/m²',
    lowerIsBetter: true,
    format: (v) => `${Math.round(v)}`,
  },
];

const RADAR_SHORT: Record<string, string> = {
  gfa_m2: 'GFA',
  river_view_pct: 'RIVER VIEW',
  solar_rad_kwh_m2: 'SOLAR PROT.',
  sda_pct: 'DAYLIGHT',
  eui_kwh_m2: 'LOW EUI',
  wind_score: 'WIND',
  embodied_carbon_kg_m2: 'LOW CARBON',
};

export const ComparePanel: React.FC<ComparePanelProps> = ({
  options,
  extents,
  stage,
  onRemove,
  onClearAll,
  onInspect,
}) => {
  if (options.length < 2) return null;

  // Radar geometry
  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 84;
  const count = KPI_ROWS.length;

  const getNormalizedScore = (opt: DesignOption, row: KpiRow): number => {
    const ext = row.axisKey ? extents[row.axisKey] : [0, 1];
    const [min, max] = ext || [0, 1];
    const val = opt.kpis[row.key];
    const norm = max > min ? (val - min) / (max - min) : 0.5;
    const benefit = row.lowerIsBetter ? 1 - norm : norm;
    return Math.max(0.12, Math.min(1, 0.15 + benefit * 0.85));
  };

  const polarToXY = (index: number, radius: number): [number, number] => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  };

  return (
    <section className="bg-swiss-canvas border-b border-swiss-rule">
      {/* Header */}
      <div className="px-4 py-2.5 bg-swiss-surface border-b border-swiss-rule flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-[11px] uppercase tracking-[0.08em] text-swiss-navy">
            SIDE-BY-SIDE COMPARISON MATRIX
          </span>
          <span className="text-[11px] text-swiss-muted">
            Comparing {options.length} design options (outer radar ring = stronger performance)
          </span>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="text-[10.5px] font-display font-semibold uppercase tracking-[0.06em] text-swiss-muted hover:text-swiss-ink"
        >
          Close Compare
        </button>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Normalized Radar Chart */}
        <div className="lg:col-span-4 flex flex-col items-center border border-swiss-rule bg-swiss-surface/40 p-3">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Concentric Web Rings */}
            {[0.25, 0.5, 0.75, 1].map((rFrac) => {
              const pts = KPI_ROWS.map((_, idx) => polarToXY(idx, maxR * rFrac).join(',')).join(' ');
              return (
                <polygon
                  key={rFrac}
                  points={pts}
                  fill="none"
                  stroke="#CCCCCC"
                  strokeWidth={rFrac === 1 ? 1 : 0.7}
                />
              );
            })}

            {/* Radial Spokes & Labels */}
            {KPI_ROWS.map((row, idx) => {
              const [x2, y2] = polarToXY(idx, maxR);
              const [lx, ly] = polarToXY(idx, maxR + 18);
              return (
                <g key={row.key}>
                  <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#CCCCCC" strokeWidth={0.7} />
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    className="font-display font-semibold fill-swiss-body"
                    fontSize={8.5}
                    letterSpacing="0.04em"
                  >
                    {RADAR_SHORT[row.key]}
                  </text>
                </g>
              );
            })}

            {/* Option Polygons */}
            {options.map((opt, oIdx) => {
              const color = COMPARE_COLORS[oIdx] || '#003453';
              const pts = KPI_ROWS.map((row, rIdx) => {
                const score = getNormalizedScore(opt, row);
                return polarToXY(rIdx, maxR * score).join(',');
              }).join(' ');
              return (
                <g key={opt.id}>
                  <polygon
                    points={pts}
                    fill={color}
                    fillOpacity={0.14}
                    stroke={color}
                    strokeWidth={2}
                  />
                  {KPI_ROWS.map((row, rIdx) => {
                    const score = getNormalizedScore(opt, row);
                    const [px, py] = polarToXY(rIdx, maxR * score);
                    return (
                      <circle
                        key={`${opt.id}-${row.key}`}
                        cx={px}
                        cy={py}
                        r={2.5}
                        fill="#FFFFFF"
                        stroke={color}
                        strokeWidth={1.5}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Radar Legend */}
          <div className="flex flex-wrap justify-center gap-3 mt-1 text-[11px]">
            {options.map((opt, i) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onInspect(opt.id)}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <span
                  className="w-2.5 h-2.5 inline-block"
                  style={{ backgroundColor: COMPARE_COLORS[i] }}
                />
                <span className="font-display font-semibold text-swiss-ink">{opt.id}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Swiss Comparison Table */}
        <div className="lg:col-span-8 overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-swiss-ink text-white">
                <th className="text-left px-3 py-2 font-display font-semibold uppercase tracking-[0.06em] text-[10px]">
                  Metric / Parameter
                </th>
                {options.map((opt, idx) => (
                  <th
                    key={opt.id}
                    className="text-left px-3 py-2 font-display font-semibold uppercase tracking-[0.06em] text-[10px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onInspect(opt.id)}
                        className="inline-flex items-center gap-1.5 hover:underline"
                      >
                        <span
                          className="w-2 h-2 inline-block border border-white/60"
                          style={{ backgroundColor: COMPARE_COLORS[idx] }}
                        />
                        <span>
                          {COMPARE_LABELS[idx]}: {opt.id}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(opt.id)}
                        className="text-white/70 hover:text-white"
                        aria-label={`Remove ${opt.id} from compare`}
                      >
                        <X className="w-3 h-3" strokeWidth={1.8} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-swiss-rule border border-swiss-rule">
              {/* Parameters Row */}
              <tr className="bg-swiss-surface/60">
                <td className="px-3 py-2 font-display font-semibold text-swiss-muted uppercase text-[10px]">
                  Configuration
                </td>
                {options.map((opt) => {
                  if (stage === 1) {
                    const p = opt.params as Stage1Params;
                    return (
                      <td key={opt.id} className="px-3 py-2 text-[11px] text-swiss-body">
                        {p.typology}, {p.orientation_deg}°, {p.sky_gardens} sky garden(s),{' '}
                        {p.podium_porosity}
                      </td>
                    );
                  }
                  const p = opt.params as Stage2Params;
                  return (
                    <td key={opt.id} className="px-3 py-2 text-[11px] text-swiss-body">
                      WWR {p.wwr_river_pct}%/{p.wwr_other_pct}%, {p.shading_type} (
                      {p.shading_depth_m}m), {p.glazing_spec}
                    </td>
                  );
                })}
              </tr>

              {/* KPI Rows */}
              {KPI_ROWS.map((row) => {
                const values = options.map((o) => o.kpis[row.key]);
                const bestVal = row.lowerIsBetter ? Math.min(...values) : Math.max(...values);

                return (
                  <tr key={row.key} className="hover:bg-swiss-surface/40">
                    <td className="px-3 py-1.5 font-sans text-swiss-body">
                      {row.label}{' '}
                      <span className="text-swiss-muted text-[10px]">({row.unit})</span>
                    </td>
                    {options.map((opt) => {
                      const val = opt.kpis[row.key];
                      const isBest = Math.abs(val - bestVal) < 1e-6;
                      return (
                        <td
                          key={opt.id}
                          className={`px-3 py-1.5 tabular-nums ${
                            isBest
                              ? 'font-display font-semibold text-swiss-navy bg-swiss-navy/5'
                              : 'text-swiss-body'
                          }`}
                        >
                          {row.format(val)}
                          {isBest && (
                            <span className="ml-1.5 text-[9px] font-display uppercase tracking-[0.05em] text-swiss-navy">
                              BEST
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Compliance Row */}
              <tr className="bg-swiss-surface/40">
                <td className="px-3 py-2 font-display font-semibold text-swiss-muted uppercase text-[10px]">
                  Compliance &amp; Pareto
                </td>
                {options.map((opt) => (
                  <td key={opt.id} className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {opt.flags.is_pareto && (
                        <span className="px-1.5 py-0.5 bg-swiss-navy text-white font-display font-semibold text-[9px] uppercase">
                          PARETO
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 font-display font-semibold text-[9px] uppercase ${
                          opt.flags.leed_daylight_pass
                            ? 'bg-swiss-pass text-white'
                            : 'bg-swiss-alert/15 text-swiss-alert'
                        }`}
                      >
                        LEED {opt.flags.leed_daylight_pass ? 'PASS' : 'FAIL'}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 font-display font-semibold text-[9px] uppercase ${
                          opt.flags.qcvn09_pass
                            ? 'bg-swiss-navy/15 text-swiss-navy'
                            : 'bg-swiss-alert/15 text-swiss-alert'
                        }`}
                      >
                        QCVN 09 {opt.flags.qcvn09_pass ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
