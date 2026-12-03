import React, { useState } from 'react';
import { Award, Building2, CheckCircle2, Compass, Scale, Search, Sparkles } from 'lucide-react';
import { StageNumber } from '../types/explorer';
import {
  CopilotResult,
  getExamplePrompts,
  PresetId,
} from '../utils/copilot';

interface AiCopilotSidebarProps {
  stage: StageNumber;
  activePreset: PresetId | null;
  result: CopilotResult | null;
  selectedId: string | null;
  onRunPreset: (preset: PresetId) => void;
  onRunQuery: (query: string) => void;
  onSelectOption: (id: string) => void;
  onCompareTopThree: (ids: string[]) => void;
}

const PRESETS: Array<{
  id: PresetId;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'developer',
    title: 'Developer / River View',
    subtitle: 'Maximize River View + GFA + QCVN 09',
    icon: <Building2 className="w-3.5 h-3.5" strokeWidth={1.6} />,
  },
  {
    id: 'leed',
    title: 'LEED Gold / Net-Zero',
    subtitle: 'sDA >= 55%, lowest EUI & Carbon',
    icon: <Award className="w-3.5 h-3.5" strokeWidth={1.6} />,
  },
  {
    id: 'pareto',
    title: 'Balanced Pareto',
    subtitle: 'TOPSIS multi-objective optimum',
    icon: <Scale className="w-3.5 h-3.5" strokeWidth={1.6} />,
  },
];

