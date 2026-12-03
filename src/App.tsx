import React, { useEffect, useMemo, useState } from 'react';
import {
  AxisBrushes,
  ColorByMetric,
  DesignOption,
  SortDirection,
  SortKey,
  StageDataset,
  StageNumber,
} from './types/explorer';
import {
  computeAxisExtents,
  filterOptions,
  getAxesForStage,
} from './utils/axes';
import {
  CopilotResult,
  PresetId,
  runNaturalLanguageQuery,
  runStakeholderPreset,
} from './utils/copilot';
import { Header } from './components/Header';
import { ProjectBriefModal } from './components/ProjectBriefModal';
import { ParallelCoordinates } from './components/ParallelCoordinates';
import { TowerViewer3D } from './components/TowerViewer3D';
import { ComparePanel } from './components/ComparePanel';
import { sortDesignOptions, ThumbnailGrid } from './components/ThumbnailGrid';
import { AiCopilotSidebar } from './components/AiCopilotSidebar';

export const App: React.FC = () => {
  const [stage1Data, setStage1Data] = useState<StageDataset | null>(null);
  const [stage2Data, setStage2Data] = useState<StageDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [stage, setStage] = useState<StageNumber>(1);
  const [briefOpen, setBriefOpen] = useState<boolean>(false);

  // Filter & visual state
  const [brushes, setBrushes] = useState<AxisBrushes>({});
  const [highlightPareto, setHighlightPareto] = useState<boolean>(true);
  const [leedOnly, setLeedOnly] = useState<boolean>(false);
  const [paretoOnly, setParetoOnly] = useState<boolean>(false);
  const [colorBy, setColorBy] = useState<ColorByMetric>('eui_kwh_m2');

  // Selection, hover, compare, sort
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState<SortKey>('eui_kwh_m2');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  // AI Co-pilot state
  const [activePreset, setActivePreset] = useState<PresetId | null>(null);
  const [copilotResult, setCopilotResult] = useState<CopilotResult | null>(null);

  // Load both datasets from ./data/
  useEffect(() => {
    let cancelled = false;
    async function loadDatasets() {
      try {
        setLoading(true);
        const [r1, r2] = await Promise.all([
          fetch('./data/stage1_massing.json'),
          fetch('./data/stage2_facade.json'),
        ]);
        if (!r1.ok || !r2.ok) {
          throw new Error(
            `Failed to load simulation datasets (Stage 1: ${r1.status}, Stage 2: ${r2.status})`
          );
        }
        const [d1, d2]: [StageDataset, StageDataset] = await Promise.all([
          r1.json(),
          r2.json(),
        ]);
        if (cancelled) return;
        setStage1Data(d1);
        setStage2Data(d2);
        setSelectedId(d1.recommended_base_id ?? d1.options[0]?.id ?? null);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown data loading error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadDatasets();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentDataset = stage === 1 ? stage1Data : stage2Data;
  const allOptions = useMemo(() => currentDataset?.options ?? [], [currentDataset]);
  const axes = useMemo(() => getAxesForStage(stage), [stage]);
  const extents = useMemo(() => computeAxisExtents(axes, allOptions), [axes, allOptions]);

  const filteredOptions = useMemo(
    () => filterOptions(allOptions, axes, brushes, leedOnly, paretoOnly),
    [allOptions, axes, brushes, leedOnly, paretoOnly]
  );

  const filteredIds = useMemo(
    () => new Set(filteredOptions.map((o) => o.id)),
    [filteredOptions]
  );

  const sortedFilteredOptions = useMemo(
    () => sortDesignOptions(filteredOptions, sortKey, sortDir),
    [filteredOptions, sortKey, sortDir]
  );

  const selectedOption: DesignOption | null = useMemo(() => {
    if (!selectedId) return allOptions[0] ?? null;
    return allOptions.find((o) => o.id === selectedId) ?? allOptions[0] ?? null;
  }, [selectedId, allOptions]);

  const compareOptions = useMemo(
    () =>
      compareIds
        .map((id) => allOptions.find((o) => o.id === id))
        .filter((o): o is DesignOption => Boolean(o)),
    [compareIds, allOptions]
  );

  const hasActiveFilters =
    Object.keys(brushes).length > 0 || leedOnly || paretoOnly || activePreset !== null;

  const handleStageChange = (nextStage: StageNumber) => {
    if (nextStage === stage) return;
    setStage(nextStage);
    setBrushes({});
    setLeedOnly(false);
    setParetoOnly(false);
    setCompareIds([]);
    setActivePreset(null);
    setCopilotResult(null);
    setHoveredId(null);
    const nextData = nextStage === 1 ? stage1Data : stage2Data;
    if (nextData) {
      const recId =
        nextStage === 1 ? nextData.recommended_base_id : nextData.recommended_option_id;
      setSelectedId(recId ?? nextData.options[0]?.id ?? null);
    }
  };

  const handleResetFilters = () => {
    setBrushes({});
    setLeedOnly(false);
    setParetoOnly(false);
    setActivePreset(null);
    setCopilotResult(null);
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleRunPreset = (preset: PresetId) => {
    if (!allOptions.length) return;
    const res = runStakeholderPreset(preset, allOptions, stage);
    setActivePreset(preset);
    setCopilotResult(res);
    setBrushes(res.appliedBrushes);
    setLeedOnly(res.leedOnly);
    setParetoOnly(res.paretoOnly);
    if (res.topOptions[0]) {
      setSelectedId(res.topOptions[0].option.id);
    }
  };

  const handleRunQuery = (query: string) => {
    if (!allOptions.length) return;
    const res = runNaturalLanguageQuery(query, allOptions, stage);
    setActivePreset(null);
    setCopilotResult(res);
    setBrushes(res.appliedBrushes);
    setLeedOnly(res.leedOnly);
    setParetoOnly(res.paretoOnly);
    if (res.topOptions[0]) {
      setSelectedId(res.topOptions[0].option.id);
    }
  };

  const handleSortKeyChange = (key: SortKey) => {
    setSortKey(key);
    // Sensible default direction: lower-is-better KPIs sort asc, higher-is-better sort desc
    const lowerIsBetter: SortKey[] = [
      'eui_kwh_m2',
      'solar_rad_kwh_m2',
      'embodied_carbon_kg_m2',
      'id',
    ];
    setSortDir(lowerIsBetter.includes(key) ? 'asc' : 'desc');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-swiss-canvas text-swiss-body">
        <div className="border border-swiss-rule bg-swiss-surface px-8 py-6 text-center">
          <p className="font-display font-semibold text-[11px] uppercase tracking-[0.12em] text-swiss-navy">
            THU THIEM RIVERFRONT TOWER
          </p>
          <p className="text-[13px] text-swiss-ink mt-1">
            Loading Parametric Simulation Datasets...
          </p>
        </div>
      </div>
    );
  }

  if (error || !currentDataset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-swiss-canvas p-6">
        <div className="border border-swiss-alert bg-swiss-surface px-6 py-5 max-w-md">
          <p className="font-display font-semibold text-[12px] uppercase tracking-[0.08em] text-swiss-alert">
            DATA LOAD ERROR
          </p>
          <p className="text-[12.5px] text-swiss-body mt-1.5">{error ?? 'Dataset unavailable.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-swiss-canvas text-swiss-body">
      <Header
        stage={stage}
        onStageChange={handleStageChange}
        onOpenBrief={() => setBriefOpen(true)}
        onResetFilters={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
        stage1Count={stage1Data?.summary.total_options ?? 0}
        stage2Count={stage2Data?.summary.total_options ?? 0}
      />

      {/* Stage Context Banner */}
      <div className="px-5 py-2 bg-swiss-canvas border-b border-swiss-rule flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display font-semibold uppercase tracking-[0.06em] text-swiss-navy">
            {currentDataset.title}
          </span>
          {stage === 2 && currentDataset.base_massing_label && (
            <>
              <span className="text-swiss-rule">|</span>
              <span className="text-swiss-muted">
                Base Massing:{' '}
                <strong className="font-semibold text-swiss-ink">
                  {currentDataset.base_massing_id} ({currentDataset.base_massing_label})
                </strong>
              </span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-swiss-muted tabular-nums">
          <span>
            Pareto: <strong className="text-swiss-navy">{currentDataset.summary.pareto_count}</strong>
          </span>
          <span>
            LEED sDA Pass:{' '}
            <strong className="text-swiss-pass">
              {currentDataset.summary.leed_daylight_pass_count}
            </strong>
          </span>
          <span>
            QCVN 09 Pass:{' '}
            <strong className="text-swiss-ink">{currentDataset.summary.qcvn09_pass_count}</strong>
          </span>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_340px]">
        {/* Left Main Analytical Column */}
        <main className="min-w-0 flex flex-col">
          <ParallelCoordinates
            axes={axes}
            extents={extents}
            allOptions={allOptions}
            filteredIds={filteredIds}
            selectedId={selectedOption?.id ?? null}
            hoveredId={hoveredId}
            compareIds={compareIds}
            brushes={brushes}
            onBrushesChange={(next) => {
              setBrushes(next);
              setActivePreset(null);
            }}
            highlightPareto={highlightPareto}
            onHighlightParetoChange={setHighlightPareto}
            leedOnly={leedOnly}
            onLeedOnlyChange={(v) => {
              setLeedOnly(v);
              setActivePreset(null);
            }}
            paretoOnly={paretoOnly}
            onParetoOnlyChange={(v) => {
              setParetoOnly(v);
              setActivePreset(null);
            }}
            colorBy={colorBy}
            onColorByChange={setColorBy}
            onSelectOption={(id) => setSelectedId(id)}
            onHoverOption={setHoveredId}
          />

          <TowerViewer3D
            option={selectedOption}
            isCompared={selectedOption ? compareIds.includes(selectedOption.id) : false}
            onToggleCompare={handleToggleCompare}
          />

          <ComparePanel
            options={compareOptions}
            extents={extents}
            stage={stage}
            onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
            onClearAll={() => setCompareIds([])}
            onInspect={(id) => setSelectedId(id)}
          />

          <ThumbnailGrid
            options={sortedFilteredOptions}
            totalCount={allOptions.length}
            selectedId={selectedOption?.id ?? null}
            hoveredId={hoveredId}
            compareIds={compareIds}
            sortKey={sortKey}
            sortDir={sortDir}
            onSortKeyChange={handleSortKeyChange}
            onSortDirToggle={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            onSelectOption={(id) => setSelectedId(id)}
            onHoverOption={setHoveredId}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setCompareIds([])}
          />
        </main>

        {/* Right AI Decision Co-pilot Sidebar */}
        <AiCopilotSidebar
          stage={stage}
          activePreset={activePreset}
          result={copilotResult}
          selectedId={selectedOption?.id ?? null}
          onRunPreset={handleRunPreset}
          onRunQuery={handleRunQuery}
          onSelectOption={(id) => setSelectedId(id)}
          onCompareTopThree={(ids) => setCompareIds(ids.slice(0, 3))}
        />
      </div>

      {/* Swiss Running Footer */}
      <footer className="px-5 py-2.5 bg-swiss-surface border-t border-swiss-rule flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-swiss-muted">
        <span>
          Thu Thiem Riverfront Tower – AI-Assisted Parametric Design Explorer | Ho Chi Minh City,
          Viet Nam
        </span>
        <span>Hai Ninh Nguyen · Computational &amp; Sustainable Architecture · 2026</span>
      </footer>

      <ProjectBriefModal
        open={briefOpen}
        onClose={() => setBriefOpen(false)}
        site={currentDataset.site}
        baseMassingLabel={stage2Data?.base_massing_label}
      />
    </div>
  );
};

export default App;
