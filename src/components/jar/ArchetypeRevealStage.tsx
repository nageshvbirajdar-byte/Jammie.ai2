import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import type { JarExperienceBundle } from '../../lib/jarEngine.ts';
import type { RevealGateNumber } from '../../types/jammie.ts';
import { ArchetypeIcon } from './ArchetypeArtwork.tsx';

interface ArchetypeRevealStageProps {
  bundle: JarExperienceBundle;
  onContinueToCard: () => void;
  onInspectSpill?: (spillId: RevealGateNumber) => void;
}

export function ArchetypeRevealStage({
  bundle,
  onContinueToCard,
  onInspectSpill,
}: ArchetypeRevealStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [whyOpen, setWhyOpen] = useState(false);

  return (
    <div className="relative flex min-h-[calc(100vh-76px)] flex-col items-center justify-center px-4 py-8 sm:px-8">
      {/* Spotlight behind archetype label */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(215,25,47,0.34) 0%, rgba(245,165,74,0.12) 48%, rgba(18,11,10,0) 75%)',
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#FF8FA3]"
        >
          JAMMIE HAS A READ ON YOUR BUSINESS.
        </motion.p>

        {/* Huge animated collectible label */}
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.86, y: 20, rotate: -2 }
          }
          animate={{ opacity: 1, scale: 1, y: 0, rotate: -1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.08 }}
          className="mt-5 w-full border-4 border-[#1E1412] bg-[#FFF4E2] px-6 py-7 text-[#1E1412] shadow-[10px_10px_0px_#D7192F] sm:px-10 sm:py-9"
        >
          <div className="flex flex-col items-center">
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.7, rotate: -12 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.18 }}
            >
              <ArchetypeIcon
                archetypeId={bundle.archetype.id}
                className="h-20 w-20 sm:h-24 sm:w-24"
              />
            </motion.div>

            <span className="mt-4 inline-block bg-[#D7192F] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFF4E2]">
              COLLECTIBLE ARCHETYPE
            </span>

            <h1 className="mt-3 font-display text-5xl font-black uppercase leading-[0.92] tracking-[0.01em] text-[#1E1412] sm:text-7xl">
              YOU ARE {bundle.archetype.title}
            </h1>

            <p className="mt-4 max-w-xl text-base font-semibold leading-relaxed text-[#3D2E29] sm:text-lg">
              {bundle.archetype.summary}
            </p>

            <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#7A625A]">
              {bundle.evidenceProfileLabel}
            </p>
          </div>
        </motion.div>

        {/* Expandable "Why this label?" linking to spill findings */}
        <div className="mt-5 w-full">
          <button
            type="button"
            onClick={() => setWhyOpen((prev) => !prev)}
            aria-expanded={whyOpen}
            className="mx-auto inline-flex min-h-[44px] items-center gap-2 rounded-sm border border-[#4D3832] bg-[#1E1412]/90 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#FFF4E2] transition hover:border-[#F5A54A] hover:text-[#F5A54A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E2]"
          >
            <span>Why this label?</span>
            {whyOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {whyOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 border-2 border-[#3E2C27] bg-[#1E1412] p-4 text-left sm:p-5"
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#F5A54A]">
                SIGNAL TRAIL FROM YOUR SPILLS
              </p>
              <ul className="mt-3 space-y-3">
                {bundle.whyReasons.map((reason) => (
                  <li
                    key={reason.spillId}
                    className="flex flex-col justify-between gap-2 border-b border-[#342420] pb-3 last:border-b-0 last:pb-0 sm:flex-row sm:items-start"
                  >
                    <div>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF8FA3]">
                        {reason.spillLabel}{' '}
                        <span className="text-[#CDBAB0]">
                          · {reason.tag === 'fact' ? 'OBSERVED' : reason.tag === 'estimate' ? 'ESTIMATE' : 'HYPOTHESIS'}
                        </span>
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#E6D8CE]">
                        {reason.signal}
                      </p>
                    </div>
                    {onInspectSpill && (
                      <button
                        type="button"
                        onClick={() => onInspectSpill(reason.spillId)}
                        className="shrink-0 self-start rounded-sm border border-[#4E3731] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFF4E2] transition hover:border-[#FF8FA3] hover:text-[#FF8FA3]"
                      >
                        Open Spill 0{reason.spillId}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </div>

        {/* Primary CTA to launch Card Reveal Effect */}
        <div className="mt-7">
          <button
            type="button"
            onClick={onContinueToCard}
            className="jammie-btn-primary inline-flex min-h-[52px] items-center gap-2.5 px-8 py-3.5 text-xl tracking-wider"
          >
            <Sparkles className="h-5 w-5" />
            <span>REVEAL MY COLLECTIBLE LABEL</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