export const AiCopilotSidebar: React.FC<AiCopilotSidebarProps> = ({
  stage,
  activePreset,
  result,
  selectedId,
  onRunPreset,
  onRunQuery,
  onSelectOption,
  onCompareTopThree,
}) => {
  const [queryText, setQueryText] = useState<string>('');
  const examplePrompts = getExamplePrompts(stage);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim()) return;
    onRunQuery(queryText.trim());
  };

  return (
    <aside className="bg-swiss-surface/60 border-l border-swiss-rule flex flex-col h-full">
      {/* Sidebar Header */}
      <div className="px-4 py-3 bg-swiss-navy text-white border-b border-swiss-navy">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span className="font-display font-semibold text-[10.5px] uppercase tracking-[0.1em]">
            AI DECISION CO-PILOT
          </span>
        </div>
        <p className="text-[11px] text-white/80 mt-0.5">
          Deterministic multi-objective ranking &amp; QCVN 09 / LEED v4.1 advisor
        </p>
      </div>

      <div className="p-4 space-y-5 flex-1 overflow-y-auto">
        {/* 1-Click Stakeholder Presets */}
        <div>
          <p className="font-display font-semibold text-[10px] uppercase tracking-[0.08em] text-swiss-muted mb-2">
            01 / STAKEHOLDER PRESETS
          </p>
          <div className="space-y-1.5">
            {PRESETS.map((p) => {
              const isActive = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onRunPreset(p.id)}
                  className={`w-full text-left px-3 py-2 border transition-colors flex items-start gap-2.5 ${
                    isActive
                      ? 'bg-swiss-navy text-white border-swiss-navy'
                      : 'bg-swiss-canvas text-swiss-ink border-swiss-rule hover:border-swiss-navy'
                  }`}
                >
                  <span className={`mt-0.5 ${isActive ? 'text-white' : 'text-swiss-navy'}`}>
                    {p.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-[12px] leading-tight">
                      {p.title}
                    </div>
                    <div
                      className={`text-[10.5px] mt-0.5 leading-snug ${
                        isActive ? 'text-white/80' : 'text-swiss-muted'
                      }`}
                    >
                      {p.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Natural-Language Query Box */}
        <div>
          <p className="font-display font-semibold text-[10px] uppercase tracking-[0.08em] text-swiss-muted mb-2">
            02 / NATURAL-LANGUAGE FILTER
          </p>
          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="relative">
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder='e.g. "LEED pass, river view > 60%, lowest carbon"'
                className="w-full bg-swiss-canvas border border-swiss-rule pl-3 pr-9 py-2 text-[11.5px] text-swiss-ink placeholder:text-swiss-muted focus:outline-none focus:border-swiss-navy rounded-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-swiss-navy hover:bg-swiss-surface"
                aria-label="Run AI Query"
              >
                <Search className="w-3.5 h-3.5" strokeWidth={1.8} />
              </button>
            </div>
          </form>

          {/* Example Prompt Chips */}
          <div className="mt-2 space-y-1">
            <span className="text-[9.5px] font-display uppercase tracking-[0.06em] text-swiss-muted block">
              Example Prompts:
            </span>
            {examplePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQueryText(prompt);
                  onRunQuery(prompt);
                }}
                className="block w-full text-left px-2.5 py-1.5 text-[10.5px] bg-swiss-canvas border border-swiss-rule text-swiss-body hover:border-swiss-navy hover:text-swiss-navy transition-colors"
              >
                &ldquo;{prompt}&rdquo;
              </button>
            ))}
          </div>
        </div>

        {/* Copilot Output Panel */}
        {result && (
          <div className="border border-swiss-rule bg-swiss-canvas">
            <div className="px-3 py-2 bg-swiss-surface border-b border-swiss-rule flex items-center justify-between gap-2">
              <span className="font-display font-semibold text-[11px] uppercase tracking-[0.06em] text-swiss-navy">
                {result.title}
              </span>
              <span className="text-[10px] font-sans text-swiss-muted tabular-nums">
                {result.matchedCount} matched
              </span>
            </div>

            <div className="p-3 space-y-3">
              <p className="text-[10.5px] text-swiss-muted italic">{result.queryLabel}</p>

              {result.relaxedNote && (
                <p className="text-[10.5px] px-2 py-1.5 bg-swiss-alert/10 border border-swiss-alert/30 text-swiss-alert">
                  {result.relaxedNote}
                </p>
              )}

              {/* Top 3 Ranked Options */}
              {result.topOptions.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink">
                      TOP RANKED OPTIONS
                    </span>
                    {result.topOptions.length >= 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          onCompareTopThree(result.topOptions.map((r) => r.option.id))
                        }
                        className="text-[10px] font-display font-semibold uppercase tracking-[0.05em] text-swiss-navy hover:underline"
                      >
                        Compare Top {result.topOptions.length}
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {result.topOptions.map((item, idx) => {
                      const isSel = item.option.id === selectedId;
                      return (
                        <button
                          key={item.option.id}
                          type="button"
                          onClick={() => onSelectOption(item.option.id)}
                          className={`w-full text-left p-2 border transition-colors ${
                            isSel
                              ? 'border-swiss-navy bg-swiss-navy/5'
                              : 'border-swiss-rule hover:border-swiss-slate bg-swiss-canvas'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-display font-semibold text-[11.5px] text-swiss-ink">
                              #{idx + 1} · {item.option.id}
                            </span>
                            <span className="px-1.5 py-0.5 bg-swiss-navy text-white font-display font-semibold text-[9.5px] tabular-nums">
                              SCORE {item.score}
                            </span>
                          </div>
                          <p className="text-[10px] text-swiss-muted mt-0.5 truncate">
                            {item.option.label}
                          </p>
                          <p className="text-[10px] text-swiss-body mt-1 tabular-nums">
                            {item.highlight}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Architectural Trade-off Explanation */}
              <div className="border-t border-swiss-rule pt-2.5">
                <p className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink mb-1">
                  TRADE-OFF SUMMARY
                </p>
                <p className="text-[11px] leading-relaxed text-swiss-body">
                  {result.tradeOffSummary}
                </p>
              </div>

              {/* Actionable LEED / QCVN Recommendations */}
              <div className="border-t border-swiss-rule pt-2.5">
                <p className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink mb-1.5">
                  LEED v4.1 &amp; QCVN 09 GUIDANCE
                </p>
                <ul className="space-y-1.5">
                  {result.recommendations.map((rec, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-1.5 text-[10.5px] leading-snug text-swiss-body"
                    >
                      <CheckCircle2
                        className="w-3 h-3 text-swiss-navy shrink-0 mt-0.5"
                        strokeWidth={1.8}
                      />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {!result && (
          <div className="border border-swiss-rule bg-swiss-canvas p-3 text-[11px] text-swiss-muted space-y-1.5">
            <div className="flex items-center gap-1.5 font-display font-semibold text-swiss-ink uppercase text-[10px] tracking-[0.06em]">
              <Compass className="w-3.5 h-3.5 text-swiss-navy" strokeWidth={1.6} />
              <span>Ready to Advise</span>
            </div>
            <p className="leading-relaxed">
              Select a stakeholder preset or enter a natural-language performance query above to
              filter the Parallel Coordinates axes and rank the Top 3 Pareto solutions.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
