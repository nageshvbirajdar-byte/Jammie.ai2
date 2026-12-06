import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { soundFx } from '../../lib/soundFx.ts';
import type { RevealGateNumber } from '../../types/jammie.ts';

interface FiveGatesOverviewProps {
  visitedGates: RevealGateNumber[];
  spillReplayKey?: number;
  onEnterGate: (gate: RevealGateNumber) => void;
  onOpenPlan: () => void;
  onOpenCard: () => void;
}

interface ToastPortalDefinition {
  id: RevealGateNumber;
  label: string;
  teaser: string;
  insightQuestion: string;
  desktopPos: { left: string; top: string };
  baseTiltDeg: number;
  delaySec: number;
}

const TOAST_PORTALS: ToastPortalDefinition[] = [
  {
    id: 1,
    label: 'THE MIRROR',
    teaser: 'Positioning & brand perception',
    insightQuestion: 'Does your public story match what you mean to offer?',
    desktopPos: { left: '14%', top: '31%' },
    baseTiltDeg: -7,
    delaySec: 0.28,
  },
  {
    id: 2,
    label: 'THE RIVALS',
    teaser: 'Alternatives & competitor gaps',
    insightQuestion: 'What are people choosing instead of you?',
    desktopPos: { left: '23%', top: '74%' },
    baseTiltDeg: -4,
    delaySec: 0.38,
  },
  {
    id: 3,
    label: 'THE MARKET',
    teaser: 'Size, trends & where demand moves',
    insightQuestion: 'How big is the opportunity — and where is it moving?',
    desktopPos: { left: '50%', top: '81%' },
    baseTiltDeg: 1,
    delaySec: 0.48,
  },
  {
    id: 4,
    label: 'THE COLLAB',
    teaser: 'Partnerships that speed up growth',
    insightQuestion: 'Who could help you grow faster?',
    desktopPos: { left: '77%', top: '74%' },
    baseTiltDeg: 5,
    delaySec: 0.58,
  },
  {
    id: 5,
    label: 'THE BRAND MOVE',
    teaser: 'Identity, tagline & campaign angle',
    insightQuestion: 'What should people remember about you?',
    desktopPos: { left: '86%', top: '31%' },
    baseTiltDeg: 8,
    delaySec: 0.68,
  },
];

