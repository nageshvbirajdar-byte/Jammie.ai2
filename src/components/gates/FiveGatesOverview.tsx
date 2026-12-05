import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Eye,
  Flame,
  Radar,
  RotateCcw,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { soundFx } from '../../lib/soundFx.ts';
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
  dropletFill: string;
  isDarkSurface: boolean;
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
        animate={{ opacity: 1, y: -15, rotate: 24, x: 46 }}
        transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="w-16 h-6 rounded-t-xl rounded-b-md border-2 border-[#1E1412] bg-gradient-to-b from-[#FFF9F0] via-[#FFF4E2] to-[#E4D1B8] shadow-[3px_4px_0px_#D7192F,0_8px_18px_rgba(0,0,0,0.45)] relative overflow-hidden z-20"
      >
        <div className="absolute inset-x-0 top-0.5 h-1 bg-white/70" />
        <div className="absolute inset-x-0 bottom-0 h-2.5 bg-gradient-to-r from-[#B3122A] via-[#EA2840] to-[#B3122A]" />
      </motion.div>

      {/* Tilting Jammie Glass Bottle */}
      <div className="jammie-bottle-pour relative -mt-2">
        <svg
          viewBox="0 0 180 230"
          className="w-36 h-44 sm:w-44 sm:h-52 drop-shadow-[0_22px_32px_rgba(8,3,2,0.72)]"
        >
          <defs>
            <linearGradient id="jamJarGlass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,249,240,0.34)" />
              <stop offset="45%" stopColor="rgba(255,244,226,0.09)" />
              <stop offset="85%" stopColor="rgba(255,143,163,0.16)" />
              <stop offset="100%" stopColor="rgba(255,249,240,0.24)" />
            </linearGradient>
            <linearGradient id="jamLiquidInside" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#FF5268" />
              <stop offset="32%" stopColor="#D7192F" />
              <stop offset="74%" stopColor="#A60F22" />
              <stop offset="100%" stopColor="#690613" />
            </linearGradient>
            <radialGradient id="jamBubbleGlow" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFF9F0" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#FF8FA3" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#FF8FA3" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft Glass Base Shadow */}
          <ellipse cx="90" cy="218" rx="46" ry="7" fill="rgba(8,3,2,0.48)" />

          {/* Jar Neck & Mouth */}
          <rect
            x="56"
            y="14"
            width="68"
            height="26"
            rx="8"
            fill="#FFF4E2"
            fillOpacity="0.2"
            stroke="#FFF4E2"
            strokeOpacity="0.52"
            strokeWidth="2.5"
          />
          <ellipse cx="90" cy="18" rx="28" ry="6" fill="#B3122A" />
          <ellipse cx="86" cy="17.5" rx="16" ry="3" fill="#FF6B7D" fillOpacity="0.65" />

          {/* Main Jar Body */}
          <path
            d="M48 40 C34 46 28 60 28 78 L28 184 C28 204 42 216 62 216 L118 216 C138 216 152 204 152 184 L152 78 C152 60 146 46 132 40 Z"
            fill="url(#jamJarGlass)"
            stroke="#FFF4E2"
            strokeOpacity="0.58"
            strokeWidth="3"
          />

          {/* Thick Sloshing Strawberry Jam Fill */}
          <path
            d="M33 98 Q62 84 92 98 T147 92 L147 184 C147 200 135 211 118 211 L62 211 C45 211 33 200 33 184 Z"
            fill="url(#jamLiquidInside)"
          />

          {/* Glossy Jam Meniscus Rim Inside Jar */}
          <path
            d="M34 99 Q62 86 92 99 T146 93"
            fill="none"
            stroke="#FF9EB0"
            strokeOpacity="0.6"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Glossy Jam Bubbles & Berry Seeds Inside Jar */}
          <circle cx="48" cy="178" r="5" fill="url(#jamBubbleGlow)" />
          <circle cx="131" cy="172" r="4" fill="url(#jamBubbleGlow)" />
          <circle cx="110" cy="196" r="3.5" fill="url(#jamBubbleGlow)" />
          <ellipse cx="55" cy="189" rx="2.4" ry="1.5" transform="rotate(-22 55 189)" fill="#FFF4E2" fillOpacity="0.52" />
          <ellipse cx="123" cy="191" rx="2.6" ry="1.6" transform="rotate(18 123 191)" fill="#FFF4E2" fillOpacity="0.48" />
          <ellipse cx="77" cy="199" rx="2.2" ry="1.4" transform="rotate(-10 77 199)" fill="#FFF4E2" fillOpacity="0.42" />
          <ellipse cx="98" cy="184" rx="2" ry="1.3" transform="rotate(34 98 184)" fill="#FFF4E2" fillOpacity="0.4" />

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
          <circle cx="90" cy="121" r="10" fill="#D7192F" />
          <circle cx="87" cy="118" r="2.5" fill="#FF8FA3" fillOpacity="0.7" />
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

          {/* Left & Right Glass Specular Highlights */}
          <path
            d="M41 62 C36 78 36 114 36 150"
            fill="none"
            stroke="#FFF9F0"
            strokeOpacity="0.62"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M50 54 C48 64 47 76 47 86"
            fill="none"
            stroke="#FFF9F0"
            strokeOpacity="0.34"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="38" cy="166" r="2.6" fill="#FFF9F0" fillOpacity="0.62" />
          <path
            d="M141 70 C144 92 144 134 142 172"
            fill="none"
            stroke="#FF8FA3"
            strokeOpacity="0.28"
            strokeWidth="3"
            strokeLinecap="round"
          />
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
      dropletFill: 'from-[#FFF9F0] via-[#FFF4E2] to-[#E5D0B2] text-[#1E1412]',
      isDarkSurface: false,
    },
    {
      id: 2,
      numeral: '02',
      label: 'The Rivals',
      subtitle: 'Who steals attention',
      teaserHeadline: `${reveals.competitors.length} Rivals Discovered`,
      teaserBody:
        reveals.competitors.length > 0
          ? reveals.competitors
              .slice(0, 3)
              .map((c) => c.name)
              .join(' · ')
          : 'Inspect direct, indirect & status-quo competitors.',
      icon: Compass,
      desktopPos: { left: '84%', top: '20%' },
      delaySec: 0.54,
      floatClass: 'jammie-float-b',
      dropletFill: 'from-[#3A2521] via-[#281B18] to-[#130A09] text-[#FFF4E2]',
      isDarkSurface: true,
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
      dropletFill: 'from-[#3A2521] via-[#281B18] to-[#130A09] text-[#FFF4E2]',
      isDarkSurface: true,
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
      dropletFill: 'from-[#FF435B] via-[#D7192F] to-[#8C0B1C] text-[#FFF4E2]',
      isDarkSurface: true,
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
      dropletFill: 'from-[#FFF9F0] via-[#FFF4E2] to-[#E5D0B2] text-[#1E1412]',
      isDarkSurface: false,
    },
  ];

  // Subtle bottle-open + staggered spill audio cues when sound is enabled
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timers: number[] = [];
    timers.push(
      window.setTimeout(() => {
        soundFx.playBottleOpen();
      }, 140)
    );
    gates.forEach((g, idx) => {
      timers.push(
        window.setTimeout(() => {
          soundFx.playSpillAppear(idx);
        }, Math.round(g.delaySec * 1000))
      );
    });

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localReplay]);

  const activePreviewGate =
    gates.find((g) => g.id === hoveredGate) ?? gates[3] ?? gates[0];

  const handleSelectSpill = (id: RevealGateNumber) => {
    soundFx.playSpillSelect();
    onEnterGate(id);
  };

  return (
    <div className="space-y-5">
      {/* Calm, Focused Spill Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-[#3F2D28]">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#FF8FA3]">
              {profile.businessName || 'Your Business'} · Five Spills
            </span>
            {teaser && (
              <EvidenceBadge
                tag={teaser.tag}
                confidence={teaser.confidence}
                compact
              />
            )}
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#FFF4E2] leading-[0.92]">
            Let the insights spill out.
          </h1>
          <p className="text-sm sm:text-base text-[#D9C9BC] leading-relaxed">
            {teaser?.teaserHeadline ||
              'Pick any spilled jam droplet to step inside that lens.'}
          </p>
        </div>

        {/* Quiet inline exploration dots */}
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#3F2D28] bg-[#160D0C] self-start sm:self-end shrink-0"
          aria-label={`${visitedGates.length} of 5 insights explored`}
        >
          <div className="flex items-center gap-1.5">
            {gates.map((g) => {
              const explored = visitedGates.includes(g.id);
              return (
                <span
                  key={g.id}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    explored
                      ? 'bg-[#D7192F] ring-2 ring-[#FFF4E2]/70'
                      : 'bg-[#3F2D28]'
                  }`}
                />
              );
            })}
          </div>
          <span className="font-mono text-[11px] font-bold text-[#F5A54A] tabular-nums whitespace-nowrap">
            {visitedGates.length}/5 explored
          </span>
        </div>
      </div>

      {/* DESKTOP: Art-Directed Interactive Jam Bottle Spill Canvas */}
      <div
        key={`stage-${localReplay}`}
        className="hidden lg:block relative w-full h-[650px] rounded-[2.4rem] border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_42%,rgba(215,25,47,0.24),rgba(20,11,10,0.98)_72%)] overflow-hidden shadow-[0_28px_70px_rgba(8,4,3,0.65)]"
      >
        {/* Subtle Warm Studio Texture Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-10 rounded-full border border-dashed border-[#FFF4E2]/10"
        />

        {/* Quiet Replay Spill trigger tucked unobtrusively into stage corner */}
        <button
          type="button"
          onMouseEnter={() => soundFx.playHover()}
          onClick={() => setLocalReplay((n) => n + 1)}
          aria-label="Replay jam spill animation"
          className="absolute right-5 top-5 z-30 px-3 py-1.5 rounded-xl border border-[#3F2D28] bg-[#160D0C]/80 hover:border-[#FF8FA3] text-[11px] font-mono font-bold text-[#D9C9BC] hover:text-[#FFF4E2] inline-flex items-center gap-1.5 cursor-pointer transition-colors backdrop-blur-sm"
        >
          <RotateCcw className="w-3 h-3 text-[#FF8FA3]" aria-hidden="true" />
          <span>Replay</span>
        </button>

        {/* Continuous Crimson Jam Stream + Glossy Pool + Branching Pointer Ribbons */}
        <svg
          viewBox="0 0 1000 650"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="crimsonSpillGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF5268" />
              <stop offset="48%" stopColor="#D7192F" />
              <stop offset="100%" stopColor="#800717" />
            </linearGradient>
            <radialGradient id="jamPoolRadial" cx="46%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#FF4B62" />
              <stop offset="52%" stopColor="#D7192F" />
              <stop offset="86%" stopColor="#990B1C" />
              <stop offset="100%" stopColor="#650511" />
            </radialGradient>
            <filter id="jamSoftShadow" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#080302" floodOpacity="0.6" />
            </filter>
          </defs>

          {/* Soft Ground Contact Shadow Beneath Jam Pool */}
          <ellipse
            cx="502"
            cy="360"
            rx="126"
            ry="38"
            fill="rgba(6, 2, 2, 0.55)"
            className="jammie-pool-settle"
          />

          {/* Thick Glossy Jam Pool Beneath Jar with Liquid Settling */}
          <g className="jammie-pool-settle">
            <ellipse
              cx="500"
              cy="352"
              rx="120"
              ry="35"
              fill="url(#jamPoolRadial)"
              stroke="#5A040F"
              strokeWidth="2"
            />
            {/* Expanding Settling Ripple Ring */}
            <ellipse
              cx="500"
              cy="352"
              rx="116"
              ry="32"
              fill="none"
              stroke="#FF8FA3"
              strokeOpacity="0.32"
              strokeWidth="1.5"
            />
            {/* Glossy Liquid Reflections on Pool */}
            <ellipse
              cx="470"
              cy="344"
              rx="48"
              ry="10"
              fill="#FFF9F0"
              fillOpacity="0.26"
            />
            <ellipse
              cx="536"
              cy="360"
              rx="22"
              ry="5"
              fill="#FF8FA3"
              fillOpacity="0.24"
            />
            {/* Tiny Bubbles & Berry Seeds inside Jam Pool */}
            <circle cx="445" cy="356" r="3.2" fill="#FFF9F0" fillOpacity="0.38" />
            <circle cx="552" cy="348" r="2.6" fill="#FFF9F0" fillOpacity="0.34" />
            <ellipse cx="488" cy="364" rx="2.4" ry="1.4" transform="rotate(-14 488 364)" fill="#FFF4E2" fillOpacity="0.48" />
            <ellipse cx="524" cy="341" rx="2.2" ry="1.3" transform="rotate(20 524 341)" fill="#FFF4E2" fillOpacity="0.44" />
          </g>

          {/* Main Thick Pour Ribbon from Tilted Mouth into Pool */}
          <path
            d="M 426 226 C 406 270, 444 328, 496 346"
            fill="none"
            stroke="#54040E"
            strokeOpacity="0.45"
            strokeWidth="28"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 426 226 C 406 270, 444 328, 496 346"
            fill="none"
            stroke="url(#crimsonSpillGrad)"
            strokeWidth="22"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 427 228 C 411 268, 446 322, 490 340"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.52"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />

          {/* Thick Dimensional Curved Jam Branches out to the 5 Droplets */}
          {[
            { d: 'M 420 344 C 320 320, 260 218, 165 135', hi: '#FF8FA3' },
            { d: 'M 580 344 C 680 320, 740 218, 835 135', hi: '#FF8FA3' },
            { d: 'M 412 362 C 308 390, 240 426, 155 466', hi: '#FF8FA3' },
            { d: 'M 500 374 C 500 420, 500 472, 500 520', hi: '#FFF4E2' },
            { d: 'M 588 362 C 692 390, 760 426, 845 466', hi: '#FF8FA3' },
          ].map((branch, idx) => (
            <g key={idx} filter="url(#jamSoftShadow)">
              <path
                d={branch.d}
                fill="none"
                stroke="#D7192F"
                strokeWidth="6.5"
                strokeLinecap="round"
                className="jammie-stream-draw"
              />
              <path
                d={branch.d}
                fill="none"
                stroke={branch.hi}
                strokeOpacity="0.42"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="jammie-stream-draw"
              />
            </g>
          ))}
        </svg>

        {/* Centerpiece Jam Bottle */}
        <div className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <JamBottleIllustration isReplaying={localReplay} />
        </div>

        {/* 5 Tactile, Dimensional Glossy Jam Droplet Spills */}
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
                {/* Subtle Expanding Liquid Ripple Feedback on Hover */}
                {isHovered && (
                  <span
                    aria-hidden="true"
                    className="jammie-droplet-ripple pointer-events-none absolute -inset-2 rounded-full border-2 border-[#FF8FA3]/70"
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleSelectSpill(gate.id)}
                  onMouseEnter={() => {
                    setHoveredGate(gate.id);
                    soundFx.playHover();
                  }}
                  onMouseLeave={() => setHoveredGate(null)}
                  onFocus={() => setHoveredGate(gate.id)}
                  aria-label={`${gate.numeral} — ${gate.label}: ${gate.subtitle}`}
                  className={`group relative w-[186px] h-[186px] rounded-full bg-gradient-to-br ${gate.dropletFill} border-[3px] border-[#1E1412] p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF8FA3] ${
                    isHovered
                      ? 'scale-110 -translate-y-1 shadow-[0_26px_52px_rgba(215,25,47,0.52),inset_0_3px_10px_rgba(255,255,255,0.34),inset_0_-8px_16px_rgba(12,5,4,0.38)]'
                      : 'shadow-[0_20px_38px_rgba(8,3,2,0.62),inset_0_3px_8px_rgba(255,255,255,0.24),inset_0_-8px_16px_rgba(12,5,4,0.32)]'
                  }`}
                >
                  {/* Top-Left Specular Droplet Gloss + Secondary Catchlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 left-7 w-11 h-3.5 rounded-full bg-white/35 -rotate-24 blur-[0.5px]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-7 left-5 w-2.5 h-2 rounded-full bg-white/40"
                  />

                  {/* Subtle Berry Seeds / Micro-Bubbles on Dark & Jam Droplets */}
                  {gate.isDarkSurface && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-5 right-7 w-1.5 h-1 rounded-full bg-[#FFF4E2]/35 rotate-12"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-8 left-7 w-1.5 h-1.5 rounded-full bg-[#FF8FA3]/30"
                      />
                    </>
                  )}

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

                  <span className="mt-2.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider opacity-90 group-hover:translate-x-0.5 transition-transform">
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
            {activePreviewGate.numeral} — {activePreviewGate.label} ·{' '}
            {activePreviewGate.teaserHeadline}
          </div>
          <p className="text-xs text-[#E6D8CE] leading-snug mt-1 line-clamp-2">
            {activePreviewGate.teaserBody}
          </p>
        </div>
      </div>

      {/* MOBILE / TABLET: Pouring Bottle Header + Organic Vertical Jam Stream */}
      <div
        key={`mobile-stage-${localReplay}`}
        className="lg:hidden relative rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_18%,rgba(215,25,47,0.24),rgba(20,11,10,0.98)_65%)] px-4 py-7 overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setLocalReplay((n) => n + 1)}
          aria-label="Replay jam spill animation"
          className="absolute right-3.5 top-3.5 z-20 px-2.5 py-1.5 rounded-xl border border-[#3F2D28] bg-[#160D0C]/85 text-[11px] font-mono font-bold text-[#D9C9BC] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3 text-[#FF8FA3]" aria-hidden="true" />
          <span>Replay</span>
        </button>

        <div className="flex flex-col items-center mb-4">
          <JamBottleIllustration isReplaying={localReplay} />
          <div
            aria-hidden="true"
            className="w-3.5 h-10 -mt-2 rounded-full bg-gradient-to-b from-[#FF5268] via-[#D7192F] to-[#8C0B1C] shadow-[0_6px_14px_rgba(215,25,47,0.45)]"
          />
        </div>

        <div className="relative space-y-5 max-w-md mx-auto">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-4 bottom-4 -translate-x-1/2 w-1.5 bg-gradient-to-b from-[#D7192F] via-[#FF8FA3]/65 to-[#D7192F] rounded-full"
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
                  alignRight
                    ? 'flex-row-reverse text-right'
                    : 'flex-row text-left'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectSpill(gate.id)}
                  className={`shrink-0 w-[134px] h-[134px] rounded-full bg-gradient-to-br ${gate.dropletFill} border-[3px] border-[#1E1412] p-3 flex flex-col items-center justify-center text-center cursor-pointer shadow-[0_16px_30px_rgba(8,3,2,0.58),inset_0_3px_8px_rgba(255,255,255,0.24)] relative active:scale-95 transition-transform`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2.5 left-5 w-7 h-2.5 rounded-full bg-white/32 -rotate-24"
                  />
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
                  onClick={() => handleSelectSpill(gate.id)}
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

      {/* Subtle Contextual Secondary Links (appear quietly after exploring or at bottom) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#BBA99C]">
        <span>
          {visitedGates.length >= 5
            ? 'All five spills explored — ready to turn this into your 30-day roadmap.'
            : 'Click any droplet to inspect outside-in findings.'}
        </span>
        <div className="flex items-center gap-4 font-mono">
          <button
            type="button"
            onClick={onOpenPlan}
            className="hover:text-[#FFF4E2] underline underline-offset-4 cursor-pointer"
          >
            30-Day Plan
          </button>
          <button
            type="button"
            onClick={onOpenCard}
            className="hover:text-[#FFF4E2] underline underline-offset-4 cursor-pointer"
          >
            Reality Card
          </button>
        </div>
      </div>
    </div>
  );
}
