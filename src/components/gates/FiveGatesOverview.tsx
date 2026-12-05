import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Eye,
  Flame,
  Radar,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  FounderProfile,
  InstantTeaser,
  RevealData,
  RevealGateNumber,
} from '../../types/jammie.ts';
import { EvidenceBadge } from './GateHelpers.tsx';

interface FiveGatesOverviewProps {
  profile: FounderProfile;
  teaser: InstantTeaser | null;
  reveals: RevealData;
  visitedGates: RevealGateNumber[];
  spillReplayKey?: number;
  onEnterGate: (gate: RevealGateNumber) => void;
  onOpenPlan: () => void;
  onOpenCard: () => void;
}

interface SpillGateDefinition {
  id: RevealGateNumber;
  numeral: string;
  label: string;
  subtitle: string;
  teaserHeadline: string;
  teaserBody: string;
  icon: typeof Eye;
  desktopPos: { left: string; top: string };
  delaySec: number;
  floatClass: string;
  accentRing: string;
  dropletFill: string;
}

function JamBottleIllustration({
  isReplaying,
}: {
  isReplaying: number;
}) {
  return (
    <div
      key={`bottle-${isReplaying}`}
      className="relative flex flex-col items-center justify-center select-none"
      aria-hidden="true"
    >
      {/* Popped Jam Lid Resting Above/Beside */}
      <motion.div
        initial={{ opacity: 0, y: 14, rotate: 0, x: 0 }}
        animate={{ opacity: 1, y: -14, rotate: 24, x: 46 }}
        transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="w-16 h-6 rounded-t-xl rounded-b-md border-2 border-[#1E1412] bg-gradient-to-b from-[#FFF4E2] to-[#E9DAC4] shadow-[3px_3px_0px_#D7192F] relative overflow-hidden z-20"
      >
        {/* Subtle gingham-inspired strawberry band */}
        <div className="absolute inset-x-0 bottom-0 h-2.5 bg-[#D7192F] opacity-90" />
      </motion.div>

      {/* Tilting Jammie Glass Bottle */}
      <div className="jammie-bottle-pour relative -mt-2">
        <svg
          viewBox="0 0 180 230"
          className="w-36 h-44 sm:w-44 sm:h-52 drop-shadow-[0_18px_28px_rgba(10,5,4,0.65)]"
        >
          <defs>
            <linearGradient id="jamJarGlass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,249,240,0.28)" />
              <stop offset="50%" stopColor="rgba(255,244,226,0.08)" />
              <stop offset="100%" stopColor="rgba(255,143,163,0.18)" />
            </linearGradient>
            <linearGradient id="jamLiquidInside" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FF3B53" />
              <stop offset="55%" stopColor="#D7192F" />
              <stop offset="100%" stopColor="#8C0B1C" />
            </linearGradient>
          </defs>

          {/* Jar Neck & Mouth */}
          <rect
            x="56"
            y="14"
            width="68"
            height="26"
            rx="8"
            fill="#FFF4E2"
            fillOpacity="0.18"
            stroke="#FFF4E2"
            strokeOpacity="0.45"
            strokeWidth="2.5"
          />
          <ellipse cx="90" cy="18" rx="28" ry="6" fill="#D7192F" />

          {/* Main Jar Body */}
          <path
            d="M48 40 C34 46 28 60 28 78 L28 184 C28 204 42 216 62 216 L118 216 C138 216 152 204 152 184 L152 78 C152 60 146 46 132 40 Z"
            fill="url(#jamJarGlass)"
            stroke="#FFF4E2"
            strokeOpacity="0.52"
            strokeWidth="3"
          />

          {/* Sloshing Strawberry Jam Fill */}
          <path
            d="M33 98 Q62 84 92 98 T147 92 L147 184 C147 200 135 211 118 211 L62 211 C45 211 33 200 33 184 Z"
            fill="url(#jamLiquidInside)"
          />

          {/* Berry Seeds inside Jam */}
          <circle cx="54" cy="186" r="2.2" fill="#FFF4E2" fillOpacity="0.45" />
          <circle cx="122" cy="192" r="2.5" fill="#FFF4E2" fillOpacity="0.4" />
          <circle cx="76" cy="198" r="2" fill="#FFF4E2" fillOpacity="0.35" />

          {/* Cream Front Label */}
          <rect
            x="40"
            y="96"
            width="100"
            height="72"
            rx="14"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3"
          />
          <rect
            x="46"
            y="102"
            width="88"
            height="60"
            rx="10"
            fill="none"
            stroke="#D7192F"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          {/* Small Mascot / Berry Badge on Label */}
          <circle cx="90" cy="121" r="10" fill="#D7192F" />
          <path d="M86 113 Q90 107 94 113" fill="none" stroke="#1F7A3A" strokeWidth="2.5" strokeLinecap="round" />
          <text
            x="90"
            y="146"
            textAnchor="middle"
            fontSize="17"
            fontWeight="900"
            fontFamily="Sofia Sans Extra Condensed, sans-serif"
            fill="#1E1412"
            letterSpacing="0.06em"
          >
            JAMMIE
          </text>
          <text
            x="90"
            y="157"
            textAnchor="middle"
            fontSize="6.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            fill="#D7192F"
            letterSpacing="0.14em"
          >
            BATCH 05 · LIVE
          </text>

          {/* Left Glass Specular Highlight */}
          <path
            d="M42 64 C38 78 38 112 38 148"
            fill="none"
            stroke="#FFF9F0"
            strokeOpacity="0.55"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="40" cy="164" r="2.5" fill="#FFF9F0" fillOpacity="0.55" />
        </svg>
      </div>
    </div>
  );
}

