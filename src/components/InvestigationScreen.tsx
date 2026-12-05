import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Eye,
  Globe,
  Layers,
  Quote,
  Sparkles,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { soundFx } from '../lib/soundFx.ts';
import type { FounderProfile, ResearchJobState } from '../types/jammie.ts';
import { ToasterStage3D } from './ToasterStage3D.tsx';

interface InvestigationScreenProps {
  profile: FounderProfile | null;
  job: ResearchJobState | null;
  onOpenReveal: () => void;
  onBackToIntake: () => void;
}

interface LensDefinition {
  id: string;
  label: string;
  statusLine: string;
  icon: typeof Globe;
}

const SEVEN_LENSES: LensDefinition[] = [
  {
    id: 'website_signal',
    label: 'Website signal',
    statusLine: 'Checking the signal',
    icon: Globe,
  },
  {
    id: 'founder_story',
    label: 'Founder story',
    statusLine: 'Reading your story',
    icon: Quote,
  },
  {
    id: 'market_context',
    label: 'Market context',
    statusLine: 'Checking the signal',
    icon: Compass,
  },
  {
    id: 'rival_scan',
    label: 'Rival scan',
    statusLine: 'Finding the alternatives',
    icon: Layers,
  },
  {
    id: 'buyer_signals',
    label: 'Buyer signals',
    statusLine: 'Listening for buyer needs',
    icon: Users,
  },
  {
    id: 'positioning_check',
    label: 'Positioning check',
    statusLine: 'Listening for buyer needs',
    icon: Eye,
  },
  {
    id: 'next_move_synthesis',
    label: 'Next-move synthesis',
    statusLine: 'Preparing your five spills',
    icon: Sparkles,
  },
];

function computeOrbitCoords(index: number, total: number) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  const rx = 36.5;
  const ry = 35;
  return {
    leftPct: 50 + rx * Math.cos(angle),
    topPct: 48 + ry * Math.sin(angle),
  };
}

