import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import { soundFx } from '../../lib/soundFx.ts';
import type { JarExperienceBundle } from '../../lib/jarEngine.ts';

interface SaveTheSpreadGameProps {
  bundle: JarExperienceBundle;
  onComplete: () => void;
}

const CRUMB_BURST = [
  { x: -120, y: -64, r: -35, color: '#D7192F', size: 10 },
  { x: -84, y: -96, r: 22, color: '#F5A54A', size: 8 },
  { x: -46, y: -110, r: -18, color: '#FF4259', size: 11 },
  { x: 48, y: -108, r: 30, color: '#F5A54A', size: 9 },
  { x: 90, y: -92, r: -28, color: '#D7192F', size: 10 },
  { x: 126, y: -58, r: 40, color: '#FFF4E2', size: 8 },
  { x: -112, y: 46, r: 16, color: '#F5A54A', size: 7 },
  { x: 110, y: 42, r: -22, color: '#D7192F', size: 9 },
  { x: -24, y: 74, r: 12, color: '#FF8FA3', size: 7 },
  { x: 32, y: 70, r: -14, color: '#F5A54A', size: 8 },
];

export function SaveTheSpreadGame({
  bundle,
  onComplete,
}: SaveTheSpreadGameProps) {
  const prefersReducedMotion = useReducedMotion();
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [saved, setSaved] = useState(false);
  const [flyDirection, setFlyDirection] = useState<1 | -1>(1);
  const [showFallbackButton, setShowFallbackButton] = useState(false);

  const startXRef = useRef<number | null>(null);
  const savedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      if (!savedRef.current) {
        setShowFallbackButton(true);
      }
    }, 3200);

    return () => {
      window.clearTimeout(fallbackTimer);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const triggerSave = useCallback(
    (direction: 1 | -1 = 1) => {
      if (savedRef.current) return;
      savedRef.current = true;
      setFlyDirection(direction);
      setDragging(false);
      setSaved(true);
      soundFx.playSpreadSweep();

      finishTimerRef.current = window.setTimeout(
        () => {
          onComplete();
        },
        prefersReducedMotion ? 750 : 1450
      );
    },
    [onComplete, prefersReducedMotion]
  );

  // Keyboard accessibility for swiping obstacle away
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (savedRef.current) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSave(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSave(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerSave]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (saved) return;
    startXRef.current = e.clientX;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || startXRef.current === null || saved) return;
    const dx = e.clientX - startXRef.current;
    setDragX(dx);
    if (Math.abs(dx) >= 62) {
      startXRef.current = null;
      triggerSave(dx >= 0 ? 1 : -1);
    }
  };

  const handlePointerUp = () => {
    if (saved) return;
    if (Math.abs(dragX) >= 42) {
      triggerSave(dragX >= 0 ? 1 : -1);
    } else {
      setDragX(0);
    }
    setDragging(false);
    startXRef.current = null;
  };

  return (
    <div className="relative flex min-h-[calc(100vh-76px)] flex-col items-center justify-between px-4 pb-8 pt-2 sm:px-8">
      {/* Header prompt */}
      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#F5A54A]">
          {saved ? 'SPREAD SAVED!' : 'MINI-GAME · SAVE THE SPREAD'}
        </p>
        <h2 className="mt-2 font-display text-4xl font-black uppercase leading-[0.95] text-[#FFF4E2] sm:text-5xl">
          {saved
            ? 'YOUR PROMISE JUST GOT SHARPER.'
            : 'SWIPE THE OBSTACLE AWAY'}
        </h2>
        <p className="mx-auto mt-2.5 max-w-lg text-sm font-medium text-[#E6D8CE]">
          {saved
            ? 'Jammie swept away the friction and stamped your clearer promise.'
            : bundle.obstacle.explanation}
        </p>
      </div>

      {/* Stage: Cream Plate + 3D Toast Slice + Dropping Obstacle Stamp */}
      <div className="relative my-4 flex w-full max-w-xl flex-col items-center justify-center py-6">
        {/* Soft crimson-amber glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500"
          style={{
            background: saved
              ? 'radial-gradient(circle, rgba(245,165,74,0.34) 0%, rgba(215,25,47,0.18) 55%, transparent 78%)'
              : 'radial-gradient(circle, rgba(215,25,47,0.32) 0%, transparent 72%)',
          }}
        />

        {/* Cream Plate */}
        <div
          className="relative flex h-[300px] w-[320px] items-center justify-center rounded-[100%] border-[4px] border-[#1E1412] shadow-[0_26px_44px_rgba(0,0,0,0.65)] sm:h-[330px] sm:w-[390px]"
          style={{
            background:
              'radial-gradient(circle at 42% 34%, #FFFBF2 0%, #F4E4CB 68%, #DFC8A6 100%)',
          }}
        >
          {/* Inner plate ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-5 rounded-[100%] border-2 border-[#D4BC9A]/70"
          />

          {/* 3D Toast Slice */}
          <motion.div
            animate={
              saved
                ? { scale: [1, 1.04, 1], filter: 'brightness(1.06)' }
                : { scale: 1, filter: 'brightness(1)' }
            }
            transition={{ duration: 0.45 }}
            className="relative z-10 flex h-[220px] w-[224px] flex-col items-center justify-center overflow-hidden rounded-t-[44px] rounded-b-[24px] border-[4px] border-[#5D331B] p-4 shadow-[0_14px_0_#7D4524,0_22px_30px_rgba(30,20,18,0.45)] sm:h-[244px] sm:w-[250px]"
            style={{
              background: saved
                ? 'linear-gradient(160deg, #FBE2A4 0%, #F2C36B 55%, #DE9C3F 100%)'
                : 'linear-gradient(160deg, #FFF3D9 0%, #F2D8A7 62%, #DFB878 100%)',
            }}
          >
            {/* Toasted crumb border */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-t-[34px] rounded-b-[16px] border-2 border-dashed border-[#B77A44]/40"
            />

            {/* Jam sweep layer when obstacle is cleared */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={
                saved
                  ? { scaleX: 1, opacity: 0.92 }
                  : { scaleX: 0, opacity: 0 }
              }
              transition={{ duration: prefersReducedMotion ? 0.2 : 0.45, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-4 origin-left rounded-t-[26px] rounded-b-[14px]"
              style={{
                background:
                  'linear-gradient(135deg, #E32037 0%, #D7192F 55%, #A31022 100%)',
                boxShadow: 'inset 0 4px 10px rgba(255,190,200,0.4)',
              }}
            />

            {/* Jam lettering across the toast */}
            <div className="relative z-20 px-2 text-center">
              <p
                className={`font-mono text-[10px] font-bold uppercase tracking-[0.18em] ${
                  saved ? 'text-[#FFDF9F]' : 'text-[#9F1324]'
                }`}
              >
                {saved ? 'STAMPED PROMISE' : 'FOUNDER PROMISE'}
              </p>
              <p
                className={`mt-1.5 font-display text-lg font-black uppercase leading-[1.06] sm:text-xl ${
                  saved
                    ? 'text-[#FFF4E2] drop-shadow-[0_2px_0_rgba(30,20,18,0.65)]'
                    : 'text-[#B3122A]'
                }`}
              >
                {saved ? bundle.improvedPromise : bundle.originalPromise}
              </p>
            </div>
          </motion.div>

          {/* Burst of jam confetti & crumbs on save */}
          {saved &&
            !prefersReducedMotion &&
            CRUMB_BURST.map((crumb, idx) => (
              <motion.span
                key={idx}
                aria-hidden="true"
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{
                  opacity: [1, 1, 0],
                  x: crumb.x,
                  y: crumb.y,
                  scale: [0.6, 1.25, 0.8],
                  rotate: crumb.r,
                }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
                style={{
                  width: crumb.size,
                  height: crumb.size,
                  backgroundColor: crumb.color,
                }}
                className="pointer-events-none absolute left-1/2 top-1/2 z-30 rounded-full border border-[#1E1412]"
              />
            ))}

          {/* Dropping & Swipeable Obstacle Stamp */}
          {!saved ? (
            <motion.div
              role="button"
              tabIndex={0}
              aria-label={`Swipe obstacle away: ${bundle.obstacle.displayLabel}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerSave(1);
                }
              }}
              initial={prefersReducedMotion ? { y: 0, opacity: 1 } : { y: -155, opacity: 0, rotate: -6 }}
              animate={{
                y: dragging ? 0 : [-4, 4, -4],
                x: dragX,
                opacity: Math.max(0.35, 1 - Math.abs(dragX) / 160),
                rotate: -3 + dragX * 0.14,
              }}
              transition={
                dragging
                  ? { duration: 0 }
                  : {
                      y: { type: 'tween', duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
                      default: { type: 'spring', stiffness: 220, damping: 20 },
                    }
              }
              className="absolute left-1/2 top-[38%] z-30 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF4E2]"
            >
              <div className="min-w-[230px] border-4 border-[#1E1412] bg-[#1E1412] px-5 py-3.5 text-center shadow-[7px_7px_0px_#D7192F] sm:min-w-[270px]">
                <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF8FA3]">
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>DRAG OR SWIPE TO CLEAR</span>
                </div>
                <p className="mt-1 font-display text-2xl font-black uppercase leading-none text-[#FFF4E2] sm:text-3xl">
                  {bundle.obstacle.displayLabel}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              aria-hidden="true"
              initial={{ x: dragX, y: 0, opacity: 1, rotate: -3 }}
              animate={{
                x: flyDirection * 380,
                y: -110,
                opacity: 0,
                rotate: flyDirection * 28,
              }}
              transition={{ duration: 0.45, ease: 'easeIn' }}
              className="pointer-events-none absolute left-1/2 top-[38%] z-30 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="min-w-[230px] border-4 border-[#1E1412] bg-[#1E1412] px-5 py-3.5 text-center shadow-[7px_7px_0px_#D7192F]">
                <p className="font-display text-2xl font-black uppercase leading-none text-[#FFF4E2]">
                  {bundle.obstacle.displayLabel}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Bottom cue + forgiving auto-fallback CTA */}
      <div className="relative z-10 flex min-h-[60px] flex-col items-center justify-center gap-2 text-center">
        {!saved && showFallbackButton ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => triggerSave(1)}
            className="jammie-btn-primary inline-flex min-h-[48px] items-center gap-2 px-7 py-3 text-lg"
          >
            <span>SAVE MY SPREAD</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        ) : (
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#CDBAB0]">
            {saved
              ? 'Revealing your business archetype…'
              : 'Swipe left or right across the stamp (or use arrow keys)'}
          </p>
        )}
      </div>
    </div>
  );
}
