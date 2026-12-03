import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AxisBrushes,
  AxisDefinition,
  AxisKey,
  ColorByMetric,
  DesignOption,
} from '../types/explorer';
import {
  COLOR_BY_OPTIONS,
  getNumericValue,
  getOptionStrokeColor,
} from '../utils/axes';

interface ParallelCoordinatesProps {
  axes: AxisDefinition[];
  extents: Record<AxisKey, [number, number]>;
  allOptions: DesignOption[];
  filteredIds: Set<string>;
  selectedId: string | null;
  hoveredId: string | null;
  compareIds: string[];
  brushes: AxisBrushes;
  onBrushesChange: (next: AxisBrushes) => void;
  highlightPareto: boolean;
  onHighlightParetoChange: (val: boolean) => void;
  leedOnly: boolean;
  onLeedOnlyChange: (val: boolean) => void;
  paretoOnly: boolean;
  onParetoOnlyChange: (val: boolean) => void;
  colorBy: ColorByMetric;
  onColorByChange: (val: ColorByMetric) => void;
  onSelectOption: (id: string) => void;
  onHoverOption: (id: string | null) => void;
}

const CHART_HEIGHT = 276;
const MARGIN = { top: 44, right: 34, bottom: 26, left: 34 };
const PLOT_TOP = MARGIN.top;
const PLOT_BOTTOM = CHART_HEIGHT - MARGIN.bottom;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

interface DragState {
  axisKey: AxisKey;
  mode: 'create' | 'move';
  startY: number;
  initialRange?: [number, number];
}

