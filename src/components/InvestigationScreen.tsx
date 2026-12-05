import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { sanitizeExternalHref } from '../lib/share.ts';
import type { ResearchJobState } from '../types/jammie.ts';
import { ToasterStage3D } from './ToasterStage3D.tsx';

interface InvestigationScreenProps {
  job: ResearchJobState | null;
  errorMessage: string | null;
  isRetrying: boolean;
  onRetry: () => void;
  onUseFounderDraft: () => void;
  onOpenReveal: () => void;
  onBackToIntake: () => void;
}

export function InvestigationScreen({
  job,
  errorMessage,
  isRetrying,
  onRetry,
  onUseFounderDraft,
  onOpenReveal,
  onBackToIntake,
}: InvestigationScreenProps) {
  const isComplete =
    job?.deepStatus === 'completed' || job?.deepStatus === 'partial';
  const hasQuickTeaser = Boolean(job?.teaser);
  const completedCount =
    job?.modules.filter((m) => m.status === 'completed' || m.status === 'limited')
      .length ?? 0;

  const detectiveState =
    job?.quickStatus === 'failed' || job?.deepStatus === 'failed'
      ? 'encouraging'
      : isComplete
        ? 'discovering'
        : 'investigating';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Jammie Toaster Companion + Discovery Modules */}
        <div className="lg:col-span-5 space-y-5">
          <div className="h-[300px] sm:h-[340px] rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_45%,rgba(215,25,47,0.26),rgba(30,20,18,0.96)_76%)] overflow-hidden">
            <ToasterStage3D mood={detectiveState} showPlaques={false} compact />
          </div>

          <div className="jammie-card-dark rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#FF8FA3] font-bold uppercase">
                Live Investigation
              </span>
              <span className="text-[#F5A54A] font-bold tabular-nums">
                {completedCount} / 7 Lenses Ready
              </span>
            </div>

            {job ? (
              <div className="space-y-2">
                {job.modules.map((mod) => (
                  <div
                    key={mod.id}
                    className="flex items-center justify-between gap-3 py-1.5 border-b border-[#3F2D28] last:border-b-0 text-xs"
                  >
                    <span className="font-medium text-[#FFF4E2] truncate">
                      {mod.title}
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1.5 font-mono">
                      {mod.status === 'completed' && (
                        <>
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#4ADE80]"
                            aria-hidden="true"
                          />
                          <span className="text-[#4ADE80]">verified</span>
                        </>
                      )}
                      {mod.status === 'limited' && (
                        <>
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-[#F5A54A]"
                            aria-hidden="true"
                          />
                          <span className="text-[#F5A54A]">limited</span>
                        </>
                      )}
                      {mod.status === 'running' && (
                        <>
                          <Loader2
                            className="w-3.5 h-3.5 text-[#FF8FA3] animate-spin"
                            aria-hidden="true"
                          />
                          <span className="text-[#FF8FA3]">running</span>
                        </>
                      )}
                      {mod.status === 'pending' && (
                        <>
                          <Clock
                            className="w-3.5 h-3.5 text-[#9D8C80]"
                            aria-hidden="true"
                          />
                          <span className="text-[#9D8C80]">queued</span>
                        </>
                      )}
                      {mod.status === 'failed' && (
                        <>
                          <ShieldAlert
                            className="w-3.5 h-3.5 text-[#D7192F]"
                            aria-hidden="true"
                          />
                          <span className="text-[#FF8FA3]">failed</span>
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#D9C9BC]">
                Starting live market & competitor discovery...
              </p>
            )}
          </div>
        </div>

        {/* Right: Instant First Signal + Entry to Five Gates */}
        <div className="lg:col-span-7 space-y-6">
          {hasQuickTeaser && job?.teaser ? (
            <div className="jammie-card-cream rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#D7192F]">
                  First Spark · Outside-In Signal
                </span>
                <span className="font-mono text-xs font-bold uppercase px-2.5 py-1 rounded-lg bg-[#1E1412] text-[#FFF4E2]">
                  {job.teaser.tag} · {job.teaser.confidence} confidence
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-[#1E1412]">
                {job.teaser.teaserHeadline}
              </h1>

              <p className="text-base text-[#3C2D28] leading-relaxed">
                {job.teaser.teaserInsight}
              </p>

              <div className="jammie-card-cream-soft rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-mono text-[11px] font-bold uppercase text-[#6E5A4C]">
                    Market Classification
                  </div>
                  <div className="font-bold text-[#1E1412] mt-0.5">
                    {job.teaser.marketCategory}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[11px] font-bold uppercase text-[#6E5A4C]">
                    Promising Focus Area
                  </div>
                  <div className="font-medium text-[#1E1412] mt-0.5">
                    {job.teaser.promisingArea}
                  </div>
                </div>
              </div>

              {job.teaser.initialAlternatives.length > 0 && (
                <div>
                  <div className="font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1.5">
                    Initial Alternatives Spotted
                  </div>
                  <p className="text-sm text-[#1E1412]">
                    {job.teaser.initialAlternatives.join(' · ')}
                  </p>
                </div>
              )}

              {job.teaser.sourceUrl &&
                sanitizeExternalHref(job.teaser.sourceUrl) && (
                  <div className="text-xs font-mono text-[#6E5A4C]">
                    Source:{' '}
                    <a
                      href={sanitizeExternalHref(job.teaser.sourceUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1E1412] underline underline-offset-4 inline-flex items-center gap-1 hover:text-[#D7192F]"
                    >
                      <span>{job.teaser.sourceName || job.teaser.sourceUrl}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                )}

              {job.teaser.limitationNote && (
                <p className="text-xs text-[#6E5A4C] italic">
                  Note: {job.teaser.limitationNote}
                </p>
              )}

              <div className="pt-3 border-t border-[#DFCBB1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {job.reveals ? (
                  <>
                    <div className="text-sm font-bold text-[#1F7A3A]">
                      All Five Insights & your 30-Day Journey are ready to spill.
                    </div>
                    <button
                      type="button"
                      onClick={onOpenReveal}
                      className="jammie-btn-primary px-6 py-3.5 rounded-xl font-display font-extrabold text-xl tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Pour The Five Insights</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                ) : job.deepStatus === 'failed' ? (
                  <div className="w-full space-y-3">
                    <p className="text-sm font-semibold text-[#B3122A]">
                      {job.errorMessage ||
                        'Deep intelligence hit a snag while verifying competitors and customer voice.'}
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={onRetry}
                        disabled={isRetrying}
                        className="jammie-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isRetrying ? 'Retrying...' : 'Retry Deep Investigation'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={onUseFounderDraft}
                        className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Continue with Founder Draft
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-sm text-[#6E5A4C]">
                    <Loader2
                      className="w-4 h-4 text-[#D7192F] animate-spin shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Preparing all five reveal portals with live web evidence...
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="jammie-card-cream rounded-3xl p-6 sm:p-8 space-y-5">
              {errorMessage || job?.errorMessage ? (
                <>
                  <div className="font-mono text-xs font-bold uppercase text-[#B3122A]">
                    Live Research Interruption
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-[#1E1412]">
                    Jammie could not complete live web search right now.
                  </h1>
                  <p className="text-sm text-[#6E5A4C] leading-relaxed">
                    {errorMessage || job?.errorMessage}
                  </p>
                  <p className="text-xs text-[#6E5A4C]">
                    Jammie never invents fake competitors or market numbers when live search is offline. You can retry live search or enter a clearly labeled Founder-Drafted workspace built strictly from your own inputs and website metadata.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onRetry}
                      disabled={isRetrying}
                      className="jammie-btn-primary px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isRetrying ? 'Retrying...' : 'Retry Live Search'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onUseFounderDraft}
                      className="jammie-btn-secondary px-5 py-3 rounded-xl text-sm font-bold cursor-pointer"
                    >
                      Continue with Founder-Drafted Workspace
                    </button>
                    <button
                      type="button"
                      onClick={onBackToIntake}
                      className="px-4 py-3 text-sm font-semibold text-[#6E5A4C] underline underline-offset-4 cursor-pointer"
                    >
                      Edit Input
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-8 flex flex-col items-center text-center space-y-4">
                  <Loader2
                    className="w-8 h-8 text-[#D7192F] animate-spin"
                    aria-hidden="true"
                  />
                  <h1 className="font-display text-3xl font-black uppercase text-[#1E1412]">
                    Investigating what the market sees first...
                  </h1>
                  <p className="text-sm text-[#6E5A4C] max-w-md">
                    Jammie is classifying your market, locating real alternatives, and spotting an initial blind-spot signal.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