function CenterJamJar({ replayKey }: { replayKey: number }) {
  return (
    <div
      key={`jar-${replayKey}`}
      className="relative flex flex-col items-center justify-center select-none"
      aria-hidden="true"
    >
      {/* Popped Cream & Strawberry Lid Resting Beside the Jar */}
      <motion.div
        initial={{ opacity: 0, y: 12, rotate: 0, x: 0 }}
        animate={{ opacity: 1, y: -12, rotate: 22, x: 52 }}
        transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="w-16 h-6 rounded-t-xl rounded-b-md border-2 border-[#1E1412] bg-gradient-to-b from-[#FFFDF8] via-[#FFF4E2] to-[#E2CEB2] shadow-[3px_4px_0px_#D7192F,0_10px_20px_rgba(0,0,0,0.45)] relative overflow-hidden z-20"
      >
        <div className="absolute inset-x-0 top-0.5 h-1 bg-white/80" />
        <div className="absolute inset-x-0 bottom-0 h-2.5 bg-gradient-to-r from-[#B3122A] via-[#EA2840] to-[#B3122A]" />
      </motion.div>

      {/* Tilted Illustrated 3D Glass Jam Jar */}
      <div className="jammie-bottle-pour relative -mt-2">
        <svg
          viewBox="0 0 200 245"
          className="w-40 h-48 sm:w-44 sm:h-52 drop-shadow-[0_24px_34px_rgba(6,2,2,0.75)]"
        >
          <defs>
            <linearGradient id="tableJarGlass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,252,245,0.42)" />
              <stop offset="44%" stopColor="rgba(255,244,226,0.10)" />
              <stop offset="84%" stopColor="rgba(255,143,163,0.18)" />
              <stop offset="100%" stopColor="rgba(255,249,240,0.28)" />
            </linearGradient>
            <linearGradient id="tableJarJam" x1="12%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stopColor="#FF5A6E" />
              <stop offset="30%" stopColor="#D7192F" />
              <stop offset="72%" stopColor="#A30D20" />
              <stop offset="100%" stopColor="#630511" />
            </linearGradient>
            <radialGradient id="tableJarChunk" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FF8FA3" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#9A091B" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#5C030E" stopOpacity="0.95" />
            </radialGradient>
            <radialGradient id="tableJarBubble" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#FF8FA3" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#FF8FA3" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Table Contact Shadow & Subtle Crimson Glass Reflection */}
          <ellipse cx="100" cy="230" rx="56" ry="9" fill="rgba(6,2,2,0.62)" />
          <ellipse cx="96" cy="227" rx="34" ry="5" fill="rgba(215,25,47,0.28)" />

          {/* Glass Screw Neck */}
          <rect
            x="62"
            y="14"
            width="76"
            height="28"
            rx="9"
            fill="#FFF4E2"
            fillOpacity="0.22"
            stroke="#FFF4E2"
            strokeOpacity="0.58"
            strokeWidth="2.5"
          />
          <path
            d="M62 24 H138 M64 33 H136"
            stroke="#FFF4E2"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <ellipse cx="100" cy="18" rx="31" ry="6.5" fill="#B3122A" />
          <ellipse cx="95" cy="17.5" rx="18" ry="3" fill="#FF7385" fillOpacity="0.7" />

          {/* Jar Faceted Silhouette */}
          <path
            d="M52 42 C36 49 28 65 28 84 L28 194 C28 214 44 226 66 226 L134 226 C156 226 172 214 172 194 L172 84 C172 65 164 49 148 42 Z"
            fill="url(#tableJarGlass)"
            stroke="#FFF4E2"
            strokeOpacity="0.62"
            strokeWidth="3"
          />

          {/* Thick Translucent Strawberry Jam Fill */}
          <path
            d="M34 94 Q68 80 102 96 T166 88 L166 194 C166 210 152 220 134 220 L66 220 C48 220 34 210 34 194 Z"
            fill="url(#tableJarJam)"
          />

          {/* Fruit Texture & Jam Chunks */}
          <ellipse cx="62" cy="184" rx="14" ry="9" transform="rotate(-14 62 184)" fill="url(#tableJarChunk)" />
          <ellipse cx="136" cy="174" rx="12" ry="8" transform="rotate(18 136 174)" fill="url(#tableJarChunk)" />
          <ellipse cx="104" cy="204" rx="16" ry="7" fill="url(#tableJarChunk)" />
          <ellipse cx="52" cy="126" rx="9" ry="6" transform="rotate(12 52 126)" fill="url(#tableJarChunk)" />

          {/* Glossy Liquid Meniscus Rim */}
          <path
            d="M35 95 Q68 82 102 97 T165 89"
            fill="none"
            stroke="#FFA3B3"
            strokeOpacity="0.7"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Trapped Bubbles & Tiny Berry Seeds */}
          <circle cx="52" cy="196" r="5.5" fill="url(#tableJarBubble)" />
          <circle cx="144" cy="196" r="4.5" fill="url(#tableJarBubble)" />
          <circle cx="148" cy="120" r="3.5" fill="url(#tableJarBubble)" />
          <ellipse cx="78" cy="208" rx="2.4" ry="1.4" transform="rotate(-18 78 208)" fill="#FFF4E2" fillOpacity="0.55" />
          <ellipse cx="122" cy="202" rx="2.6" ry="1.5" transform="rotate(24 122 202)" fill="#FFF4E2" fillOpacity="0.52" />
          <ellipse cx="90" cy="190" rx="2.1" ry="1.3" transform="rotate(-8 90 190)" fill="#FFF4E2" fillOpacity="0.46" />
          <ellipse cx="150" cy="150" rx="2.2" ry="1.3" transform="rotate(32 150 150)" fill="#FFF4E2" fillOpacity="0.45" />

          {/* Tactile Cream Label with Original Jammie Marks */}
          <rect
            x="44"
            y="102"
            width="112"
            height="78"
            rx="15"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.2"
          />
          <rect
            x="51"
            y="109"
            width="98"
            height="64"
            rx="11"
            fill="none"
            stroke="#D7192F"
            strokeWidth="1.6"
            strokeDasharray="3.5 3"
          />
          {/* Small Strawberry Crest */}
          <path
            d="M100 116 C106 116 111 121 109 127 C107 132 103 135 100 135 C97 135 93 132 91 127 C89 121 94 116 100 116 Z"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="1.4"
          />
          <path
            d="M95 117 Q100 110 105 117"
            fill="none"
            stroke="#1F7A3A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="97" cy="123" r="1.2" fill="#FFF4E2" />
          <circle cx="103" cy="126" r="1.2" fill="#FFF4E2" />
          <text
            x="100"
            y="156"
            textAnchor="middle"
            fontSize="20"
            fontWeight="900"
            fontFamily="Sofia Sans Extra Condensed, sans-serif"
            fill="#1E1412"
            letterSpacing="0.06em"
          >
            JAMMIE
          </text>
          <text
            x="100"
            y="167"
            textAnchor="middle"
            fontSize="7"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            fill="#D7192F"
            letterSpacing="0.14em"
          >
            FIVE SPILLS
          </text>

          {/* Left & Shoulder Specular Glass Highlights */}
          <path
            d="M42 64 C37 82 37 122 37 166"
            fill="none"
            stroke="#FFFDF8"
            strokeOpacity="0.68"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M52 56 C50 67 49 79 49 90"
            fill="none"
            stroke="#FFFDF8"
            strokeOpacity="0.38"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="40" cy="182" r="2.8" fill="#FFFDF8" fillOpacity="0.66" />
          <path
            d="M159 72 C162 96 162 142 160 182"
            fill="none"
            stroke="#FF8FA3"
            strokeOpacity="0.32"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

function ToastSliceArtwork({
  id,
  isHovered,
  isClicked,
  isVisited,
  sizeClass = 'w-[186px] h-[176px]',
}: {
  id: RevealGateNumber;
  isHovered: boolean;
  isClicked: boolean;
  isVisited: boolean;
  sizeClass?: string;
}) {
  // Unique artisan bread shape, crust tone, and crumb texture per slice
  const palette = {
    1: {
      crustDark: '#874D19',
      crustEdge: '#B97834',
      crumbLight: '#FFF4DF',
      crumbWarm: '#F4DCB6',
      jamTop: '#FF6B7E',
      jamMid: '#D7192F',
      jamDeep: '#8E0A1C',
      breadPath:
        'M34 52 C26 24 58 14 96 15 C134 14 166 25 158 54 C162 84 160 120 156 142 C153 154 140 160 122 160 L68 160 C50 160 36 154 34 141 C31 118 30 82 34 52 Z',
    },
    2: {
      crustDark: '#4E260A',
      crustEdge: '#7C4218',
      crumbLight: '#E5BD87',
      crumbWarm: '#C9985E',
      jamTop: '#FF4F66',
      jamMid: '#C91228',
      jamDeep: '#760613',
      breadPath:
        'M30 56 C22 28 54 13 94 17 C132 12 168 29 160 58 C166 88 159 123 154 144 C150 156 135 161 116 159 L72 161 C52 161 38 155 35 142 C30 119 27 86 30 56 Z',
    },
    3: {
      crustDark: '#8E511B',
      crustEdge: '#C78336',
      crumbLight: '#FCE4BC',
      crumbWarm: '#EFC98E',
      jamTop: '#FF6377',
      jamMid: '#D7192F',
      jamDeep: '#890A19',
      breadPath:
        'M28 66 C24 30 58 16 95 16 C134 16 168 32 163 68 C166 102 158 134 148 150 C138 160 116 162 95 162 C74 162 52 160 42 150 C31 134 25 102 28 66 Z',
    },
    4: {
      crustDark: '#723A12',
      crustEdge: '#A96224',
      crumbLight: '#F9DFBA',
      crumbWarm: '#E5BE8B',
      jamTop: '#D7192F',
      jamMid: '#9B0A1B',
      jamDeep: '#56030D',
      breadPath:
        'M36 48 C30 22 64 13 100 18 C136 15 167 28 160 56 C164 88 158 122 152 145 C147 157 132 161 114 160 L66 159 C48 159 35 150 32 138 C28 114 31 76 36 48 Z',
    },
    5: {
      crustDark: '#92561B',
      crustEdge: '#CB893A',
      crumbLight: '#FFF9EC',
      crumbWarm: '#F5E1BE',
      jamTop: '#FF5D72',
      jamMid: '#D7192F',
      jamDeep: '#8C0B1C',
      breadPath:
        'M32 46 C30 22 52 16 95 16 C138 16 160 22 158 46 L159 138 C159 152 146 160 128 160 L62 160 C44 160 31 152 31 138 Z',
    },
  }[id];

  const gradPrefix = `toast-${id}`;

  return (
    <svg
      viewBox="0 0 190 180"
      className={`${sizeClass} overflow-visible select-none`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gradPrefix}-crumb`} x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={palette.crumbLight} />
          <stop offset="100%" stopColor={palette.crumbWarm} />
        </linearGradient>
        <radialGradient id={`${gradPrefix}-jam`} cx="36%" cy="30%" r="68%">
          <stop offset="0%" stopColor={palette.jamTop} />
          <stop offset="48%" stopColor={palette.jamMid} />
          <stop offset="100%" stopColor={palette.jamDeep} />
        </radialGradient>
        <linearGradient id={`${gradPrefix}-mirror-glint`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.82" />
          <stop offset="45%" stopColor="#FFE1E7" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FF8FA3" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Soft Table Shadow + Red Jam Glow */}
      <ellipse
        cx="97"
        cy="163"
        rx={isHovered ? 64 : 58}
        ry={isHovered ? 13 : 11}
        fill="rgba(5, 2, 2, 0.62)"
        className="transition-all duration-200"
      />
      <ellipse
        cx="95"
        cy="161"
        rx="42"
        ry="7"
        fill="rgba(215, 25, 47, 0.2)"
      />

      {/* 3D Extruded Crust Depth Layer */}
      <g transform="translate(0, 9)">
        <path
          d={palette.breadPath}
          fill={palette.crustDark}
          stroke="#1E1412"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Main Toasted Crust Rim */}
      <path
        d={palette.breadPath}
        fill={palette.crustEdge}
        stroke="#1E1412"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Inner Crumb Face */}
      <g transform="translate(9.5, 9.5) scale(0.9)">
        <path
          d={palette.breadPath}
          fill={`url(#${gradPrefix}-crumb)`}
          stroke={palette.crustDark}
          strokeOpacity="0.25"
          strokeWidth="1.8"
        />
      </g>

      {/* Natural Crumb Pores & Loose Breadcrumbs */}
      <circle cx="52" cy="48" r="2.2" fill={palette.crustDark} fillOpacity="0.18" />
      <circle cx="136" cy="44" r="2.6" fill={palette.crustDark} fillOpacity="0.16" />
      <circle cx="48" cy="128" r="2" fill={palette.crustDark} fillOpacity="0.2" />
      <circle cx="138" cy="134" r="2.4" fill={palette.crustDark} fillOpacity="0.17" />
      <circle cx="34" cy="158" r="2.3" fill={palette.crustEdge} />
      <circle cx="154" cy="156" r="1.8" fill={palette.crustEdge} />
      <circle cx="145" cy="162" r="1.4" fill={palette.crumbWarm} />

      {/* Subtle Glossy Jam Shine Pulse When Unexplored */}
      {!isVisited && !isHovered && (
        <ellipse
          cx="95"
          cy="90"
          rx="42"
          ry="34"
          fill="rgba(255, 110, 128, 0.14)"
          className="jammie-toast-shine"
        />
      )}

      {/* Expanding Jam Surface Ripple on Hover or Click */}
      {(isHovered || isClicked) && (
        <circle
          cx="95"
          cy="91"
          r="46"
          fill="none"
          stroke="#FF8FA3"
          strokeOpacity="0.78"
          strokeWidth="2.5"
          className="jammie-droplet-ripple"
          style={{ transformOrigin: '95px 91px' }}
        />
      )}

      {/* === SLICE-SPECIFIC JAM SPREAD & EMBLEM === */}

      {/* 01 — THE MIRROR: Smooth silver-red reflective jam with mirror glint + small eye */}
      {id === 1 && (
        <g>
          <path
            d="M52 72 C48 48 74 41 102 45 C132 48 143 68 138 94 C135 118 118 136 92 135 C65 134 55 110 52 72 Z"
            fill={`url(#${gradPrefix}-jam)`}
            stroke="#59040F"
            strokeWidth="2.2"
          />
          {/* Silver-red mirror glint */}
          <path
            d="M64 62 C78 52 108 52 122 65 C106 72 80 76 62 72 Z"
            fill={`url(#${gradPrefix}-mirror-glint)`}
          />
          <path
            d="M66 108 C80 120 106 122 120 112"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.48"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Small Eye Emblem */}
          <g transform="translate(95, 92)">
            <path
              d="M-15 0 C-9 -9 9 -9 15 0 C9 9 -9 9 -15 0 Z"
              fill="#FFF4E2"
              fillOpacity="0.92"
              stroke="#1E1412"
              strokeWidth="1.8"
            />
            <circle cx="0" cy="0" r="4.8" fill="#1E1412" />
            <circle cx="1.6" cy="-1.6" r="1.5" fill="#FFFDF8" />
          </g>
        </g>
      )}

      {/* 02 — THE RIVALS: Split red jam spread with two opposing shapes + rival arena emblem */}
      {id === 2 && (
        <g>
          {/* Left Rival Blob */}
          <path
            d="M46 66 C45 48 68 42 84 54 C93 62 91 104 82 122 C66 135 45 122 46 94 Z"
            fill={`url(#${gradPrefix}-jam)`}
            stroke="#4B030C"
            strokeWidth="2"
          />
          <path
            d="M55 62 C61 54 72 55 77 62"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.58"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Right Rival Blob */}
          <path
            d="M144 64 C146 46 122 42 106 56 C98 66 99 108 108 124 C124 136 146 120 144 92 Z"
            fill={`url(#${gradPrefix}-jam)`}
            stroke="#4B030C"
            strokeWidth="2"
          />
          <path
            d="M115 62 C121 55 131 56 135 64"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.55"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Subtle Rival / Chess Crown Symbol in Split Gap */}
          <g transform="translate(95, 90)">
            <circle cx="0" cy="0" r="11" fill="#FFF4E2" stroke="#1E1412" strokeWidth="2" />
            <path
              d="M-5.5 4 L-6 -3 L-2 0.5 L0 -4.5 L2 0.5 L6 -3 L5.5 4 Z"
              fill="#D7192F"
              stroke="#1E1412"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {/* 03 — THE MARKET: Expanding jam ripples & rising demand curve mark */}
      {id === 3 && (
        <g>
          <path
            d="M48 88 C46 58 72 44 100 46 C129 48 144 68 140 96 C136 122 114 137 88 134 C62 131 50 112 48 88 Z"
            fill={`url(#${gradPrefix}-jam)`}
            stroke="#59040F"
            strokeWidth="2"
          />
          <circle cx="95" cy="92" r="31" fill="none" stroke="#FFF4E2" strokeOpacity="0.28" strokeWidth="1.6" />
          <circle cx="95" cy="92" r="20" fill="none" stroke="#FFF4E2" strokeOpacity="0.45" strokeWidth="1.8" />
          {/* Rising Demand Wave Mark */}
          <g transform="translate(95, 92)">
            <circle cx="0" cy="0" r="12" fill="#FFF4E2" stroke="#1E1412" strokeWidth="1.8" />
            <path
              d="M-6 4 L-1.5 -1 L2 1.5 L6.5 -4.5 M3.5 -4.5 H6.5 V-1.5"
              fill="none"
              stroke="#D7192F"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {/* 04 — THE COLLAB: Two complementary jam spreads meeting at a shared bundle mark */}
      {id === 4 && (
        <g>
          <path
            d="M46 82 C44 58 64 46 84 54 C96 60 100 84 94 110 C86 128 62 132 50 116 C44 106 47 92 46 82 Z"
            fill={`url(#${gradPrefix}-jam)`}
            stroke="#3C0209"
            strokeWidth="2"
          />
          <path
            d="M92 64 C106 48 134 52 140 76 C146 102 132 128 108 128 C94 128 84 114 86 94 C87 80 86 70 92 64 Z"
            fill="#F5A54A"
            fillOpacity="0.92"
            stroke="#1E1412"
            strokeWidth="2"
          />
          <path
            d="M58 64 C66 56 76 56 82 62"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.58"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Shared Interlocking Collab Ring Mark */}
          <g transform="translate(95, 92)">
            <circle cx="-5.5" cy="0" r="7.5" fill="#FFF4E2" fillOpacity="0.94" stroke="#1E1412" strokeWidth="1.8" />
            <circle cx="5.5" cy="0" r="7.5" fill="#FFF4E2" fillOpacity="0.94" stroke="#1E1412" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="2.8" fill="#D7192F" />
          </g>
        </g>
      )}

      {/* 05 — THE BRAND MOVE: Curling jam ribbon + crisp brand crest stamp */}
      {id === 5 && (
        <g>
          <path
            d="M52 126 C46 98 86 96 90 74 C94 52 130 56 152 78"
            fill="none"
            stroke="#4F040E"
            strokeWidth="27"
            strokeLinecap="round"
          />
          <path
            d="M52 126 C46 98 86 96 90 74 C94 52 130 56 152 78"
            fill="none"
            stroke={`url(#${gradPrefix}-jam)`}
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M52 122 C48 100 84 96 90 72 C95 54 126 57 146 74"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.52"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Brand Stamp Crest */}
          <g transform="translate(96, 86)">
            <rect x="-15" y="-12" width="30" height="24" rx="7" fill="#FFF4E2" stroke="#1E1412" strokeWidth="2.2" />
            <path d="M0 -6 L2.2 -1.2 L7.5 -0.5 L3.6 3.1 L4.6 8.2 L0 5.6 L-4.6 8.2 L-3.6 3.1 L-7.5 -0.5 L-2.2 -1.2 Z" fill="#D7192F" />
          </g>
        </g>
      )}

      {/* Completed Bite-Mark & Cream Check Seal */}
      {isVisited && (
        <g transform="translate(146, 26)">
          <circle cx="0" cy="0" r="15" fill="#FFF4E2" stroke="#1E1412" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="11.5" fill="#1F7A3A" />
        </g>
      )}
    </svg>
  );
}

export function FiveGatesOverview({
  visitedGates,
  spillReplayKey = 0,
  onEnterGate,
  onOpenPlan,
  onOpenCard,
}: FiveGatesOverviewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hoveredGate, setHoveredGate] = useState<RevealGateNumber | null>(null);
  const [clickedGate, setClickedGate] = useState<RevealGateNumber | null>(null);
  const [localReplay, setLocalReplay] = useState(0);
  const clickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalReplay((n) => n + 1);
  }, [spillReplayKey]);

  useEffect(() => {
    return () => {
      if (clickTimerRef.current) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  const allCompleted = visitedGates.length >= 5;

  const handleSelectToast = (id: RevealGateNumber) => {
    if (clickedGate) return;
    setClickedGate(id);
    soundFx.playSpillSelect();

    const delayMs = prefersReducedMotion ? 40 : 240;
    clickTimerRef.current = window.setTimeout(() => {
      setClickedGate(null);
      onEnterGate(id);
    }, delayMs);
  };

  return (
    <div className="space-y-5">
      {/* Single Calm Instruction Above the Breakfast Table */}
      <div className="text-center pt-1 pb-1">
        <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#FFF4E2]/90">
          PICK A SLICE. EACH ONE REVEALS A DIFFERENT TRUTH.
        </p>
      </div>

      {/* DESKTOP: Wide Semicircle Jammie Breakfast Table */}
      <div
        key={`table-desktop-${localReplay}`}
        className="hidden lg:block relative w-full h-[610px] rounded-[2.4rem] border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_40%,rgba(215,25,47,0.22),rgba(19,11,10,0.98)_72%)] overflow-hidden shadow-[0_28px_72px_rgba(6,2,2,0.7)] perspective-stage"
      >
        {/* Subtle Warm Tablecloth / Coaster Ring Beneath the Spread */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-[540px] h-[420px] rounded-full border border-[#FFF4E2]/8"
        />

        {/* Glossy Jam Pool & Delicate Pour Trails Connecting Jar to the 5 Slices */}
        <svg
          viewBox="0 0 1000 610"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="breakfastPool" cx="46%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#FF5268" />
              <stop offset="55%" stopColor="#D7192F" />
              <stop offset="100%" stopColor="#650511" />
            </radialGradient>
            <linearGradient id="breakfastStream" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF5A6E" />
              <stop offset="55%" stopColor="#D7192F" />
              <stop offset="100%" stopColor="#7C0716" />
            </linearGradient>
          </defs>

          {/* Table Jam Pool Under Jar */}
          <g className="jammie-pool-settle">
            <ellipse cx="502" cy="316" rx="116" ry="32" fill="rgba(5,2,2,0.58)" />
            <ellipse
              cx="500"
              cy="310"
              rx="108"
              ry="29"
              fill="url(#breakfastPool)"
              stroke="#52040D"
              strokeWidth="2"
            />
            <ellipse cx="472" cy="304" rx="44" ry="8" fill="#FFF9F0" fillOpacity="0.26" />
            <circle cx="546" cy="306" r="2.8" fill="#FFF9F0" fillOpacity="0.4" />
            <ellipse cx="490" cy="321" rx="2.3" ry="1.3" fill="#FFF4E2" fillOpacity="0.45" />
          </g>

          {/* Main Pour Stream */}
          <path
            d="M 454 202 C 446 248, 466 286, 496 306"
            fill="none"
            stroke="url(#breakfastStream)"
            strokeWidth="18"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />
          <path
            d="M 455 204 C 448 246, 467 282, 492 301"
            fill="none"
            stroke="#FFF4E2"
            strokeOpacity="0.46"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="jammie-stream-draw"
          />

          {/* Five Subtle Jam Drizzles to the Semicircle Toast Positions */}
          {[
            'M 410 302 C 325 280, 238 232, 162 194',
            'M 424 322 C 350 356, 294 402, 245 436',
            'M 500 335 C 500 385, 500 426, 500 468',
            'M 576 322 C 650 356, 706 402, 755 436',
            'M 590 302 C 675 280, 762 232, 838 194',
          ].map((d, idx) => (
            <g key={idx}>
              <path
                d={d}
                fill="none"
                stroke="#D7192F"
                strokeOpacity="0.72"
                strokeWidth="5"
                strokeLinecap="round"
                className="jammie-stream-draw"
              />
              <path
                d={d}
                fill="none"
                stroke="#FF8FA3"
                strokeOpacity="0.35"
                strokeWidth="1.4"
                strokeLinecap="round"
                className="jammie-stream-draw"
              />
            </g>
          ))}
        </svg>

        {/* Centerpiece: 3D Jammie Jam Jar */}
        <div className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <CenterJamJar replayKey={localReplay} />
        </div>

        {/* Five Jam-on-Toast Portals in a Wide Semicircle */}
        {TOAST_PORTALS.map((portal) => {
          const isVisited = visitedGates.includes(portal.id);
          const isHovered = hoveredGate === portal.id;
          const isClicked = clickedGate === portal.id;
          const showLabel = isHovered || isClicked;

          return (
            <motion.div
              key={portal.id}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.72, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                type: 'spring',
                stiffness: 230,
                damping: 19,
                delay: prefersReducedMotion ? 0 : portal.delaySec,
              }}
              style={{ left: portal.desktopPos.left, top: portal.desktopPos.top }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <button
                type="button"
                onClick={() => handleSelectToast(portal.id)}
                onMouseEnter={() => {
                  setHoveredGate(portal.id);
                  soundFx.playHover();
                }}
                onMouseLeave={() =>
                  setHoveredGate((cur) => (cur === portal.id ? null : cur))
                }
                onFocus={() => setHoveredGate(portal.id)}
                onBlur={() =>
                  setHoveredGate((cur) => (cur === portal.id ? null : cur))
                }
                aria-label={`0${portal.id} — ${portal.label}: ${portal.teaser}`}
                style={{
                  transform: isClicked
                    ? `perspective(700px) rotateX(10deg) rotate(0deg) translateY(-10px) scale(1.08)`
                    : isHovered
                      ? `rotate(${Math.round(portal.baseTiltDeg * 0.35)}deg) translateY(-7px) scale(1.05)`
                      : `rotate(${portal.baseTiltDeg}deg)`,
                }}
                className="relative group cursor-pointer rounded-3xl p-1 transition-transform duration-200 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF8FA3]"
              >
                {/* Floating Label Rising from the Jam ONLY on Hover / Focus / Click */}
                <AnimatePresence>
                  {showLabel && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.92 }}
                      animate={{ opacity: 1, y: -10, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.94 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] px-3.5 py-1.5 shadow-[4px_4px_0px_#D7192F] text-center"
                    >
                      <div className="font-display text-lg font-black uppercase leading-none">
                        {portal.label}
                      </div>
                      <div className="font-mono text-[10px] font-bold text-[#6E5A4C] mt-0.5">
                        {portal.teaser}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <ToastSliceArtwork
                  id={portal.id}
                  isHovered={isHovered}
                  isClicked={isClicked}
                  isVisited={isVisited}
                  sizeClass="w-[186px] h-[176px]"
                />

                {/* Screen-only check icon inside the SVG cream seal when explored */}
                {isVisited && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[17px] right-[29px] text-[#FFF4E2]"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* MOBILE & TABLET: Vertical Illustrated Trail Around the Central Jar */}
      <div
        key={`table-mobile-${localReplay}`}
        className="lg:hidden relative rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_14%,rgba(215,25,47,0.22),rgba(19,11,10,0.98)_65%)] px-4 py-7 overflow-hidden"
      >
        <div className="flex flex-col items-center mb-3">
          <CenterJamJar replayKey={localReplay} />
          <div
            aria-hidden="true"
            className="w-3 h-10 -mt-2 rounded-full bg-gradient-to-b from-[#FF5268] via-[#D7192F] to-[#8C0B1C] shadow-[0_6px_14px_rgba(215,25,47,0.45)]"
          />
        </div>

        <div className="relative max-w-sm mx-auto flex flex-col items-center space-y-6 py-2">
          {/* Continuous Vertical Jam Drizzle */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-4 bottom-4 -translate-x-1/2 w-2 rounded-full bg-gradient-to-b from-[#D7192F] via-[#FF5A6E]/75 to-[#8C0B1C]"
          />

          {TOAST_PORTALS.map((portal, idx) => {
            const isVisited = visitedGates.includes(portal.id);
            const isHovered = hoveredGate === portal.id;
            const isClicked = clickedGate === portal.id;
            const showLabel = isHovered || isClicked;
            const offsetClass =
              idx % 2 === 0 ? '-translate-x-4 sm:-translate-x-7' : 'translate-x-4 sm:translate-x-7';

            return (
              <motion.div
                key={portal.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: idx * 0.08 }}
                className={`relative z-10 ${offsetClass}`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectToast(portal.id)}
                  onFocus={() => setHoveredGate(portal.id)}
                  onBlur={() =>
                    setHoveredGate((cur) => (cur === portal.id ? null : cur))
                  }
                  aria-label={`0${portal.id} — ${portal.label}: ${portal.teaser}`}
                  style={{
                    transform: isClicked
                      ? 'perspective(700px) rotateX(10deg) scale(1.06)'
                      : `rotate(${Math.round(portal.baseTiltDeg * 0.6)}deg)`,
                  }}
                  className="relative cursor-pointer rounded-3xl p-1 transition-transform duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF8FA3]"
                >
                  {showLabel && (
                    <div className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] px-3 py-1 shadow-[3px_3px_0px_#D7192F] text-center">
                      <div className="font-display text-base font-black uppercase leading-none">
                        {portal.label}
                      </div>
                      <div className="font-mono text-[10px] font-bold text-[#6E5A4C]">
                        {portal.teaser}
                      </div>
                    </div>
                  )}

                  <ToastSliceArtwork
                    id={portal.id}
                    isHovered={isHovered}
                    isClicked={isClicked}
                    isVisited={isVisited}
                    sizeClass="w-[214px] h-[202px]"
                  />

                  {isVisited && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[19px] right-[32px] text-[#FFF4E2]"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Immediate Secondary Reality Card CTA + Progressive 30-Day Journey CTA */}
      <div className="pt-2 pb-1 flex flex-col items-center gap-3 text-center">
        {allCompleted && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
          >
            <button
              type="button"
              onMouseEnter={() => soundFx.playHover()}
              onClick={() => {
                soundFx.playFanfare();
                onOpenPlan();
              }}
              className="jammie-pill-3d rounded-full px-8 py-4 text-base font-extrabold tracking-wide cursor-pointer whitespace-nowrap"
            >
              SEE MY 30-DAY JOURNEY →
            </button>
          </motion.div>
        )}

        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onMouseEnter={() => soundFx.playHover()}
            onClick={onOpenCard}
            className="jammie-btn-secondary px-6 py-3 rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-wider cursor-pointer"
          >
            CRACK MY BUSINESS JAR →
          </button>
          <p className="text-xs text-[#D9C9BC]/85">
            Turn your business insight into a shareable Jammie label.
          </p>
        </div>
      </div>
    </div>
  );
}