export function FiveGatesOverview({
  profile,
  teaser,
  reveals,
  visitedGates,
  spillReplayKey = 0,
  onEnterGate,
  onOpenPlan,
  onOpenCard,
}: FiveGatesOverviewProps) {
  const [hoveredGate, setHoveredGate] = useState<RevealGateNumber | null>(null);
  const [localReplay, setLocalReplay] = useState(0);

  useEffect(() => {
    setLocalReplay((n) => n + 1);
  }, [spillReplayKey]);

  const gates: SpillGateDefinition[] = [
    {
      id: 1,
      numeral: '01',
      label: 'The Mirror',
      subtitle: 'What the world sees',
      teaserHeadline: 'Outside-In Reality Check',
      teaserBody: reveals.mirror.positioningSummary,
      icon: Eye,
      desktopPos: { left: '16%', top: '20%' },
      delaySec: 0.42,
      floatClass: 'jammie-float-a',
      accentRing: '#FFF4E2',
      dropletFill: 'from-[#FFF4E2] via-[#F4E7D2] to-[#E7D3B5] text-[#1E1412]',
    },
    {
      id: 2,
      numeral: '02',
      label: 'The Rivals',
      subtitle: 'Who steals attention',
      teaserHeadline: `${reveals.competitors.length} Rivals Discovered`,
      teaserBody:
        reveals.competitors.length > 0
          ? `${reveals.competitors
              .slice(0, 3)
              .map((c) => c.name)
              .join(' · ')}`
          : 'Inspect direct, indirect & status-quo competitors.',
      icon: Compass,
      desktopPos: { left: '84%', top: '20%' },
      delaySec: 0.54,
      floatClass: 'jammie-float-b',
      accentRing: '#FF8FA3',
      dropletFill: 'from-[#33211E] via-[#281B18] to-[#160D0C] text-[#FFF4E2]',
    },
    {
      id: 3,
      numeral: '03',
      label: 'The Buyers',
      subtitle: 'Why they decide or hesitate',
      teaserHeadline: '5-Stage Customer Decision Arc',
      teaserBody:
        reveals.customer.buyingDrivers[0] ||
        reveals.customer.inferredPatterns[0] ||
        'Discover, consider, hesitate, buy & return signals.',
      icon: Users,
      desktopPos: { left: '15%', top: '72%' },
      delaySec: 0.66,
      floatClass: 'jammie-float-b',
      accentRing: '#F5A54A',
      dropletFill: 'from-[#33211E] via-[#281B18] to-[#160D0C] text-[#FFF4E2]',
    },
    {
      id: 4,
      numeral: '04',
      label: 'The Blind Spot',
      subtitle: 'What you are missing',
      teaserHeadline: reveals.blindSpot.category.replace(/_/g, ' '),
      teaserBody: reveals.blindSpot.title,
      icon: Flame,
      desktopPos: { left: '50%', top: '81%' },
      delaySec: 0.78,
      floatClass: 'jammie-float-a',
      accentRing: '#FFF4E2',
      dropletFill: 'from-[#EA2840] via-[#D7192F] to-[#9E0E21] text-[#FFF4E2]',
    },
    {
      id: 5,
      numeral: '05',
      label: 'The Next Moves',
      subtitle: 'Your 30-day jam path',
      teaserHeadline: `${reveals.growthPlan.tasks.length}-Week Action Journey`,
      teaserBody:
        reveals.opportunities[0]?.title ||
        reveals.growthPlan.tasks[0]?.whatToDo ||
        'One crisp priority & four connected milestones.',
      icon: Radar,
      desktopPos: { left: '85%', top: '72%' },
      delaySec: 0.9,
      floatClass: 'jammie-float-a',
      accentRing: '#4ADE80',
      dropletFill: 'from-[#FFF4E2] via-[#F4E7D2] to-[#E7D3B5] text-[#1E1412]',
    },
  ];

  const activePreviewGate =
    gates.find((g) => g.id === hoveredGate) ?? gates[3] ?? gates[0];

  return (
    <div className="space-y-6">
      {/* Minimal Editorial Spill Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-2 border-b border-[#3F2D28]">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#FF8FA3]">
              {profile.businessName || 'Your Business'} · Five Spilled Insights
            </span>
            {teaser && (
              <EvidenceBadge
                tag={teaser.tag}
                confidence={teaser.confidence}
                compact
              />
            )}
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-black uppercase tracking-tight text-[#FFF4E2] leading-[0.92]">
            Let the insights spill out.
          </h1>
          <p className="text-sm sm:text-base text-[#D9C9BC] leading-relaxed">
            {teaser?.teaserHeadline ||
              'Pick any spilled jam droplet to step inside that lens. Your last explored stop is remembered.'}
          </p>
        </div>

        {/* Organic Exploration Indicator + Quick Actions */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-[#3F2D28] bg-[#160D0C]"
            aria-label={`${visitedGates.length} of 5 insights explored`}
          >
            <div className="flex items-center gap-1.5">
              {gates.map((g) => {
                const explored = visitedGates.includes(g.id);
                return (
                  <span
                    key={g.id}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      explored
                        ? 'bg-[#D7192F] ring-2 ring-[#FFF4E2]/70'
                        : 'bg-[#3F2D28]'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono text-[11px] font-bold text-[#F5A54A] tabular-nums whitespace-nowrap">
              {visitedGates.length} of 5 explored
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLocalReplay((n) => n + 1)}
            className="jammie-btn-dark px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#FF8FA3]" aria-hidden="true" />
            <span>Replay Spill</span>
          </button>

          <button
            type="button"
            onClick={onOpenPlan}
            className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            30-Day Journey
          </button>

          <button
            type="button"
            onClick={onOpenCard}
            className="jammie-btn-primary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reality Card</span>
          </button>
        </div>
      </div>

      {/* DESKTOP: Art-Directed Interactive Jam Bottle Spill Canvas */}
      <div
        key={`stage-${localReplay}`}
        className="hidden lg:block relative w-full h-[650px] rounded-[2.4rem] border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_42%,rgba(215,25,47,0.22),rgba(22,13,12,0.98)_72%)] overflow-hidden shadow-[0_28px_70px_rgba(8,4,3,0.65)]"
      >
        {/* Subtle Warm Studio Texture Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-10 rounded-full border border-dashed border-[#FFF4E2]/10"
        />

        {/* Continuous Crimson Jam Stream + Branching Editorial Pointer Lines */}
        <svg
          viewBox="0 0 1000 650"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="crimsonSpillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF4259" />
              <stop offset="50%" stopColor="#D7192F" />
              <stop offset="100%" stopColor="#990B1C" />
            </linearGradient>
          </defs>

          {/* Glossy Jam Pool Beneath Jar */}
          <motion.ellipse
            cx="500"
            cy="352"
            rx="118"
            ry="34"
            fill="url(#crimsonSpillGrad)"
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.92 }}
            transition={{ duration: 0.7, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.ellipse
            cx="474"
            cy="346"
            rx="44"
            ry="10"
            fill="#FFF4E2"
            fillOpacity="0.22"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.55 }}
          />

          {/* Main Pour Ribbon from Tilted Mouth (~418, 224) into Pool (~498, 350) */}
          <path
            d="M 426 226 C 406 270, 444 328, 496 346"
            fill="none"
            stroke="url(#crimsonSpillGrad)"
            strokeWidth="22"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 426 228 C 410 268, 446 322, 490 340"
            fill="none"
            stroke="#FF8FA3"
            strokeOpacity="0.5"
            strokeWidth="4"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />

          {/* Editorial Curved Jam Branches out to the 5 Droplets */}
          <path
            d="M 420 344 C 320 320, 260 218, 165 135"
            fill="none"
            stroke="#D7192F"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 580 344 C 680 320, 740 218, 835 135"
            fill="none"
            stroke="#D7192F"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 412 362 C 308 390, 240 426, 155 466"
            fill="none"
            stroke="#D7192F"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 500 374 C 500 420, 500 472, 500 520"
            fill="none"
            stroke="#FF8FA3"
            strokeWidth="4"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 588 362 C 692 390, 760 426, 845 466"
            fill="none"
            stroke="#D7192F"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
        </svg>

        {/* Centerpiece Jam Bottle */}
        <div
          className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
        >
          <JamBottleIllustration isReplaying={localReplay} />
        </div>

        {/* 5 Organic Floating Glossy Circular Jam Droplet Gates */}
        {gates.map((gate) => {
          const Icon = gate.icon;
          const isVisited = visitedGates.includes(gate.id);
          const isHovered = hoveredGate === gate.id;

          return (
            <motion.div
              key={gate.id}
              initial={{ opacity: 0, scale: 0.45 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                type: 'spring',
                stiffness: 240,
                damping: 18,
                delay: gate.delaySec,
              }}
              style={{ left: gate.desktopPos.left, top: gate.desktopPos.top }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <div className={gate.floatClass}>
                <button
                  type="button"
                  onClick={() => onEnterGate(gate.id)}
                  onMouseEnter={() => setHoveredGate(gate.id)}
                  onMouseLeave={() => setHoveredGate(null)}
                  onFocus={() => setHoveredGate(gate.id)}
                  aria-label={`${gate.numeral} — ${gate.label}: ${gate.subtitle}`}
                  className={`group relative w-[184px] h-[184px] rounded-full bg-gradient-to-br ${gate.dropletFill} border-[3px] border-[#1E1412] p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-transform duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF8FA3] ${
                    isHovered
                      ? 'scale-110 shadow-[0_24px_48px_rgba(215,25,47,0.48)]'
                      : 'shadow-[0_18px_34px_rgba(10,5,4,0.55)]'
                  }`}
                >
                  {/* Top-Left Specular Droplet Highlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 left-7 w-10 h-3.5 rounded-full bg-white/30 -rotate-24 blur-[0.5px]"
                  />

                  {/* Explored Check Seal */}
                  {isVisited && (
                    <span
                      title="Explored"
                      className="absolute top-2.5 right-3 w-7 h-7 rounded-full bg-[#1F7A3A] text-[#FFF4E2] border-2 border-[#1E1412] flex items-center justify-center shadow"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}

                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest opacity-85">
                    <span>{gate.numeral}</span>
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>

                  <h2 className="font-display text-2xl font-black uppercase tracking-tight leading-none mt-1.5">
                    {gate.label}
                  </h2>

                  <p className="text-[11px] leading-snug opacity-85 mt-1.5 line-clamp-2 max-w-[140px]">
                    {gate.subtitle}
                  </p>

                  <span
                    className="mt-2.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider opacity-90 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>Step In</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </motion.div>
          );
        })}

        {/* Quiet Live Editorial Whisper Ribbon (updates smoothly on hover/focus) */}
        <div className="pointer-events-none absolute left-6 bottom-5 max-w-xs rounded-2xl border border-[#3F2D28] bg-[#160D0C]/90 px-4 py-3 backdrop-blur-sm">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF8FA3]">
            {activePreviewGate.numeral} — {activePreviewGate.label} · {activePreviewGate.teaserHeadline}
          </div>
          <p className="text-xs text-[#E6D8CE] leading-snug mt-1 line-clamp-2">
            {activePreviewGate.teaserBody}
          </p>
        </div>
      </div>

      {/* MOBILE / TABLET: Pouring Bottle Header + Organic Vertical Jam Stream */}
      <div
        key={`mobile-stage-${localReplay}`}
        className="lg:hidden relative rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_18%,rgba(215,25,47,0.22),rgba(22,13,12,0.98)_65%)] px-4 py-7 overflow-hidden"
      >
        <div className="flex flex-col items-center mb-4">
          <JamBottleIllustration isReplaying={localReplay} />
          <div
            aria-hidden="true"
            className="w-3 h-10 -mt-2 rounded-full bg-gradient-to-b from-[#FF3B53] to-[#D7192F]"
          />
        </div>

        <div className="relative space-y-5 max-w-md mx-auto">
          {/* Continuous Vertical Crimson Jam Thread */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-4 bottom-4 -translate-x-1/2 w-1 bg-gradient-to-b from-[#D7192F] via-[#FF8FA3]/60 to-[#D7192F] rounded-full"
          />

          {gates.map((gate, idx) => {
            const Icon = gate.icon;
            const isVisited = visitedGates.includes(gate.id);
            const alignRight = idx % 2 === 1;

            return (
              <motion.div
                key={gate.id}
                initial={{ opacity: 0, y: 18, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, delay: 0.15 + idx * 0.1 }}
                className={`relative z-10 flex items-center gap-3.5 ${
                  alignRight ? 'flex-row-reverse text-right' : 'flex-row text-left'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onEnterGate(gate.id)}
                  className={`shrink-0 w-[134px] h-[134px] rounded-full bg-gradient-to-br ${gate.dropletFill} border-[3px] border-[#1E1412] p-3 flex flex-col items-center justify-center text-center cursor-pointer shadow-[0_14px_28px_rgba(10,5,4,0.5)] relative active:scale-95 transition-transform`}
                >
                  {isVisited && (
                    <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#1F7A3A] text-[#FFF4E2] border-2 border-[#1E1412] flex items-center justify-center">
                      <Check className="w-3 h-3" aria-hidden="true" />
                    </span>
                  )}
                  <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase opacity-85">
                    <span>{gate.numeral}</span>
                    <Icon className="w-3 h-3" aria-hidden="true" />
                  </div>
                  <div className="font-display text-xl font-black uppercase leading-none mt-1">
                    {gate.label}
                  </div>
                  <span className="font-mono text-[9px] uppercase opacity-80 mt-1.5">
                    Tap to open
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onEnterGate(gate.id)}
                  className="flex-1 min-w-0 rounded-2xl border border-[#3F2D28] bg-[#160D0C]/90 px-4 py-3 cursor-pointer hover:border-[#FF8FA3] transition-colors"
                >
                  <div className="font-mono text-[10px] font-bold uppercase text-[#FF8FA3]">
                    {gate.subtitle}
                  </div>
                  <p className="text-xs text-[#FFF4E2] leading-snug mt-1 line-clamp-2">
                    {gate.teaserBody}
                  </p>
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
