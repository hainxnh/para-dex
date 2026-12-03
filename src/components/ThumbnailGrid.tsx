import React from 'react';
import { ArrowDown, ArrowUp, Check, Layers } from 'lucide-react';
import {
  DesignOption,
  OptionKPIs,
  SortDirection,
  SortKey,
} from '../types/explorer';

interface ThumbnailGridProps {
  options: DesignOption[];
  totalCount: number;
  selectedId: string | null;
  hoveredId: string | null;
  compareIds: string[];
  sortKey: SortKey;
  sortDir: SortDirection;
  onSortKeyChange: (key: SortKey) => void;
  onSortDirToggle: () => void;
  onSelectOption: (id: string) => void;
  onHoverOption: (id: string | null) => void;
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
}

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'eui_kwh_m2', label: 'EUI (kWh/m²·yr)' },
  { key: 'sda_pct', label: 'Daylight sDA (%)' },
  { key: 'river_view_pct', label: 'River View (%)' },
  { key: 'solar_rad_kwh_m2', label: 'Solar Radiation' },
  { key: 'embodied_carbon_kg_m2', label: 'Embodied Carbon' },
  { key: 'wind_score', label: 'Wind Comfort' },
  { key: 'gfa_m2', label: 'GFA (m²)' },
  { key: 'id', label: 'Option ID' },
];

export function sortDesignOptions(
  list: DesignOption[],
  sortKey: SortKey,
  sortDir: SortDirection
): DesignOption[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    if (sortKey === 'id') {
      return a.id.localeCompare(b.id) * dir;
    }
    const va = a.kpis[sortKey as keyof OptionKPIs];
    const vb = b.kpis[sortKey as keyof OptionKPIs];
    return (va - vb) * dir;
  });
}

