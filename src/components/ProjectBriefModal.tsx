import React from 'react';
import { X } from 'lucide-react';
import { SiteMetadata } from '../types/explorer';

interface ProjectBriefModalProps {
  open: boolean;
  onClose: () => void;
  site?: SiteMetadata;
  baseMassingLabel?: string;
}

export const ProjectBriefModal: React.FC<ProjectBriefModalProps> = ({
  open,
  onClose,
  site,
  baseMassingLabel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-title"
      onClick={onClose}
    >
      <div
        className="bg-swiss-canvas border border-swiss-rule max-w-3xl w-full max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-swiss-rule flex items-start justify-between bg-swiss-surface">
          <div>
            <p className="font-display font-semibold text-[10px] uppercase tracking-[0.12em] text-swiss-navy">
              PROJECT BRIEF &amp; SIMULATION METHODOLOGY
            </p>
            <h2
              id="brief-title"
              className="font-display font-semibold text-[20px] text-swiss-ink mt-0.5"
            >
              Thu Thiem Riverfront Tower – Ho Chi Minh City, Viet Nam
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-swiss-muted hover:text-swiss-ink border border-transparent hover:border-swiss-rule"
            aria-label="Close Project Brief"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-[13px] leading-relaxed text-swiss-body">
          {/* Site KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-swiss-surface border border-swiss-rule border-t-2 border-t-swiss-navy p-3">
              <p className="font-display font-semibold text-[18px] text-swiss-navy tabular-nums">
                {site ? `${site.plot_width_m}m x ${site.plot_depth_m}m` : '70m x 90m'}
              </p>
              <p className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink mt-0.5">
                Riverfront Plot
              </p>
              <p className="text-[11px] text-swiss-muted">
                {site ? `${site.plot_area_m2.toLocaleString()} m²` : '6,300 m²'} Thu Thiem
              </p>
            </div>
            <div className="bg-swiss-surface border border-swiss-rule border-t-2 border-t-swiss-navy p-3">
              <p className="font-display font-semibold text-[18px] text-swiss-navy tabular-nums">
                10.78°N
              </p>
              <p className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink mt-0.5">
                Tropical Latitude
              </p>
              <p className="text-[11px] text-swiss-muted">Intense W/SW solar load</p>
            </div>
            <div className="bg-swiss-surface border border-swiss-rule border-t-2 border-t-swiss-navy p-3">
              <p className="font-display font-semibold text-[18px] text-swiss-navy tabular-nums">
                sDA &gt;= 55%
              </p>
              <p className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink mt-0.5">
                LEED v4.1 Target
              </p>
              <p className="text-[11px] text-swiss-muted">EQ Daylight compliance</p>
            </div>
            <div className="bg-swiss-surface border border-swiss-rule border-t-2 border-t-swiss-navy p-3">
              <p className="font-display font-semibold text-[18px] text-swiss-navy tabular-nums">
                QCVN 09
              </p>
              <p className="font-display font-semibold text-[10px] uppercase tracking-[0.06em] text-swiss-ink mt-0.5">
                Energy Benchmark
              </p>
              <p className="text-[11px] text-swiss-muted">
                Baseline {site?.baseline_eui_kwh_m2 ?? 145} kWh/m²·yr
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display font-semibold text-[13px] uppercase tracking-[0.06em] text-swiss-ink mb-1.5">
              1. Site Context &amp; Climatic Tension
            </h3>
            <p>
              Positioned on the eastern bank of the Saigon River in Thu Thiem New Urban Area, Ho Chi
              Minh City, Viet Nam, the mixed-use commercial tower faces a classic tropical high-rise
              conflict: the highest-value views of the Saigon River and District 1 skyline lie to the
              West-Southwest (W/SW), directly aligned with peak low-angle afternoon solar radiation.
              Meanwhile, prevailing Southeast (SE) monsoon breezes offer passive cooling potential
              for elevated sky gardens and pedestrian podium passages.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="border border-swiss-rule p-4 bg-swiss-surface/60">
              <p className="font-display font-semibold text-[11px] uppercase tracking-[0.08em] text-swiss-navy">
                STAGE 01 / MACRO MASSING (72 OPTIONS)
              </p>
              <p className="mt-1.5 text-[12px]">
                Explores tower typology (Compact Square, Slender Bar, Chamfered Taper), solar
                orientation (0° to 45°), sky-garden levels (0 to 2), and podium wind porosity (Solid
                vs. Stepped Wind-Passage) to identify the Pareto-optimal base massing.
              </p>
            </div>
            <div className="border border-swiss-rule p-4 bg-swiss-surface/60">
              <p className="font-display font-semibold text-[11px] uppercase tracking-[0.08em] text-swiss-navy">
                STAGE 02 / FACADE &amp; ENVELOPE (108 OPTIONS)
              </p>
              <p className="mt-1.5 text-[12px]">
                Locks the winning Stage 1 massing{baseMassingLabel ? ` (${baseMassingLabel})` : ''}{' '}
                and optimizes River WWR (30%–60%), Other WWR (30%–45%), external shading systems
                (Horizontal Fins, Vertical Fins, Egg-Crate Louvers at 0.0m–1.6m depth), and glazing
                performance (SHGC 0.58 vs. Low-E 0.32).
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display font-semibold text-[13px] uppercase tracking-[0.06em] text-swiss-ink mb-1.5">
              2. How to Use This Explorer
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-[12px]">
              <li>
                <strong className="font-semibold text-swiss-ink">Brush any axis</strong> on the
                Parallel Coordinates chart (click and drag vertically) to filter options in real
                time. Double-click an axis to clear its brush.
              </li>
              <li>
                <strong className="font-semibold text-swiss-ink">Inspect in 3D</strong> by clicking
                any option card or polyline. Toggle the Solar Heat Map to inspect W/SW vs. N/E face
                radiation directly on the geometry.
              </li>
              <li>
                <strong className="font-semibold text-swiss-ink">Compare 2 to 3 options</strong>{' '}
                side-by-side via the Compare checkbox on cards to open the Swiss KPI comparison
                matrix and normalized radar chart.
              </li>
              <li>
                <strong className="font-semibold text-swiss-ink">Ask the AI Decision Co-pilot</strong>{' '}
                using stakeholder presets or natural-language queries to filter and rank Pareto
                solutions with QCVN 09 and LEED v4.1 guidance.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-swiss-rule bg-swiss-surface flex items-center justify-between text-[11px] text-swiss-muted">
          <span>Author: Hai Ninh Nguyen – Computational &amp; Sustainable Architecture</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-swiss-navy text-white font-display font-semibold uppercase tracking-[0.06em] text-[11px] hover:bg-[#00263d]"
          >
            Return to Explorer
          </button>
        </div>
      </div>
    </div>
  );
};
