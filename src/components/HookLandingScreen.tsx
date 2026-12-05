import { ArrowRight, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import type { ShareCardRecord, WorkspaceState } from '../types/jammie.ts';
import { JammieMascotBadge } from './BrandMark.tsx';
import { ToasterStage3D } from './ToasterStage3D.tsx';

interface HookLandingScreenProps {
  existingWorkspace: WorkspaceState | null;
  sharedCard: ShareCardRecord | null;
  sharedCardStatus: 'idle' | 'loading' | 'ready' | 'expired';
  onStartReveal: () => void;
  onResumeWorkspace: () => void;
}

export function HookLandingScreen({
  existingWorkspace,
  sharedCard,
  sharedCardStatus,
  onStartReveal,
  onResumeWorkspace,
}: HookLandingScreenProps) {
  return (
    <div className="bg-[#1E1412] text-[#FFF4E2] min-h-[calc(100vh-8.5rem)] flex flex-col justify-center">
      {/* Shared Reality Card welcome banner for ?share=...&ref=share recipients */}
      {sharedCardStatus === 'ready' && sharedCard && (
        <section className="border-b border-[#3F2D28] bg-[#281B18]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">
            <div className="jammie-card-cream rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="font-mono text-xs font-bold text-[#D7192F] uppercase tracking-wider">
                  Shared Business Reality Card · {sharedCard.card.displayLabel} ·{' '}
                  {sharedCard.card.stage}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E1412]">
                  {sharedCard.card.wittyHeadline || sharedCard.card.featuredDiscoveryTitle}
                </h2>
                <p className="text-sm text-[#6E5A4C] leading-relaxed">
                  {sharedCard.card.featuredDiscoveryText}
                </p>
              </div>
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={onStartReveal}
                  className="jammie-btn-primary px-5 py-3 rounded-xl font-display font-bold text-lg tracking-wide inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Reveal Your Own Business</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {sharedCardStatus === 'expired' && (
        <div className="border-b border-[#3F2D28] bg-[#281B18] py-3 px-4 text-center text-xs font-mono text-[#FF8FA3]">
          That shared Business Reality Card link expired, but you can reveal your own business below.
        </div>
      )}

      {/* Minimal, Bold Editorial Jam Hero */}
      <section className="relative overflow-hidden py-10 sm:py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28 }}
              className="inline-flex items-center gap-3"
            >
              <JammieMascotBadge size="sm" />
              <span className="font-mono text-xs sm:text-sm font-medium tracking-wider uppercase text-[#FF8FA3]">
                Outside-In Business Intelligence
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.05 }}
              className="font-display text-5xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight leading-[0.94] text-[#FFF4E2]"
            >
              You know your business.{' '}
              <span className="text-[#D7192F] bg-[#FFF4E2] px-3 py-0.5 rounded-2xl inline-block mt-1.5">
                See what the world sees.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.1 }}
              className="text-base sm:text-lg text-[#E6D8CE] max-w-xl leading-relaxed"
            >
              Tell Jammie what you are building in 30 seconds. Open the bottle to uncover five surprising truths about your positioning, rivals, buyers, blind spots, and next 30-day move.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.15 }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1"
            >
              <button
                type="button"
                onClick={onStartReveal}
                className="jammie-btn-primary px-8 py-4 rounded-2xl font-display font-extrabold text-2xl tracking-wide inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap min-h-[52px]"
              >
                <span>Reveal My Business</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>

              {existingWorkspace && (
                <button
                  type="button"
                  onClick={onResumeWorkspace}
                  className="jammie-btn-dark px-5 py-4 rounded-2xl font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap min-h-[52px]"
                >
                  <Sparkles className="w-4 h-4 text-[#F5A54A]" aria-hidden="true" />
                  <span className="truncate max-w-[200px]">
                    Resume {existingWorkspace.profile.businessName || 'My Workspace'}
                  </span>
                </button>
              )}
            </motion.div>

            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#BBA99C]">
              <span>Takes ~30 seconds</span>
              <span aria-hidden="true">·</span>
              <span>No login required</span>
              <span aria-hidden="true">·</span>
              <span>Evidence-first, never fabricated</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-[340px] sm:h-[430px] rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_44%,rgba(215,25,47,0.28),rgba(24,16,14,0.96)_74%)] overflow-hidden shadow-2xl">
              <ToasterStage3D mood="welcoming" showPlaques />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