export const ThumbnailGrid: React.FC<ThumbnailGridProps> = ({
  options,
  totalCount,
  selectedId,
  hoveredId,
  compareIds,
  sortKey,
  sortDir,
  onSortKeyChange,
  onSortDirToggle,
  onSelectOption,
  onHoverOption,
  onToggleCompare,
  onClearCompare,
}) => {
  const paretoInView = options.filter((o) => o.flags.is_pareto).length;

  return (
    <section className="flex flex-col">
      {/* Toolbar */}
      <div className="px-4 py-2.5 bg-swiss-surface border-b border-swiss-rule flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="font-display font-semibold uppercase tracking-[0.08em] text-swiss-ink">
            DESIGN MATRIX
          </span>
          <span className="text-swiss-rule">|</span>
          <span className="text-swiss-body tabular-nums">
            Showing <strong className="font-semibold text-swiss-ink">{options.length}</strong> of{' '}
            {totalCount} options
          </span>
          <span className="text-swiss-rule">|</span>
          <span className="text-swiss-navy font-semibold tabular-nums">
            {paretoInView} Pareto-optimal
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={onClearCompare}
              className="px-2 py-1 border border-swiss-navy bg-swiss-navy/10 text-swiss-navy font-display font-semibold uppercase tracking-[0.05em] text-[10px] hover:bg-swiss-navy hover:text-white transition-colors"
            >
              Compare ({compareIds.length}/3) – Clear
            </button>
          )}

          <div className="inline-flex items-center gap-1.5">
            <span className="font-display font-semibold uppercase tracking-[0.06em] text-swiss-muted text-[10px]">
              Sort:
            </span>
            <select
              value={sortKey}
              onChange={(e) => onSortKeyChange(e.target.value as SortKey)}
              className="bg-swiss-canvas border border-swiss-rule px-2 py-1 text-[11px] text-swiss-ink focus:outline-none focus:border-swiss-navy rounded-none"
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onSortDirToggle}
              className="p-1 bg-swiss-canvas border border-swiss-rule text-swiss-ink hover:border-swiss-navy"
              title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
              aria-label="Toggle sort direction"
            >
              {sortDir === 'asc' ? (
                <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      {options.length === 0 ? (
        <div className="p-10 text-center bg-swiss-canvas border-b border-swiss-rule">
          <Layers className="w-6 h-6 text-swiss-muted mx-auto mb-2" strokeWidth={1.5} />
          <p className="font-display font-semibold text-[13px] text-swiss-ink">
            No design options match the current filter criteria
          </p>
          <p className="text-[12px] text-swiss-muted mt-1">
            Double-click any brushed axis or click Reset Filters in the header to restore options.
          </p>
        </div>
      ) : (
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 bg-swiss-canvas">
          {options.map((opt) => {
            const isSelected = opt.id === selectedId;
            const isHovered = opt.id === hoveredId;
            const compareIdx = compareIds.indexOf(opt.id);
            const isCompared = compareIdx >= 0;
            const compareFull = compareIds.length >= 3 && !isCompared;

            return (
              <article
                key={opt.id}
                onClick={() => onSelectOption(opt.id)}
                onMouseEnter={() => onHoverOption(opt.id)}
                onMouseLeave={() => onHoverOption(null)}
                className={`group cursor-pointer border transition-colors flex flex-col bg-swiss-canvas ${
                  isSelected
                    ? 'border-swiss-navy ring-1 ring-swiss-navy'
                    : isHovered
                    ? 'border-swiss-ink'
                    : 'border-swiss-rule hover:border-swiss-slate'
                }`}
              >
                {/* Card Header */}
                <div
                  className={`px-2.5 py-1.5 border-b flex items-center justify-between gap-1 ${
                    isSelected
                      ? 'bg-swiss-navy text-white border-swiss-navy'
                      : 'bg-swiss-surface border-swiss-rule'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`font-display font-semibold text-[12px] tracking-[0.02em] ${
                        isSelected ? 'text-white' : 'text-swiss-ink'
                      }`}
                    >
                      {opt.id}
                    </span>
                    {(opt.flags.is_recommended_base || opt.flags.is_recommended_final) && (
                      <span
                        className={`px-1 py-0.5 text-[8.5px] font-display font-semibold uppercase tracking-[0.06em] ${
                          isSelected
                            ? 'bg-white text-swiss-navy'
                            : 'bg-swiss-ink text-white'
                        }`}
                      >
                        REC
                      </span>
                    )}
                  </div>

                  {/* Compare Checkbox */}
                  <button
                    type="button"
                    disabled={compareFull}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCompare(opt.id);
                    }}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-display font-semibold uppercase tracking-[0.06em] border transition-colors ${
                      isCompared
                        ? isSelected
                          ? 'bg-white text-swiss-navy border-white'
                          : 'bg-swiss-navy text-white border-swiss-navy'
                        : compareFull
                        ? 'opacity-40 cursor-not-allowed border-swiss-rule text-swiss-muted'
                        : isSelected
                        ? 'border-white/50 text-white/90 hover:bg-white/15'
                        : 'border-swiss-rule bg-swiss-canvas text-swiss-muted hover:border-swiss-navy hover:text-swiss-navy'
                    }`}
                    title={compareFull ? 'Maximum 3 options in Compare Mode' : 'Toggle Compare'}
                  >
                    {isCompared && <Check className="w-2.5 h-2.5" strokeWidth={2.2} />}
                    CMP{isCompared ? ` ${String.fromCharCode(65 + compareIdx)}` : ''}
                  </button>
                </div>

                {/* Isometric SVG Thumbnail (unobstructed) */}
                <div className="bg-swiss-canvas border-b border-swiss-rule aspect-[4/3] flex items-center justify-center overflow-hidden p-1.5">
                  <img
                    src={opt.thumbnail}
                    alt={`${opt.id} – ${opt.label}`}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </div>

                {/* Label, Status Pills & KPIs */}
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1.5">
                    <p
                      className="text-[10.5px] text-swiss-muted leading-snug line-clamp-1"
                      title={opt.label}
                    >
                      {opt.label}
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                      {opt.flags.is_pareto && (
                        <span className="px-1.5 py-0.5 bg-swiss-navy text-white font-display font-semibold text-[8.5px] uppercase tracking-[0.06em]">
                          PARETO
                        </span>
                      )}
                      {opt.flags.leed_daylight_pass ? (
                        <span className="px-1.5 py-0.5 bg-swiss-pass text-white font-display font-semibold text-[8.5px] uppercase tracking-[0.06em]">
                          LEED sDA
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 bg-swiss-surface border border-swiss-rule text-swiss-muted font-display font-semibold text-[8.5px] uppercase tracking-[0.06em]">
                          sDA &lt; 55%
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10.5px] tabular-nums border-t border-swiss-rule pt-1.5">
                    <div>
                      <span className="text-[9px] font-display uppercase tracking-[0.05em] text-swiss-muted block">
                        EUI
                      </span>
                      <span className="font-display font-semibold text-swiss-ink text-[12px]">
                        {opt.kpis.eui_kwh_m2.toFixed(1)}
                      </span>
                      <span className="text-[9px] text-swiss-muted ml-0.5">kWh</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-display uppercase tracking-[0.05em] text-swiss-muted block">
                        sDA
                      </span>
                      <span
                        className={`font-display font-semibold text-[12px] ${
                          opt.flags.leed_daylight_pass ? 'text-swiss-pass' : 'text-swiss-alert'
                        }`}
                      >
                        {opt.kpis.sda_pct.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] font-display uppercase tracking-[0.05em] text-swiss-muted block">
                        RIVER VIEW
                      </span>
                      <span className="font-display font-semibold text-swiss-ink text-[12px]">
                        {opt.kpis.river_view_pct.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] font-display uppercase tracking-[0.05em] text-swiss-muted block">
                        CARBON
                      </span>
                      <span className="font-display font-semibold text-swiss-ink text-[12px]">
                        {Math.round(opt.kpis.embodied_carbon_kg_m2)}
                      </span>
                      <span className="text-[9px] text-swiss-muted ml-0.5">kg</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