export const ParallelCoordinates: React.FC<ParallelCoordinatesProps> = ({
  axes,
  extents,
  allOptions,
  filteredIds,
  selectedId,
  hoveredId,
  compareIds,
  brushes,
  onBrushesChange,
  highlightPareto,
  onHighlightParetoChange,
  leedOnly,
  onLeedOnlyChange,
  paretoOnly,
  onParetoOnlyChange,
  colorBy,
  onColorByChange,
  onSelectOption,
  onHoverOption,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState<number>(960);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(640, Math.floor(entry.contentRect.width));
        setWidth(w);
      }
    });
    obs.observe(el);
    setWidth(Math.max(640, Math.floor(el.getBoundingClientRect().width)));
    return () => obs.disconnect();
  }, []);

  const axisX = useMemo(() => {
    const usable = width - MARGIN.left - MARGIN.right;
    const step = axes.length > 1 ? usable / (axes.length - 1) : 0;
    const map = {} as Record<AxisKey, number>;
    axes.forEach((a, i) => {
      map[a.key] = MARGIN.left + i * step;
    });
    return map;
  }, [axes, width]);

  const valueToY = (axis: AxisDefinition, val: number): number => {
    const [min, max] = extents[axis.key] || [0, 1];
    const ratio = max > min ? (val - min) / (max - min) : 0.5;
    // Higher value at top of axis
    return PLOT_BOTTOM - ratio * PLOT_HEIGHT;
  };

  const yToValue = (axis: AxisDefinition, y: number): number => {
    const [min, max] = extents[axis.key] || [0, 1];
    const clampedY = Math.max(PLOT_TOP, Math.min(PLOT_BOTTOM, y));
    const ratio = (PLOT_BOTTOM - clampedY) / PLOT_HEIGHT;
    return min + ratio * (max - min);
  };

  const buildPolylinePoints = (opt: DesignOption): string => {
    return axes
      .map((a) => {
        const x = axisX[a.key];
        const y = valueToY(a, getNumericValue(a, opt));
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  // Dragging handlers for axis brushing
  useEffect(() => {
    if (!drag) return;

    const getSvgY = (clientY: number): number => {
      const svg = svgRef.current;
      if (!svg) return PLOT_TOP;
      const rect = svg.getBoundingClientRect();
      return clientY - rect.top;
    };

    const handleMove = (e: MouseEvent) => {
      const axis = axes.find((a) => a.key === drag.axisKey);
      if (!axis) return;
      const [minExt, maxExt] = extents[axis.key];
      const curY = Math.max(PLOT_TOP, Math.min(PLOT_BOTTOM, getSvgY(e.clientY)));

      if (drag.mode === 'create') {
        const v1 = yToValue(axis, drag.startY);
        const v2 = yToValue(axis, curY);
        const lo = Math.min(v1, v2);
        const hi = Math.max(v1, v2);
        if (Math.abs(curY - drag.startY) >= 4) {
          onBrushesChange({
            ...brushes,
            [axis.key]: [lo, hi],
          });
        }
      } else if (drag.mode === 'move' && drag.initialRange) {
        const dy = curY - drag.startY;
        const dv = (-dy / PLOT_HEIGHT) * (maxExt - minExt);
        const span = drag.initialRange[1] - drag.initialRange[0];
        let lo = drag.initialRange[0] + dv;
        let hi = drag.initialRange[1] + dv;
        if (lo < minExt) {
          lo = minExt;
          hi = minExt + span;
        }
        if (hi > maxExt) {
          hi = maxExt;
          lo = maxExt - span;
        }
        onBrushesChange({
          ...brushes,
          [axis.key]: [lo, hi],
        });
      }
    };

    const handleUp = () => {
      setDrag(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [drag, axes, extents, brushes, onBrushesChange]);

  const clearAxisBrush = (key: AxisKey) => {
    if (!brushes[key]) return;
    const next = { ...brushes };
    delete next[key];
    onBrushesChange(next);
  };

  // Partition options for z-order rendering: filteredOut -> active -> pareto -> compare/selected/hovered
  const { inactiveOpts, activeNonPareto, activePareto, focusOpts } = useMemo(() => {
    const inactive: DesignOption[] = [];
    const activeNP: DesignOption[] = [];
    const activeP: DesignOption[] = [];
    const focus: DesignOption[] = [];
    const compareSet = new Set(compareIds);

    for (const opt of allOptions) {
      const isFocus =
        opt.id === selectedId || opt.id === hoveredId || compareSet.has(opt.id);
      if (isFocus) {
        focus.push(opt);
      } else if (!filteredIds.has(opt.id)) {
        inactive.push(opt);
      } else if (opt.flags.is_pareto) {
        activeP.push(opt);
      } else {
        activeNP.push(opt);
      }
    }
    // Keep hovered last so it draws on very top
    focus.sort((a, b) => {
      if (a.id === hoveredId) return 1;
      if (b.id === hoveredId) return -1;
      if (a.id === selectedId) return 1;
      if (b.id === selectedId) return -1;
      return 0;
    });
    return {
      inactiveOpts: inactive,
      activeNonPareto: activeNP,
      activePareto: activeP,
      focusOpts: focus,
    };
  }, [allOptions, filteredIds, selectedId, hoveredId, compareIds]);

  const hoveredOption = useMemo(
    () => (hoveredId ? allOptions.find((o) => o.id === hoveredId) ?? null : null),
    [hoveredId, allOptions]
  );

  // Divider X between last input axis and first KPI axis
  const dividerX = useMemo(() => {
    const lastInputIdx = axes.reduce((acc, a, i) => (a.kind === 'input' ? i : acc), -1);
    if (lastInputIdx >= 0 && lastInputIdx < axes.length - 1) {
      return (axisX[axes[lastInputIdx].key] + axisX[axes[lastInputIdx + 1].key]) / 2;
    }
    return null;
  }, [axes, axisX]);

  const activeColorMeta =
    COLOR_BY_OPTIONS.find((c) => c.key === colorBy) ?? COLOR_BY_OPTIONS[0];
  const activeBrushCount = Object.keys(brushes).length;

  return (
    <section className="bg-swiss-canvas border-b border-swiss-rule">
      {/* Control Strip */}
      <div className="px-5 py-2.5 border-b border-swiss-rule bg-swiss-surface/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-[11px] uppercase tracking-[0.08em] text-swiss-ink">
              PARALLEL COORDINATES
            </span>
            <span className="text-[11px] text-swiss-muted hidden sm:inline">
              Drag vertically on any axis to brush; double-click axis to clear
            </span>
          </div>

          {activeBrushCount > 0 && (
            <span className="px-2 py-0.5 bg-swiss-navy text-white font-display font-semibold text-[10px] uppercase tracking-[0.06em]">
              {activeBrushCount} Axis Brush{activeBrushCount > 1 ? 'es' : ''} Active
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-swiss-body">
            <input
              type="checkbox"
              checked={highlightPareto}
              onChange={(e) => onHighlightParetoChange(e.target.checked)}
              className="accent-swiss-navy w-3.5 h-3.5 rounded-none"
            />
            <span className="font-semibold">Highlight Pareto</span>
          </label>

          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-swiss-body">
            <input
              type="checkbox"
              checked={paretoOnly}
              onChange={(e) => onParetoOnlyChange(e.target.checked)}
              className="accent-swiss-navy w-3.5 h-3.5 rounded-none"
            />
            <span>Pareto Only</span>
          </label>

          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-swiss-body">
            <input
              type="checkbox"
              checked={leedOnly}
              onChange={(e) => onLeedOnlyChange(e.target.checked)}
              className="accent-swiss-pass w-3.5 h-3.5 rounded-none"
            />
            <span>LEED Daylight Pass Only</span>
          </label>

          <div className="h-4 w-[1px] bg-swiss-rule hidden sm:block" />

          <div className="inline-flex items-center gap-2">
            <span className="font-display font-semibold uppercase tracking-[0.06em] text-swiss-muted text-[10px]">
              Color By:
            </span>
            <select
              value={colorBy}
              onChange={(e) => onColorByChange(e.target.value as ColorByMetric)}
              className="bg-swiss-canvas border border-swiss-rule px-2 py-1 text-[11px] font-sans text-swiss-ink focus:outline-none focus:border-swiss-navy rounded-none"
            >
              {COLOR_BY_OPTIONS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            {/* Thermal ramp micro-legend */}
            <div className="hidden lg:flex items-center gap-1.5 text-[10px] text-swiss-muted">
              <span>{activeColorMeta.lowLabel}</span>
              <span
                className="inline-block w-16 h-2 border border-swiss-rule"
                style={{
                  background:
                    'linear-gradient(90deg, #003453 0%, #5A7D95 35%, #E6A15C 72%, #C84B31 100%)',
                }}
              />
              <span>{activeColorMeta.highLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div
        ref={containerRef}
        className="relative w-full overflow-x-auto select-none bg-swiss-canvas"
        onMouseLeave={() => {
          onHoverOption(null);
          setTooltipPos(null);
        }}
      >
        <svg
          ref={svgRef}
          width={width}
          height={CHART_HEIGHT}
          className="block"
          onMouseMove={(e) => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            setTooltipPos({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
            });
          }}
        >
          {/* Input / KPI Section Labels */}
          {dividerX !== null && (
            <>
              <line
                x1={dividerX}
                y1={10}
                x2={dividerX}
                y2={CHART_HEIGHT - 10}
                stroke="#CCCCCC"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
              <text
                x={MARGIN.left}
                y={13}
                className="font-display font-semibold fill-swiss-muted"
                fontSize={9}
                letterSpacing="0.08em"
              >
                INPUT PARAMETERS
              </text>
              <text
                x={dividerX + 10}
                y={13}
                className="font-display font-semibold fill-swiss-navy"
                fontSize={9}
                letterSpacing="0.08em"
              >
                PERFORMANCE KPIs
              </text>
            </>
          )}

          {/* Layer 1: Filtered-out polylines */}
          <g pointerEvents="none">
            {inactiveOpts.map((opt) => (
              <polyline
                key={opt.id}
                fill="none"
                stroke="#CCCCCC"
                strokeOpacity={0.22}
                strokeWidth={0.8}
                points={buildPolylinePoints(opt)}
              />
            ))}
          </g>

          {/* Layer 2: Active non-Pareto polylines */}
          <g>
            {activeNonPareto.map((opt) => {
              const stroke = getOptionStrokeColor(opt, colorBy, extents);
              return (
                <polyline
                  key={opt.id}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={highlightPareto ? 0.24 : 0.72}
                  strokeWidth={highlightPareto ? 1.0 : 1.3}
                  points={buildPolylinePoints(opt)}
                  className="cursor-pointer transition-opacity"
                  onMouseEnter={() => onHoverOption(opt.id)}
                  onClick={() => onSelectOption(opt.id)}
                />
              );
            })}
          </g>

          {/* Layer 3: Active Pareto polylines */}
          <g>
            {activePareto.map((opt) => {
              const stroke = highlightPareto
                ? '#003453'
                : getOptionStrokeColor(opt, colorBy, extents);
              return (
                <polyline
                  key={opt.id}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={highlightPareto ? 0.92 : 0.85}
                  strokeWidth={highlightPareto ? 2.1 : 1.5}
                  points={buildPolylinePoints(opt)}
                  className="cursor-pointer"
                  onMouseEnter={() => onHoverOption(opt.id)}
                  onClick={() => onSelectOption(opt.id)}
                />
              );
            })}
          </g>

          {/* Layer 4: Selected / Hovered / Compared polylines */}
          <g>
            {focusOpts.map((opt) => {
              const isHover = opt.id === hoveredId;
              const isSelected = opt.id === selectedId;
              const compareIdx = compareIds.indexOf(opt.id);
              const stroke = isHover
                ? '#000000'
                : isSelected
                ? '#003453'
                : compareIdx === 1
                ? '#5A7D95'
                : compareIdx === 2
                ? '#C84B31'
                : '#003453';
              return (
                <g key={opt.id}>
                  <polyline
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={4.5}
                    strokeOpacity={0.85}
                    points={buildPolylinePoints(opt)}
                    pointerEvents="none"
                  />
                  <polyline
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isHover || isSelected ? 2.6 : 2.2}
                    strokeDasharray={compareIdx >= 0 && !isSelected && !isHover ? '5 3' : undefined}
                    points={buildPolylinePoints(opt)}
                    className="cursor-pointer"
                    onMouseEnter={() => onHoverOption(opt.id)}
                    onClick={() => onSelectOption(opt.id)}
                  />
                  {(isHover || isSelected) &&
                    axes.map((a) => (
                      <circle
                        key={`${opt.id}-${a.key}`}
                        cx={axisX[a.key]}
                        cy={valueToY(a, getNumericValue(a, opt))}
                        r={3}
                        fill="#FFFFFF"
                        stroke={stroke}
                        strokeWidth={1.6}
                        pointerEvents="none"
                      />
                    ))}
                </g>
              );
            })}
          </g>

          {/* Layer 5: Vertical Axes, Ticks, Benchmarks & Interactive Brushes */}
          {axes.map((axis) => {
            const x = axisX[axis.key];
            const [minVal, maxVal] = extents[axis.key];
            const brush = brushes[axis.key];

            const brushTopY = brush ? valueToY(axis, brush[1]) : 0;
            const brushBottomY = brush ? valueToY(axis, brush[0]) : 0;

            return (
              <g key={axis.key} transform={`translate(${x}, 0)`}>
                {/* Axis Header */}
                <text
                  x={0}
                  y={28}
                  textAnchor="middle"
                  className={`font-display font-semibold ${
                    axis.kind === 'kpi' ? 'fill-swiss-ink' : 'fill-swiss-body'
                  }`}
                  fontSize={10}
                  letterSpacing="0.04em"
                >
                  {axis.shortLabel}
                </text>
                {axis.unit && (
                  <text
                    x={0}
                    y={38}
                    textAnchor="middle"
                    className="font-sans fill-swiss-muted"
                    fontSize={8.5}
                  >
                    {axis.unit}
                  </text>
                )}

                {/* Vertical Axis Spine */}
                <line
                  x1={0}
                  y1={PLOT_TOP}
                  x2={0}
                  y2={PLOT_BOTTOM}
                  stroke={brush ? '#003453' : '#999999'}
                  strokeWidth={brush ? 1.5 : 1}
                />

                {/* Ticks */}
                {axis.type === 'categorical' && axis.categories ? (
                  axis.categories.map((cat, idx) => {
                    const y = valueToY(axis, idx);
                    return (
                      <g key={cat} transform={`translate(0, ${y})`}>
                        <line x1={-4} x2={4} y1={0} y2={0} stroke="#646464" strokeWidth={1} />
                        <text
                          x={6}
                          y={3}
                          textAnchor="start"
                          className="font-sans fill-swiss-body"
                          fontSize={8.5}
                          style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                        >
                          {axis.format(cat)}
                        </text>
                      </g>
                    );
                  })
                ) : (
                  <>
                    {/* Max tick (top) */}
                    <line x1={-4} x2={4} y1={PLOT_TOP} y2={PLOT_TOP} stroke="#646464" />
                    <text
                      x={0}
                      y={PLOT_TOP - 4}
                      textAnchor="middle"
                      className="font-sans fill-swiss-muted tabular-nums"
                      fontSize={8}
                    >
                      {/* Top value omitted if overlaps unit; shown at side */}
                    </text>
                    <text
                      x={5}
                      y={PLOT_TOP + 3}
                      textAnchor="start"
                      className="font-sans fill-swiss-muted tabular-nums"
                      fontSize={8.5}
                      style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                    >
                      {axis.format(maxVal)}
                    </text>

                    {/* Mid tick */}
                    <line
                      x1={-3}
                      x2={3}
                      y1={PLOT_TOP + PLOT_HEIGHT / 2}
                      y2={PLOT_TOP + PLOT_HEIGHT / 2}
                      stroke="#CCCCCC"
                    />

                    {/* Min tick (bottom) */}
                    <line x1={-4} x2={4} y1={PLOT_BOTTOM} y2={PLOT_BOTTOM} stroke="#646464" />
                    <text
                      x={5}
                      y={PLOT_BOTTOM + 3}
                      textAnchor="start"
                      className="font-sans fill-swiss-muted tabular-nums"
                      fontSize={8.5}
                      style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                    >
                      {axis.format(minVal)}
                    </text>
                  </>
                )}

                {/* Benchmark Marker (LEED sDA >= 55% or QCVN 09 EUI) */}
                {axis.benchmark &&
                  axis.benchmark.value >= minVal &&
                  axis.benchmark.value <= maxVal && (
                    <g transform={`translate(0, ${valueToY(axis, axis.benchmark.value)})`}>
                      <line
                        x1={-10}
                        x2={10}
                        y1={0}
                        y2={0}
                        stroke={axis.benchmark.color}
                        strokeWidth={1.8}
                      />
                      <text
                        x={-12}
                        y={3}
                        textAnchor="end"
                        fill={axis.benchmark.color}
                        className="font-display font-semibold"
                        fontSize={8.5}
                        style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                      >
                        {axis.benchmark.label}
                      </text>
                    </g>
                  )}

                {/* Invisible Hit-Strip for Creating a New Brush */}
                <rect
                  x={-11}
                  y={PLOT_TOP}
                  width={22}
                  height={PLOT_HEIGHT}
                  fill="transparent"
                  className="cursor-ns-resize"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    const svg = svgRef.current;
                    if (!svg) return;
                    const rect = svg.getBoundingClientRect();
                    const startY = Math.max(
                      PLOT_TOP,
                      Math.min(PLOT_BOTTOM, e.clientY - rect.top)
                    );
                    setDrag({ axisKey: axis.key, mode: 'create', startY });
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    clearAxisBrush(axis.key);
                  }}
                />

                {/* Active Brush Overlay */}
                {brush && (
                  <g>
                    <rect
                      x={-7}
                      y={Math.min(brushTopY, brushBottomY)}
                      width={14}
                      height={Math.max(6, Math.abs(brushBottomY - brushTopY))}
                      fill="#003453"
                      fillOpacity={0.22}
                      stroke="#003453"
                      strokeWidth={1.5}
                      className="cursor-grab active:cursor-grabbing"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        const svg = svgRef.current;
                        if (!svg) return;
                        const rect = svg.getBoundingClientRect();
                        const startY = e.clientY - rect.top;
                        setDrag({
                          axisKey: axis.key,
                          mode: 'move',
                          startY,
                          initialRange: brush,
                        });
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        clearAxisBrush(axis.key);
                      }}
                    />
                    {/* Clear badge at bottom of axis */}
                    <text
                      x={0}
                      y={CHART_HEIGHT - 8}
                      textAnchor="middle"
                      className="font-display font-semibold fill-swiss-navy cursor-pointer"
                      fontSize={8.5}
                      onClick={() => clearAxisBrush(axis.key)}
                    >
                      [CLEAR]
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Floating Swiss Hover Tooltip */}
        {hoveredOption && tooltipPos && !drag && (
          <div
            className="pointer-events-none absolute z-20 bg-swiss-canvas border border-swiss-ink px-3 py-2 shadow-sm text-[11px] w-60"
            style={{
              left: Math.min(tooltipPos.x + 14, width - 252),
              top: Math.max(8, Math.min(tooltipPos.y - 12, CHART_HEIGHT - 120)),
            }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-swiss-rule pb-1 mb-1.5">
              <span className="font-display font-semibold text-swiss-ink text-[12px]">
                {hoveredOption.id}
              </span>
              <div className="flex items-center gap-1">
                {hoveredOption.flags.is_pareto && (
                  <span className="px-1.5 py-0.5 bg-swiss-navy text-white font-display font-semibold text-[9px] uppercase tracking-[0.05em]">
                    PARETO
                  </span>
                )}
                {hoveredOption.flags.leed_daylight_pass && (
                  <span className="px-1.5 py-0.5 bg-swiss-pass text-white font-display font-semibold text-[9px] uppercase tracking-[0.05em]">
                    LEED sDA
                  </span>
                )}
              </div>
            </div>
            <p className="text-[10.5px] text-swiss-muted mb-1.5 truncate">
              {hoveredOption.label}
            </p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 tabular-nums text-[10.5px]">
              <span className="text-swiss-muted">EUI:</span>
              <span className="font-semibold text-swiss-ink text-right">
                {hoveredOption.kpis.eui_kwh_m2.toFixed(1)} kWh/m²·yr
              </span>
              <span className="text-swiss-muted">Daylight sDA:</span>
              <span className="font-semibold text-swiss-ink text-right">
                {hoveredOption.kpis.sda_pct.toFixed(1)}%
              </span>
              <span className="text-swiss-muted">River View:</span>
              <span className="font-semibold text-swiss-ink text-right">
                {hoveredOption.kpis.river_view_pct.toFixed(1)}%
              </span>
              <span className="text-swiss-muted">Carbon:</span>
              <span className="font-semibold text-swiss-ink text-right">
                {Math.round(hoveredOption.kpis.embodied_carbon_kg_m2)} kgCO₂e/m²
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