export function InvestigationScreen({
  profile,
  job,
  onOpenReveal,
  onBackToIntake,
}: InvestigationScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [phase, setPhase] = useState<'orbit' | 'flash' | 'drop' | 'done'>(
    prefersReducedMotion ? 'flash' : 'orbit'
  );
  const [calloutIndex, setCalloutIndex] = useState<number | null>(
    prefersReducedMotion ? null : 0
  );

  const hasTriggeredRevealRef = useRef(false);
  const onOpenRevealRef = useRef(onOpenReveal);
  onOpenRevealRef.current = onOpenReveal;

  const hasDataReady = Boolean(job?.reveals);
  const hasQuickSpark = Boolean(job?.teaser);

  // Reduced-motion fast path: gentle instant confirmation then transition smoothly
  useEffect(() => {
    if (!prefersReducedMotion) return;
    setCompletedCount(7);
    setActiveIndex(6);
    const timer = window.setTimeout(() => {
      if (!hasTriggeredRevealRef.current) {
        hasTriggeredRevealRef.current = true;
        onOpenRevealRef.current();
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  // Animated 7-Lens Orbit Sequence (~4.6s when ready early, ~6.4s when research is running)
  useEffect(() => {
    if (prefersReducedMotion) return;
    if (phase !== 'orbit') return;

    const stepMs = hasDataReady ? 460 : hasQuickSpark ? 650 : 760;

    soundFx.playLensClick(activeIndex);
    setCalloutIndex(activeIndex);

    const collapseTimer = window.setTimeout(() => {
      setCalloutIndex(null);
      setCompletedCount((prev) => Math.max(prev, activeIndex + 1));
    }, Math.round(stepMs * 0.72));

    const advanceTimer = window.setTimeout(() => {
      if (activeIndex < SEVEN_LENSES.length - 1) {
        setActiveIndex((idx) => idx + 1);
      } else {
        setCompletedCount(7);
        setCalloutIndex(null);
        setPhase('flash');
      }
    }, stepMs);

    return () => {
      window.clearTimeout(collapseTimer);
      window.clearTimeout(advanceTimer);
    };
  }, [activeIndex, hasDataReady, hasQuickSpark, phase, prefersReducedMotion]);

  // Final Convergence -> Glowing Jam Drop -> Drop into Bottle -> Five Spills Reveal
  useEffect(() => {
    if (prefersReducedMotion) return;
    if (phase === 'flash') {
      soundFx.playJamDropLock();
      const dropTimer = window.setTimeout(() => {
        setPhase('drop');
      }, 420);
      return () => window.clearTimeout(dropTimer);
    }

    if (phase === 'drop') {
      const openTimer = window.setTimeout(() => {
        setPhase('done');
        if (!hasTriggeredRevealRef.current) {
          hasTriggeredRevealRef.current = true;
          onOpenRevealRef.current();
        }
      }, 640);
      return () => window.clearTimeout(openTimer);
    }
  }, [phase, prefersReducedMotion]);

  const currentStatusCopy = useMemo(() => {
    if (phase === 'flash' || phase === 'drop' || phase === 'done') {
      return 'Preparing your five spills';
    }
    return SEVEN_LENSES[activeIndex]?.statusLine ?? 'Reading your story';
  }, [activeIndex, phase]);

  const lensesReadyDisplay = Math.min(7, completedCount);
  const mascotMood =
    phase === 'flash' || phase === 'drop' || phase === 'done'
      ? 'celebrating'
      : completedCount >= 4
        ? 'discovering'
        : 'investigating';

  const handleManualSkip = () => {
    if (hasTriggeredRevealRef.current) return;
    hasTriggeredRevealRef.current = true;
    soundFx.playJamDropLock();
    onOpenReveal();
  };

  return (
    <div className="relative min-h-[calc(100vh-5.5rem)] bg-[#1E1412] text-[#FFF8EE] overflow-hidden flex flex-col justify-between px-4 sm:px-6 py-5 sm:py-7">
      {/* Deep Crimson & Espresso Radial Stage Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(215,25,47,0.28),rgba(30,20,18,0.96)_68%)]"
      />

      {/* Top Subtle Controls + Compact Lens Counter */}
      <div className="relative z-20 max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onMouseEnter={() => soundFx.playHover()}
          onClick={onBackToIntake}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#E6D8CE] hover:text-[#FFF8EE] px-3 py-1.5 rounded-full border border-[#3F2D28] bg-[#281B18]/80 hover:border-[#FF8FA3] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Edit answers</span>
        </button>

        <div
          aria-live="polite"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#3F2D28] bg-[#160D0C]/90 font-mono text-[11px] font-bold tracking-wider uppercase text-[#F5A54A] tabular-nums"
        >
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#D7192F] animate-pulse"
          />
          <span>{lensesReadyDisplay} OF 7 LENSES READY</span>
        </div>
      </div>

      {/* Center Orbit Stage */}
      <div className="relative z-10 max-w-4xl w-full mx-auto flex-1 flex flex-col items-center justify-center py-4">
        {/* Compact Title & Dynamic Plain-Language Status */}
        <div className="text-center space-y-1.5 mb-2 sm:mb-4">
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF8FA3]">
            {profile?.businessName || 'Your Business'} · Jammie&apos;s Seven Lenses
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#FFF8EE] leading-none">
            {currentStatusCopy}
          </h1>
        </div>

        {/* DESKTOP & TABLET: True Radial 7-Lens Orbit Around Jammie Toaster */}
        <div className="hidden sm:block relative w-full max-w-[660px] h-[440px] md:h-[470px] mx-auto">
          {/* Concentric Brass & Espresso Orbit Rings */}
          <svg
            viewBox="0 0 660 470"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <ellipse
              cx="330"
              cy="226"
              rx="238"
              ry="164"
              fill="none"
              stroke="rgba(255, 244, 226, 0.14)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <ellipse
              cx="330"
              cy="226"
              rx="156"
              ry="108"
              fill="none"
              stroke="rgba(255, 143, 163, 0.14)"
              strokeWidth="1"
            />
          </svg>

          {/* Soft Jam Flash Halo on Completion */}
          <AnimatePresence>
            {(phase === 'flash' || phase === 'drop') && (
              <motion.div
                initial={{ opacity: 0, scale: 0.45 }}
                animate={{ opacity: 0.9, scale: 1.25 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(255,82,104,0.45),rgba(215,25,47,0.12)_55%,transparent_75%)] blur-md z-10"
              />
            )}
          </AnimatePresence>

          {/* Centerpiece: 3D Jammie Toaster Bouncing In + Magnifying Glass */}
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { y: -36, scale: 0.78, opacity: 0 }
            }
            animate={{ y: 0, scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            className="absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center pointer-events-none"
          >
            <div className="w-[172px] h-[142px] md:w-[196px] md:h-[160px] relative">
              <ToasterStage3D
                mood={mascotMood}
                guideProp={phase === 'orbit' ? 'loupe' : 'jar'}
                compact
                frameless
                showPlaques={false}
              />
            </div>

            {/* Tactile Magnifying Glass Placed on Stage */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.7 }}
              animate={{
                opacity: phase === 'orbit' ? 1 : 0.35,
                scale: phase === 'orbit' ? 1 : 0.85,
              }}
              transition={{ duration: 0.3 }}
              className="-mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#3F2D28] bg-[#160D0C]/90 text-[10px] font-mono font-bold uppercase tracking-wider text-[#FFF8EE]/85 shadow-lg"
            >
              <span className="w-2 h-2 rounded-full bg-[#FF5268]" />
              <span>7-Lens Sweep</span>
            </motion.div>
          </motion.div>

          {/* 7 Glossy Glass-and-Jam Orbital Lenses */}
          {SEVEN_LENSES.map((lens, idx) => {
            const Icon = lens.icon;
            const { leftPct, topPct } = computeOrbitCoords(idx, SEVEN_LENSES.length);
            const isAppeared = idx <= activeIndex || completedCount >= 7;
            const isActive = phase === 'orbit' && idx === activeIndex;
            const isReady = idx < completedCount;
            const isMerging = phase === 'flash' || phase === 'drop' || phase === 'done';
            const showCallout = calloutIndex === idx && phase === 'orbit';

            return (
              <motion.div
                key={lens.id}
                initial={{ opacity: 0, scale: 0.3, left: '50%', top: '48%' }}
                animate={
                  isMerging
                    ? {
                        opacity: 0,
                        scale: 0.25,
                        left: '50%',
                        top: '48%',
                      }
                    : isAppeared
                      ? {
                          opacity: 1,
                          scale: isActive ? 1.12 : 1,
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                        }
                      : {
                          opacity: 0,
                          scale: 0.3,
                          left: '50%',
                          top: '48%',
                        }
                }
                transition={{
                  type: 'spring',
                  stiffness: isMerging ? 200 : 260,
                  damping: isMerging ? 22 : 19,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center"
              >
                {/* Brief Title Callout that Collapses Cleanly Back Into Orbit */}
                <AnimatePresence>
                  {showCallout && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.9 }}
                      animate={{ opacity: 1, y: -6, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.85 }}
                      transition={{ duration: 0.2 }}
                      className="pointer-events-none absolute -top-9 whitespace-nowrap px-2.5 py-1 rounded-full bg-[#FFF8EE] text-[#1E1412] border-2 border-[#1E1412] shadow-[0_3px_0_#D7192F] font-mono text-[10px] font-extrabold uppercase tracking-wide z-40"
                    >
                      {lens.label}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Physical Glass & Strawberry-Jam Orb */}
                <div
                  title={lens.label}
                  className={`relative w-[68px] h-[68px] md:w-[74px] md:h-[74px] rounded-full border-[2.5px] flex flex-col items-center justify-center transition-all duration-300 ${
                    isReady
                      ? 'border-[#1E1412] bg-gradient-to-br from-[#FF5268] via-[#D7192F] to-[#8C0B1C] text-[#FFF8EE] shadow-[0_10px_24px_rgba(215,25,47,0.48),inset_0_3px_7px_rgba(255,255,255,0.4)]'
                      : isActive
                        ? 'border-[#FFF8EE] bg-gradient-to-br from-[#D7192F] to-[#7D0816] text-[#FFF8EE] ring-4 ring-[#FFF8EE]/35 shadow-[0_0_28px_rgba(255,143,163,0.65),inset_0_3px_8px_rgba(255,255,255,0.38)]'
                        : 'border-[#FFF8EE]/35 bg-[#281B18]/85 text-[#D9C9BC] shadow-[inset_0_2px_6px_rgba(255,255,255,0.16)]'
                  }`}
                >
                  {/* Glass Specular Catchlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 left-3.5 w-5 h-2 rounded-full bg-white/45 -rotate-24 blur-[0.3px]"
                  />
                  {/* Tiny Jam Berry Seed on Completed Lens */}
                  {isReady && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-2.5 right-3.5 w-1.5 h-1 rounded-full bg-[#FFF4E2]/65"
                    />
                  )}
                  <Icon className="w-5 h-5 md:w-6 md:h-6" aria-hidden="true" />
                  <span className="font-mono text-[8px] font-bold uppercase tracking-wider mt-0.5 opacity-90">
                    0{idx + 1}
                  </span>
                </div>

                {/* Quiet Label Beneath Completed Lenses */}
                <span
                  className={`mt-1 font-mono text-[9px] font-bold uppercase tracking-wide whitespace-nowrap transition-opacity duration-200 ${
                    isReady || isActive
                      ? 'opacity-90 text-[#FFF4E2]'
                      : 'opacity-0'
                  }`}
                >
                  {lens.label}
                </span>
              </motion.div>
            );
          })}

          {/* Converging Glowing Jam Drop Falling Into Bottle */}
          <AnimatePresence>
            {(phase === 'flash' || phase === 'drop') && (
              <motion.div
                initial={{ top: '48%', scale: 0.4, opacity: 0 }}
                animate={
                  phase === 'drop'
                    ? { top: '87%', scale: 1.05, opacity: 1 }
                    : { top: '48%', scale: 1.2, opacity: 1 }
                }
                transition={{ duration: phase === 'drop' ? 0.56 : 0.34, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-40"
              >
                <div className="w-9 h-11 rounded-full bg-gradient-to-b from-[#FF6B7D] via-[#D7192F] to-[#8C0B1C] border-2 border-[#FFF8EE] shadow-[0_0_28px_rgba(255,82,104,0.85)] relative">
                  <span className="absolute top-1.5 left-2 w-2.5 h-1.5 rounded-full bg-white/60 -rotate-20" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Miniature Waiting Bottle Mouth at Bottom Center */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 bottom-1 -translate-x-1/2 z-20 flex flex-col items-center opacity-85"
          >
            <div className="w-12 h-3 rounded-t-md border-2 border-[#FFF8EE]/55 bg-[#281B18]/80" />
            <div className="w-16 h-6 rounded-b-xl border-2 border-t-0 border-[#FFF8EE]/45 bg-gradient-to-b from-[#D7192F]/35 to-[#8C0B1C]/65" />
          </div>
        </div>

        {/* MOBILE: Centered Jammie + Tactile 7-Lens Cluster */}
        <div className="sm:hidden w-full flex flex-col items-center space-y-5 my-2">
          <div className="w-[144px] h-[118px] relative">
            <ToasterStage3D
              mood={mascotMood}
              guideProp={phase === 'orbit' ? 'loupe' : 'jar'}
              compact
              frameless
              showPlaques={false}
            />
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 max-w-xs">
            {SEVEN_LENSES.map((lens, idx) => {
              const Icon = lens.icon;
              const isAppeared = idx <= activeIndex || completedCount >= 7;
              const isActive = phase === 'orbit' && idx === activeIndex;
              const isReady = idx < completedCount;
              return (
                <div
                  key={lens.id}
                  className={`flex flex-col items-center gap-1 transition-all duration-300 ${
                    isAppeared ? 'opacity-100 scale-100' : 'opacity-25 scale-90'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full border-2 flex items-center justify-center relative ${
                      isReady
                        ? 'border-[#1E1412] bg-gradient-to-br from-[#FF5268] to-[#9E091B] text-[#FFF8EE] shadow-md'
                        : isActive
                          ? 'border-[#FFF8EE] bg-[#D7192F] text-[#FFF8EE] ring-2 ring-[#FFF8EE]/45'
                          : 'border-[#FFF8EE]/30 bg-[#281B18] text-[#D9C9BC]'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[8px] font-bold uppercase text-[#E6D8CE] max-w-[66px] text-center leading-tight">
                    {lens.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Quiet Reveal Action (available immediately if ready early) */}
      <div className="relative z-20 max-w-5xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <p className="text-xs text-[#BBA99C] text-center sm:text-left">
          Separating founder input, website signals, live findings, and AI hypotheses.
        </p>

        {hasDataReady && (
          <button
            type="button"
            onMouseEnter={() => soundFx.playHover()}
            onClick={handleManualSkip}
            className="jammie-btn-secondary px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>Open Five Spills</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
