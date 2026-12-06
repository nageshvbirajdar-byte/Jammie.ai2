import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { recordPrototypeMetric } from '../../lib/analytics.ts';
import {
  formatWaitlistBadgeLabel,
  usePublicConfig,
} from '../../lib/publicConfig.ts';
import { soundFx } from '../../lib/soundFx.ts';
import type {
  BusinessRealityCard,
  RealityCardTheme,
} from '../../types/jammie.ts';
import { JammieMascotBadge, JammieWordmark } from '../BrandMark.tsx';
import { ArchetypeIcon } from './ArchetypeArtwork.tsx';

type RevealStage = 'pull' | 'strip' | 'flatten' | 'flip' | 'stamp' | 'settled';

interface BusinessLabelCardViewProps {
  card: BusinessRealityCard;
  animateReveal?: boolean;
  replayKey?: number;
  onSettled?: () => void;
  onReplay?: () => void;
  compact?: boolean;
  shareId?: string;
}

const THEME_CLASSES: Record<
  RealityCardTheme,
  {
    outerBg: string;
    shadow: string;
    headerBg: string;
    headerTitle: string;
    headerSub: string;
    title: string;
    accent: string;
    truthBg: string;
    truthBorder: string;
    truthLabel: string;
    truthText: string;
    footerBg: string;
  }
> = {
  strawberry: {
    outerBg: 'bg-[#D7192F]',
    shadow: 'shadow-[12px_12px_0px_#FFF4E2,0_24px_48px_rgba(0,0,0,0.55)]',
    headerBg: 'bg-[#1E1412]',
    headerTitle: 'text-[#FFF4E2]',
    headerSub: 'text-[#FF8FA3]',
    title: 'text-[#FFF4E2]',
    accent: 'text-[#FFDF9F]',
    truthBg: 'bg-[#FFF4E2]',
    truthBorder: 'border-[#1E1412]',
    truthLabel: 'text-[#D7192F]',
    truthText: 'text-[#1E1412]',
    footerBg: 'bg-[#1E1412]',
  },
  espresso: {
    outerBg: 'bg-[#281B18]',
    shadow: 'shadow-[12px_12px_0px_#D7192F,0_24px_48px_rgba(0,0,0,0.62)]',
    headerBg: 'bg-[#D7192F]',
    headerTitle: 'text-[#FFF4E2]',
    headerSub: 'text-[#FFF4E2]',
    title: 'text-[#FFF4E2]',
    accent: 'text-[#FF8FA3]',
    truthBg: 'bg-[#1A110F]',
    truthBorder: 'border-[#4D3832]',
    truthLabel: 'text-[#FF8FA3]',
    truthText: 'text-[#FFF4E2]',
    footerBg: 'bg-[#140C0B]',
  },
  cream: {
    outerBg: 'bg-[#FFF4E2]',
    shadow: 'shadow-[12px_12px_0px_#D7192F,0_24px_48px_rgba(0,0,0,0.55)]',
    headerBg: 'bg-[#1E1412]',
    headerTitle: 'text-[#FFF4E2]',
    headerSub: 'text-[#FF8FA3]',
    title: 'text-[#1E1412]',
    accent: 'text-[#D7192F]',
    truthBg: 'bg-[#F4E7D2]',
    truthBorder: 'border-[#1E1412]',
    truthLabel: 'text-[#D7192F]',
    truthText: 'text-[#1E1412]',
    footerBg: 'bg-[#1E1412]',
  },
};

