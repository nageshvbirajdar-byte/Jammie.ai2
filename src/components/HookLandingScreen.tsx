import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { soundFx } from '../lib/soundFx.ts';
import type { ShareCardRecord } from '../types/jammie.ts';
import { ToasterStage3D } from './ToasterStage3D.tsx';

interface HookLandingScreenProps {
  sharedCard: ShareCardRecord | null;
  sharedCardStatus: 'idle' | 'loading' | 'ready' | 'expired';
  onStartReveal: () => void;
}

export function HookLandingScreen({
  sharedCard,
  sharedCardStatus,
  onStartReveal,
}: HookLandingScreenProps) {
  return (
    <div className="relative flex flex-col justify-between min-h-[calc(100vh-5.5rem)] bg-gradient-to-b from-[#D1162C] via-[#C31026] to-[#A60A1D] text-[#FFF9F0] overflow-hidden">
      {/* Faceted Geometric Crimson Backdrop Planes for Dimensional Depth */}
      <svg
        viewBox="0 0 1440 760"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <radialGradient id="heroWarmGlow" cx="50%" cy="38%" r="54%">
            <stop offset="0%" stopColor="#FF4F66" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#D1162C" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#7A0614" stopOpacity="0.28" />
          </radialGradient>
        </defs>
        <polygon points="0,0 560,0 240,460 0,340" fill="#E6223A" fillOpacity="0.32" />
        <polygon points="940,0 1440,0 1440,410 1120,520" fill="#9A091B" fillOpacity="0.35" />
        <polygon points="0,330 490,540 0,680" fill="#8C0717" fillOpacity="0.28" />
        <polygon points="1040,380 1440,260 1440,660 980,580" fill="#E01D35" fillOpacity="0.2" />
        <rect width="1440" height="760" fill="url(#heroWarmGlow)" />
      </svg>

      {/* Shared Business Label / Reality Card welcome banner for ?share=...&ref=share recipients */}
      {sharedCardStatus === 'ready' && sharedCard && (
        <section className="relative z-20 pt-4 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto jammie-card-cream rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-[#B30E22] uppercase tracking-wider">
                <span>
                  {sharedCard.card.archetypeTitle
                    ? `Jammie Business Label · ${sharedCard.card.displayLabel}`
                    : `Shared Business Reality Card · ${sharedCard.card.displayLabel} · ${sharedCard.card.stage}`}
                </span>
                {(sharedCard.card.isUnverifiedDraft ||
                  sharedCard.card.evidenceTag === 'hypothesis') && (
                  <span className="px-2 py-0.5 rounded-full bg-[#331A0F] text-[#F5A54A] text-[10px]">
                    AI Hypothesis (Early Signal)
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black uppercase text-[#1E1412]">
                {sharedCard.card.archetypeTitle
                  ? `${sharedCard.card.archetypeTitle}${
                      sharedCard.card.obstacleLabel
                        ? ` · SAVED FROM "${sharedCard.card.obstacleLabel}"`
                        : ''
                    }`
                  : sharedCard.card.wittyHeadline ||
                    sharedCard.card.featuredDiscoveryTitle}
              </h2>
              <p className="text-sm text-[#4A3A32] leading-relaxed">
                {sharedCard.card.truthLine || sharedCard.card.featuredDiscoveryText}
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onMouseEnter={() => soundFx.playHover()}
                onClick={() => {
                  soundFx.playRevealStart();
                  onStartReveal();
                }}
                className="jammie-pill-3d px-6 py-3 rounded-full font-display font-bold text-lg tracking-wide inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>
                  {sharedCard.card.archetypeTitle
                    ? 'Crack Your Business Jar'
                    : 'Reveal Your Own Business'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {sharedCardStatus === 'expired' && (
        <div className="relative z-20 mx-auto mt-3 px-4 py-2 rounded-full bg-[#1E1412]/85 text-xs font-mono text-[#FFF8EE]">
          That shared Business Reality Card link expired, but you can reveal your own business below.
        </div>
      )}

      {/* Centered Editorial 3D Hero Stage */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-3 sm:pt-5 pb-4">
        <div className="max-w-5xl w-full mx-auto flex flex-col items-center text-center">
          {/* Interactive 3D Jammie Crown + Radial Burst Rays */}
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.36 }}
            className="relative flex items-center justify-center mb-1"
          >
            {/* Left Radial Burst Lines */}
            <svg
              viewBox="0 0 64 76"
              aria-hidden="true"
              className="w-10 h-12 sm:w-12 sm:h-14 -mr-2 text-[#FFF8EE] drop-shadow-[0_3px_0_#6C0613]"
            >
              <line x1="54" y1="14" x2="22" y2="6" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <line x1="50" y1="36" x2="10" y2="36" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <line x1="54" y1="58" x2="20" y2="68" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            </svg>

            {/* Real Interactive 3D WebGL Jammie Toaster (frameless, zero cursor-following) */}
            <div className="relative w-[150px] h-[126px] sm:w-[186px] sm:h-[152px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(255,248,238,0.28),transparent_70%)] blur-md"
              />
              <ToasterStage3D
                mood="welcoming"
                compact
                frameless
                showPlaques={false}
              />
            </div>

            {/* Right Radial Burst Lines */}
            <svg
              viewBox="0 0 64 76"
              aria-hidden="true"
              className="w-10 h-12 sm:w-12 sm:h-14 -ml-2 text-[#FFF8EE] drop-shadow-[0_3px_0_#6C0613]"
            >
              <line x1="10" y1="14" x2="42" y2="6" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <line x1="14" y1="36" x2="54" y2="36" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <line x1="10" y1="58" x2="44" y2="68" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </motion.div>

          {/* 3D Extruded Two-Line Headline + Flanking Spark Ticks */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.05 }}
            className="relative flex items-center justify-center gap-3 sm:gap-5 max-w-4xl"
          >
            {/* Left Side Accent Ticks */}
            <svg
              viewBox="0 0 40 44"
              aria-hidden="true"
              className="hidden sm:block w-8 h-9 text-[#FFF8EE] drop-shadow-[0_3px_0_#6C0613] shrink-0"
            >
              <line x1="34" y1="22" x2="8" y2="6" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <line x1="34" y1="36" x2="6" y2="34" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            </svg>

            <h1 className="flex flex-col items-center">
              <span className="font-display text-4xl sm:text-6xl lg:text-[4.2rem] font-black uppercase tracking-tight leading-[0.92] text-[#FFF9F0] jammie-text-3d">
                You know your business.
              </span>
              <span className="jammie-plaque-3d mt-2.5 sm:mt-3 inline-block rounded-2xl px-5 sm:px-8 py-2 sm:py-2.5 -rotate-[0.6deg]">
                <span className="font-display text-3xl sm:text-5xl lg:text-[3.85rem] font-black uppercase tracking-tight leading-[0.9] text-[#B30E22] block">
                  See what the world sees.
                </span>
              </span>
            </h1>

            {/* Right Side Accent Ticks */}
            <svg
              viewBox="0 0 40 44"
              aria-hidden="true"
              className="hidden sm:block w-8 h-9 text-[#FFF8EE] drop-shadow-[0_3px_0_#6C0613] shrink-0"
            >
              <line x1="6" y1="22" x2="32" y2="6" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              <line x1="6" y1="36" x2="34" y2="34" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </motion.div>

          {/* Giant 3D Extruded "jammie" Wordmark Centerpiece */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.1 }}
            className="perspective-stage w-full flex justify-center mt-4 sm:mt-5"
          >
            <div
              className="relative w-[235px] sm:w-[300px] lg:w-[335px] aspect-[900/726]"
              style={{ transform: 'rotateX(7deg)' }}
            >
              {/* Soft Cast Ambient Shadow */}
              <span
                aria-hidden="true"
                className="jammie-wordmark jammie-wordmark-center absolute inset-0 w-full h-full text-[#3D0208]/45 translate-y-4 blur-[6px]"
              />
              {/* Multi-Step 3D Extrusion Depth Layers */}
              <span
                aria-hidden="true"
                className="jammie-wordmark jammie-wordmark-center absolute inset-0 w-full h-full text-[#54040D] translate-y-[11px]"
              />
              <span
                aria-hidden="true"
                className="jammie-wordmark jammie-wordmark-center absolute inset-0 w-full h-full text-[#6E0613] translate-y-[8px]"
              />
              <span
                aria-hidden="true"
                className="jammie-wordmark jammie-wordmark-center absolute inset-0 w-full h-full text-[#8B0919] translate-y-[5px]"
              />
              <span
                aria-hidden="true"
                className="jammie-wordmark jammie-wordmark-center absolute inset-0 w-full h-full text-[#E8D2B4] translate-y-[2px]"
              />
              {/* Crisp Front Warm Cream Face */}
              <span
                aria-hidden="true"
                className="jammie-wordmark jammie-wordmark-center relative block w-full h-full text-[#FFF9F0]"
              />
              <span className="sr-only">jammie</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Sculpted 3D Cream Horizon Crest + 3D Capsule CTA + Supporting Line */}
      <section className="relative z-20">
        <div className="relative w-full overflow-hidden leading-none">
          <svg
            viewBox="0 0 1440 88"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="w-full h-10 sm:h-16 block"
          >
            <path
              d="M0,74 Q720,-18 1440,74 L1440,88 L0,88 Z"
              fill="#5A040E"
              fillOpacity="0.22"
            />
            <path
              d="M0,78 Q720,-8 1440,78 L1440,88 L0,88 Z"
              fill="#FFF8EE"
            />
            <path
              d="M0,78 Q720,-8 1440,78"
              fill="none"
              stroke="#1E1412"
              strokeWidth="3"
            />
          </svg>
        </div>

        <div className="bg-[#FFF8EE] text-[#1E1412] px-4 sm:px-6 pb-8 sm:pb-10 pt-1 flex flex-col items-center text-center gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.14 }}
          >
            <button
              type="button"
              onMouseEnter={() => soundFx.playHover()}
              onClick={() => {
                soundFx.playRevealStart();
                onStartReveal();
              }}
              className="jammie-pill-3d px-9 sm:px-12 py-3.5 sm:py-4 rounded-full font-display font-extrabold text-2xl sm:text-[1.85rem] tracking-wide inline-flex items-center justify-center gap-3 cursor-pointer whitespace-nowrap min-h-[58px]"
            >
              <span>Reveal My Business</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </motion.div>

          <p className="text-sm sm:text-base font-medium text-[#2A1D1A] max-w-xl leading-relaxed">
            Share what you are building in 30 seconds and uncork five outside-in truths about your positioning, rivals, buyers, blind spots, and next move.
          </p>
        </div>
      </section>
    </div>
  );
}
