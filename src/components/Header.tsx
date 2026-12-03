import React from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import { StageNumber } from '../types/explorer';

interface HeaderProps {
  stage: StageNumber;
  onStageChange: (stage: StageNumber) => void;
  onOpenBrief: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  stage1Count: number;
  stage2Count: number;
}

export const Header: React.FC<HeaderProps> = ({
  stage,
  onStageChange,
  onOpenBrief,
  onResetFilters,
  hasActiveFilters,
  stage1Count,
  stage2Count,
}) => {
  return (
    <header className="bg-swiss-canvas border-b border-swiss-rule sticky top-0 z-30">
      {/* Top Identity Strip */}
      <div className="px-5 py-3 flex flex-wrap items-end justify-between gap-4 border-b border-swiss-rule">
        <div>
          <p className="font-display font-semibold text-[11px] tracking-[0.12em] uppercase text-swiss-navy leading-tight">
            AI-ASSISTED PARAMETRIC DESIGN EXPLORER – HO CHI MINH CITY, VIET NAM
          </p>
          <h1 className="font-display font-semibold text-[22px] tracking-[-0.015em] text-swiss-ink leading-tight mt-0.5">
            THU THIEM RIVERFRONT TOWER
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="font-display font-semibold text-[12px] text-swiss-ink leading-tight">
              Hai Ninh Nguyen
            </p>
            <p className="font-sans text-[11px] text-swiss-muted leading-tight mt-0.5">
              Computational &amp; Sustainable Architecture
            </p>
          </div>
          <div className="h-7 w-[1px] bg-swiss-rule hidden sm:block" />
          <button
            type="button"
            onClick={onOpenBrief}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-display font-semibold uppercase tracking-[0.06em] border border-swiss-rule bg-swiss-canvas text-swiss-ink hover:border-swiss-navy hover:text-swiss-navy transition-colors rounded-none"
          >
            <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
            Project Brief
          </button>
        </div>
      </div>

      {/* Stage Switcher & Filter Reset Bar */}
      <div className="px-5 bg-swiss-surface flex flex-wrap items-center justify-between gap-2">
        <nav className="flex items-center" aria-label="Study Stages">
          <button
            type="button"
            onClick={() => onStageChange(1)}
            className={`px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.06em] border-b-2 transition-colors ${
              stage === 1
                ? 'border-swiss-navy text-swiss-navy bg-swiss-canvas'
                : 'border-transparent text-swiss-muted hover:text-swiss-ink'
            }`}
          >
            01 / MACRO MASSING STUDY
            <span className="ml-2 font-sans font-normal text-[11px] text-swiss-muted tabular-nums">
              ({stage1Count})
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStageChange(2)}
            className={`px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.06em] border-b-2 transition-colors ${
              stage === 2
                ? 'border-swiss-navy text-swiss-navy bg-swiss-canvas'
                : 'border-transparent text-swiss-muted hover:text-swiss-ink'
            }`}
          >
            02 / FACADE &amp; ENVELOPE STUDY
            <span className="ml-2 font-sans font-normal text-[11px] text-swiss-muted tabular-nums">
              ({stage2Count})
            </span>
          </button>
        </nav>

        <div className="flex items-center gap-3 py-1.5">
          <span className="text-[11px] text-swiss-muted hidden md:inline">
            Standards: QCVN 09:2017/BXD &amp; LEED v4.1 BD+C
          </span>
          <button
            type="button"
            onClick={onResetFilters}
            disabled={!hasActiveFilters}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-display font-semibold uppercase tracking-[0.06em] border transition-colors rounded-none ${
              hasActiveFilters
                ? 'border-swiss-navy bg-swiss-navy text-white hover:bg-[#00263d]'
                : 'border-swiss-rule bg-swiss-canvas text-swiss-muted opacity-60 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
            Reset Filters
          </button>
        </div>
      </div>
    </header>
  );
};