export function BusinessLabelCardView({
  card,
  animateReveal = false,
  replayKey = 0,
  onSettled,
  onReplay,
  compact = false,
  shareId,
}: BusinessLabelCardViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const publicConfig = usePublicConfig();
  const waitlistLabel = formatWaitlistBadgeLabel(publicConfig);

  const [revealStage, setRevealStage] = useState<RevealStage>(
    animateReveal ? 'pull' : 'settled'
  );

  // Keep latest onSettled callback in ref so parent re-renders NEVER restart the reveal animation
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  useEffect(() => {
    if (!animateReveal) {
      setRevealStage('settled');
      return;
    }

    if (prefersReducedMotion) {
      setRevealStage('settled');
      soundFx.playCardFlip();
      const done = window.setTimeout(() => onSettledRef.current?.(), 120);
      return () => window.clearTimeout(done);
    }

    setRevealStage('pull');
    const timers: number[] = [];

    timers.push(window.setTimeout(() => setRevealStage('strip'), 360));
    timers.push(window.setTimeout(() => setRevealStage('flatten'), 720));
    timers.push(
      window.setTimeout(() => {
        soundFx.playCardFlip();
        setRevealStage('flip');
      }, 1040)
    );
    timers.push(window.setTimeout(() => setRevealStage('stamp'), 1480));
    timers.push(
      window.setTimeout(() => {
        setRevealStage('settled');
        onSettledRef.current?.();
      }, 1900)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [animateReveal, replayKey, prefersReducedMotion]);

  const themeKey: RealityCardTheme = card.cardTheme || 'cream';
  const theme = THEME_CLASSES[themeKey];
  const ownerName = card.hideBusinessName
    ? 'AN INDEPENDENT FOUNDER'
    : card.displayLabel;
  const archetypeTitle = card.archetypeTitle || 'THE HIDDEN GEM';
  const obstacleLabel = (card.obstacleLabel || 'TOO VAGUE').replace(
    /^LIKELY FRICTION:\s*/i,
    ''
  );
  const truthText =
    card.truthLine || card.featuredDiscoveryText || card.archetypeSummary || '';
  const nextMove = card.nextMove || card.nextMoveHeadline;
  const isHypothesis =
    Boolean(card.isUnverifiedDraft) || card.evidenceTag === 'hypothesis';
  const trustLabel = isHypothesis
    ? 'Founder input + AI hypothesis'
    : 'Live research supported';

  const handleWaitlistClick = () => {
    const clickNonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    recordPrototypeMetric('waitlist_clicks', `wl_${clickNonce}`, shareId || card.id);
  };

  // Phase 1 & 2: Jar settles below -> glossy jam ribbon rises -> ribbon becomes cream label with red jam edging
  if (
    animateReveal &&
    !prefersReducedMotion &&
    (revealStage === 'pull' || revealStage === 'strip')
  ) {
    return (
      <div className="flex min-h-[500px] w-full max-w-[400px] flex-col items-center justify-center">
        {revealStage === 'pull' ? (
          <motion.div
            initial={{ scale: 0.94, opacity: 0.85 }}
            animate={{ scale: 1.02, opacity: 1 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className="relative flex flex-col items-center"
          >
            {/* Settled glass jar rim below */}
            <div className="relative mt-24 h-24 w-36 rounded-b-[28px] rounded-t-[16px] border-[3.5px] border-[#1E1412] bg-gradient-to-b from-[#FF475E] via-[#D7192F] to-[#7D0A18] shadow-[0_18px_34px_rgba(0,0,0,0.55)]">
              <div className="absolute -top-2.5 inset-x-2 h-3.5 rounded-full border-2 border-[#1E1412] bg-[#EAD6BC]" />
            </div>

            {/* Glossy strawberry jam ribbon rising up from jar */}
            <motion.div
              initial={{ height: 36, y: 12 }}
              animate={{ height: 158, y: -130 }}
              transition={{ duration: 0.34, ease: 'easeOut' }}
              className="absolute bottom-20 w-24 rounded-full border-[3px] border-[#1E1412] bg-gradient-to-t from-[#B3122A] via-[#D7192F] to-[#FF667A] shadow-[0_0_32px_rgba(215,25,47,0.6)]"
            />
            <p className="mt-5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF8FA3]">
              SEALING YOUR LABEL…
            </p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ scaleX: 0.35, scaleY: 0.52, opacity: 0.88 }}
            animate={{ scaleX: 1, scaleY: 0.28, opacity: 1 }}
            transition={{ duration: 0.32, ease: 'easeInOut' }}
            className="flex h-64 w-full flex-col items-center justify-center border-4 border-[#1E1412] bg-[#FFF4E2] shadow-[0_0_0_6px_#D7192F,10px_10px_0px_#D7192F]"
          >
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#D7192F]">
              BUSINESS REALITY LABEL
            </span>
            <span className="mt-1 font-display text-4xl font-black uppercase tracking-wider text-[#1E1412]">
              {archetypeTitle}
            </span>
          </motion.div>
        )}
      </div>
    );
  }

  const stampBouncing = revealStage === 'stamp';
  const stampVisible = revealStage === 'stamp' || revealStage === 'settled';

  return (
    <div
      className={`mx-auto flex w-full flex-col items-center ${
        compact ? 'max-w-[330px]' : 'max-w-[400px]'
      }`}
      style={{ perspective: 1200 }}
    >
      <motion.article
        aria-label={`Jammie Business Label for ${ownerName}: ${archetypeTitle}`}
        initial={
          animateReveal && !prefersReducedMotion
            ? { scaleY: 0.32, opacity: 0.92 }
            : false
        }
        animate={
          revealStage === 'flatten'
            ? { scaleY: 1, rotateY: 0, opacity: 1 }
            : revealStage === 'flip'
              ? { scaleY: 1, rotateY: [90, 0], opacity: 1 }
              : { scaleY: 1, rotateY: 0, opacity: 1 }
        }
        transition={{
          duration: revealStage === 'flip' ? 0.42 : 0.3,
          ease: 'easeOut',
        }}
        className={`relative w-full overflow-hidden border-[4px] border-[#1E1412] ${theme.outerBg} ${theme.shadow}`}
      >
        {/* Subtle static glossy jam print sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            background:
              'linear-gradient(132deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 34%, rgba(255,255,255,0) 60%, rgba(255,244,226,0.08) 100%)',
          }}
        />

        {/* Top: Jammie mascot + jammie.ai wordmark + BUSINESS REALITY LABEL + ONE compact trust label */}
        <div className={`relative px-5 pb-4 pt-4 ${theme.headerBg}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <JammieMascotBadge size="sm" tone="dark" />
              <JammieWordmark
                heightClass="h-8"
                className="text-[#FFF9F0]"
              />
            </div>

            <div className="text-right shrink-0">
              <p
                className={`font-display text-sm font-black uppercase leading-none tracking-[0.06em] ${theme.headerTitle}`}
              >
                BUSINESS REALITY LABEL
              </p>
              <p
                className={`mt-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] ${theme.headerSub}`}
              >
                {trustLabel}
              </p>
            </div>
          </div>

          {/* Decorative jam drip scallops along bottom edge of header */}
          <svg
            viewBox="0 0 380 18"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -bottom-[14px] left-0 h-[15px] w-full"
            aria-hidden="true"
          >
            <path
              d="M0,0 L380,0 L380,3 Q352,14 334,4 Q310,16 286,4 Q258,15 232,4 Q202,17 176,4 Q146,15 118,4 Q86,17 58,4 Q28,14 0,3 Z"
              fill={themeKey === 'espresso' ? '#FF4259' : '#D7192F'}
            />
          </svg>
        </div>

        {/* Center Hero Collectible Label Body */}
        <div className={`relative z-10 px-5 ${compact ? 'pb-4 pt-6' : 'pb-5 pt-7'}`}>
          {/* Business Name or AN INDEPENDENT FOUNDER */}
          <p
            className={`font-mono text-[11px] font-bold uppercase tracking-[0.18em] ${theme.accent}`}
          >
            {ownerName}
          </p>

          {/* 3D Archetype Emblem + Huge Archetype Title (soft bounce press on reveal, completely still after) */}
          <motion.div
            animate={
              stampBouncing
                ? { scale: [1.14, 1], y: [-6, 0], opacity: 1 }
                : { scale: stampVisible ? 1 : 0.92, y: 0, opacity: stampVisible ? 1 : 0.75 }
            }
            transition={{ type: 'spring', stiffness: 380, damping: 14 }}
            className="mt-3 flex items-center gap-3.5"
          >
            <div className="relative shrink-0 rounded-full p-1 bg-[#1E1412] shadow-[0_5px_0_#D7192F,0_10px_18px_rgba(18,11,10,0.38)]">
              <ArchetypeIcon
                archetypeId={card.archetypeId}
                className={compact ? 'h-14 w-14' : 'h-16 w-16'}
              />
            </div>
            <h2
              className={`font-display font-black uppercase leading-[0.9] tracking-[0.01em] ${
                compact ? 'text-4xl' : 'text-[44px] sm:text-5xl'
              } ${theme.title}`}
            >
              {archetypeTitle}
            </h2>
          </motion.div>

          {/* ONE "SAVED MY SPREAD FROM:" obstacle stamp */}
          <div
            className={`mt-4 border-[3px] border-[#1E1412] px-3.5 py-2.5 shadow-[4px_4px_0px_rgba(18,11,10,0.28)] ${
              themeKey === 'strawberry' ? 'bg-[#1E1412]' : 'bg-[#D7192F]'
            }`}
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFDF9F]">
              SAVED MY SPREAD FROM:
            </p>
            <p className="mt-0.5 font-display text-2xl font-black uppercase leading-none text-[#FFF4E2]">
              {obstacleLabel}
            </p>
          </div>

          {/* ONE concise business truth inset paper */}
          <div
            className={`mt-4 border-[3px] px-4 py-3.5 ${theme.truthBg} ${theme.truthBorder}`}
          >
            <p
              className={`font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${theme.truthLabel}`}
            >
              THE OUTSIDE-IN TRUTH
            </p>
            <p
              className={`mt-1.5 font-sans font-semibold leading-snug ${
                compact ? 'text-sm' : 'text-[15px] sm:text-base'
              } ${theme.truthText}`}
            >
              {truthText}
            </p>
          </div>

          {/* ONE Next Move */}
          <div className="mt-4">
            <p
              className={`font-mono text-[10px] font-bold uppercase tracking-[0.18em] ${theme.accent}`}
            >
              NEXT BET:
            </p>
            <p
              className={`mt-1 font-sans font-semibold leading-snug ${
                compact ? 'text-xs' : 'text-sm'
              } ${theme.title}`}
            >
              {nextMove}
            </p>
          </div>
        </div>

        {/* Footer: Challenge hook + small Jammie badge + optional configurable team waitlist link */}
        <div className={`px-5 py-3.5 border-t-[3px] border-[#1E1412] ${theme.footerBg}`}>
          <p className="font-display text-lg font-extrabold uppercase leading-tight tracking-[0.02em] text-[#F5A54A]">
            I cracked my business jar. What will Jammie find in yours?
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.12em] text-[#FFF4E2]">
              <JammieMascotBadge size="xs" tone="dark" className="!w-5 !h-5 !rounded-md" />
              <span>jammie.ai</span>
            </span>

            {waitlistLabel && (
              publicConfig.waitlistUrl ? (
                <a
                  href={publicConfig.waitlistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWaitlistClick}
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#FF8FA3] hover:text-[#FFF4E2] underline underline-offset-2 transition-colors"
                >
                  {waitlistLabel}
                </a>
              ) : (
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#D9C9BC]">
                  {waitlistLabel}
                </span>
              )
            )}
          </div>
        </div>
      </motion.article>

      {/* Replay reveal control after settle */}
      {!compact && revealStage === 'settled' && onReplay && (
        <button
          type="button"
          onClick={onReplay}
          className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-sm px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#CDBAB0] transition hover:text-[#FFF4E2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E2]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Replay card reveal</span>
        </button>
      )}
    </div>
  );
}
