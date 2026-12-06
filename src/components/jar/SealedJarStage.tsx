import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { soundFx } from '../../lib/soundFx.ts';
import type { JarExperienceBundle } from '../../lib/jarEngine.ts';

type CrackPhase =
  | 'idle'
  | 'shake'
  | 'lift'
  | 'swell'
  | 'flash'
  | 'spin'
  | 'emerge';

interface SealedJarStageProps {
  bundle: JarExperienceBundle;
  onCrackComplete: () => void;
}

const SPIN_WORDS = ['SIGNAL', 'MARKET', 'RIVAL', 'TRUST', 'TRUTH', 'SPREAD'];

export function SealedJarStage({
  bundle,
  onCrackComplete,
}: SealedJarStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<CrackPhase>('idle');
  const [lidLiftPx, setLidLiftPx] = useState(0);
  const [spinIndex, setSpinIndex] = useState(0);
  const dragStartYRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const triggeredRef = useRef(false);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const triggerCrack = useCallback(() => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    setLidLiftPx(0);

    if (prefersReducedMotion) {
      soundFx.playLidClick();
      setPhase('emerge');
      soundFx.playRevealChime();
      const tDone = window.setTimeout(() => onCrackComplete(), 900);
      timersRef.current.push(tDone);
      return;
    }

    // 1 -> 2. Weighty physical shake
    setPhase('shake');

    // 3. Lid twists and lifts with metallic click
    timersRef.current.push(
      window.setTimeout(() => {
        soundFx.playLidClick();
        setPhase('lift');
      }, 320)
    );

    // 4. Thick jam swells upward & pulses
    timersRef.current.push(
      window.setTimeout(() => {
        soundFx.playJamRumble();
        setPhase('swell');
      }, 740)
    );

    // 5. Cream-and-red flash bursts from inside
    timersRef.current.push(
      window.setTimeout(() => {
        soundFx.playJarPop();
        setPhase('flash');
      }, 1220)
    );

    // 6. Mystery label spins rapidly then locks
    timersRef.current.push(
      window.setTimeout(() => {
        setPhase('spin');
        let ticks = 0;
        const interval = window.setInterval(() => {
          ticks += 1;
          setSpinIndex((prev) => (prev + 1) % SPIN_WORDS.length);
          if (ticks >= 7) {
            window.clearInterval(interval);
          }
        }, 75);
      }, 1480)
    );

    // 7. Obstacle stamp rises out of the jam
    timersRef.current.push(
      window.setTimeout(() => {
        soundFx.playRevealChime();
        setPhase('emerge');
      }, 2060)
    );

    // 8. Transition smoothly into Save the Spread
    timersRef.current.push(
      window.setTimeout(() => {
        onCrackComplete();
      }, 3150)
    );
  }, [onCrackComplete, prefersReducedMotion]);

  const handleLidPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phase !== 'idle') return;
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLidPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartYRef.current === null || phase !== 'idle') return;
    const dy = dragStartYRef.current - e.clientY;
    if (dy > 0) {
      setLidLiftPx(Math.min(28, dy));
      if (dy >= 24) {
        dragStartYRef.current = null;
        triggerCrack();
      }
    }
  };

  const handleLidPointerUp = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    setLidLiftPx(0);
    if (phase === 'idle') {
      triggerCrack();
    }
  };

  const isCracking = phase !== 'idle';
  const lidLifted =
    phase === 'lift' ||
    phase === 'swell' ||
    phase === 'flash' ||
    phase === 'spin' ||
    phase === 'emerge';
  const jamSwelled =
    phase === 'swell' ||
    phase === 'flash' ||
    phase === 'spin' ||
    phase === 'emerge';
  const showFlash = phase === 'flash';
  const showEmerge = phase === 'emerge';

  return (
    <div className="relative flex min-h-[calc(100vh-76px)] flex-col items-center justify-between px-4 pb-8 pt-2 sm:px-8">
      {/* Headline copy */}
      <div className="relative z-10 mx-auto max-w-2xl text-center">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF8FA3]">
          {bundle.businessName} · SEALED BUSINESS JAR
        </p>
        <h1 className="mt-2 font-display text-4xl font-black uppercase leading-[0.94] tracking-[0.01em] text-[#FFF4E2] sm:text-6xl">
          YOUR BUSINESS HAS BEEN HOLDING SOMETHING BACK.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm font-medium text-[#E6D8CE] sm:text-base">
          Crack the jar to find the truth Jammie sees first.
        </p>
      </div>

      {/* Centerpiece 3D-style Jammie Jam Jar */}
      <div className="relative my-4 flex flex-col items-center justify-center py-4">
        {/* Dramatic red spotlight behind the jar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-500 sm:h-[430px] sm:w-[430px]"
          style={{
            background: jamSwelled
              ? 'radial-gradient(circle, rgba(255,58,82,0.52) 0%, rgba(215,25,47,0.22) 48%, rgba(18,11,10,0) 75%)'
              : 'radial-gradient(circle, rgba(215,25,47,0.34) 0%, rgba(18,11,10,0) 72%)',
          }}
        />

        {/* Warm cream floor reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 left-1/2 h-16 w-[300px] -translate-x-1/2 rounded-[100%] blur-xl sm:w-[360px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255,244,226,0.28) 0%, rgba(215,25,47,0.14) 45%, rgba(18,11,10,0) 78%)',
          }}
        />

        {/* Deep soft shadow directly under jar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-1/2 h-7 w-52 -translate-x-1/2 rounded-[100%] bg-black/75 blur-md sm:w-64"
        />

        {/* Cream-and-red flash inside jar */}
        {showFlash && (
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 0], scale: [0.5, 1.35, 1.65] }}
            transition={{ duration: 0.34, ease: 'easeOut' }}
            className="pointer-events-none absolute left-1/2 top-1/2 z-30 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,244,226,0.96) 0%, rgba(255,95,118,0.82) 45%, rgba(215,25,47,0) 75%)',
            }}
          />
        )}

        {/* Emerging obstacle stamp rising out of the jar */}
        {showEmerge && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.65, rotate: -6 }}
            animate={{ opacity: 1, y: -154, scale: 1, rotate: -3 }}
            transition={{ type: 'spring', stiffness: 280, damping: 20 }}
            className="pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2"
          >
            <div className="border-4 border-[#1E1412] bg-[#FFF4E2] px-5 py-3 text-center shadow-[6px_6px_0px_#D7192F]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#D7192F]">
                FIRST FRICTION FOUND
              </p>
              <p className="mt-0.5 whitespace-nowrap font-display text-2xl font-black uppercase leading-none text-[#1E1412] sm:text-3xl">
                {bundle.obstacle.displayLabel}
              </p>
            </div>
          </motion.div>
        )}

        {/* Jar Container with gentle ambient float + weighty shake */}
        <motion.div
          className="relative z-20 flex flex-col items-center select-none"
          animate={
            phase === 'shake'
              ? {
                  x: [0, -9, 10, -8, 8, -4, 0],
                  rotate: [0, -2.5, 2.8, -2, 2, -1, 0],
                  y: [0, -3, 2, -2, 0],
                }
              : phase === 'idle' && !prefersReducedMotion
                ? {
                    y: [0, -5, 0],
                  }
                : { x: 0, y: 0, rotate: 0 }
          }
          transition={
            phase === 'shake'
              ? { duration: 0.34, ease: 'easeInOut' }
              : {
                  duration: 4.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
        >
          {/* Interactive Tactile Lid */}
          <motion.button
            type="button"
            disabled={isCracking}
            onPointerDown={handleLidPointerDown}
            onPointerMove={handleLidPointerMove}
            onPointerUp={handleLidPointerUp}
            aria-label="Crack the jar lid"
            animate={
              lidLifted
                ? { y: -74, rotate: -18, scale: 1.04, opacity: 0.92 }
                : { y: -lidLiftPx, rotate: -lidLiftPx * 0.35, opacity: 1 }
            }
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="group relative z-30 -mb-2.5 flex h-14 w-48 cursor-grab flex-col items-center justify-center rounded-t-[16px] rounded-b-[6px] border-[3px] border-[#1E1412] shadow-[0_8px_18px_rgba(0,0,0,0.45)] active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF4E2] sm:h-16 sm:w-56"
            style={{
              background:
                'linear-gradient(90deg, #C7B398 0%, #FFF4E2 26%, #E5D4BD 52%, #FFF8EE 78%, #A58F75 100%)',
            }}
          >
            {/* Lid metallic knurling grooves */}
            <div className="pointer-events-none flex w-full justify-between px-3 opacity-35">
              {Array.from({ length: 14 }).map((_, idx) => (
                <span
                  key={idx}
                  className="h-7 w-[2px] rounded-full bg-[#1E1412]"
                />
              ))}
            </div>
            {/* Embossed tiny Jammie mark on top of lid */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#1E1412]/35 bg-[#FFF4E2]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#1E1412] shadow-inner">
                <span className="inline-block h-2 w-2 rounded-xs bg-[#D7192F]" />
                JAMMIE SEAL
              </span>
            </div>
            {/* Top rim specular sheen */}
            <div className="pointer-events-none absolute inset-x-3 top-1 h-1.5 rounded-full bg-white/65" />
          </motion.button>

          {/* Jar Neck Ring */}
          <div
            aria-hidden="true"
            className="relative z-20 h-4 w-44 rounded-full border-[2.5px] border-[#1E1412]/80 shadow-inner sm:w-52"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,244,226,0.22) 0%, rgba(255,255,255,0.5) 35%, rgba(215,25,47,0.35) 75%, rgba(30,20,18,0.45) 100%)',
            }}
          />

          {/* Main Thick Translucent Strawberry Glass Jar Body */}
          <div
            onClick={phase === 'idle' ? triggerCrack : undefined}
            role={phase === 'idle' ? 'button' : undefined}
            tabIndex={phase === 'idle' ? 0 : -1}
            onKeyDown={(e) => {
              if (phase === 'idle' && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                triggerCrack();
              }
            }}
            aria-label="Jammie mystery jam jar"
            className="relative -mt-1.5 h-[270px] w-[224px] cursor-pointer overflow-hidden rounded-b-[38px] rounded-t-[26px] border-[3.5px] border-[#1E1412] shadow-[0_24px_48px_rgba(0,0,0,0.65),inset_0_0_24px_rgba(255,255,255,0.18)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF4E2] sm:h-[310px] sm:w-[258px]"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,143,163,0.26) 0%, rgba(188,18,40,0.34) 48%, rgba(62,12,18,0.58) 100%)',
            }}
          >
            {/* Rich Glossy Strawberry Jam Fill inside glass */}
            <motion.div
              animate={
                jamSwelled
                  ? { y: -42, scaleY: 1.15 }
                  : { y: 0, scaleY: 1 }
              }
              transition={{ type: 'spring', stiffness: 170, damping: 16 }}
              className="absolute inset-x-[6px] bottom-[8px] top-[24px] origin-bottom overflow-hidden rounded-b-[30px] rounded-t-[16px]"
              style={{
                background:
                  'radial-gradient(circle at 32% 28%, #FF475E 0%, #D7192F 38%, #8F0D1D 78%, #4F0710 100%)',
              }}
            >
              {/* Meniscus glossy jam rim */}
              <div
                className="h-5 w-full rounded-[100%] opacity-85"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,180,192,0.85) 0%, rgba(215,25,47,0.4) 100%)',
                }}
              />

              {/* Subtle jam surface sheen wave */}
              {!prefersReducedMotion && (
                <motion.div
                  animate={{ x: [-14, 14, -14] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -top-2 left-0 right-0 h-8 rounded-full bg-white/15 blur-sm"
                />
              )}

              {/* Strawberry seeds & depth flecks */}
              <div className="pointer-events-none absolute inset-0">
                <span className="absolute left-[18%] top-[16%] h-1.5 w-1 rotate-12 rounded-full bg-[#3A060D]/80" />
                <span className="absolute left-[74%] top-[21%] h-1.5 w-1 -rotate-45 rounded-full bg-[#FFD2B8]/70" />
                <span className="absolute left-[31%] top-[74%] h-1.5 w-1 rotate-45 rounded-full bg-[#3A060D]/85" />
                <span className="absolute left-[63%] top-[81%] h-1.5 w-1 -rotate-12 rounded-full bg-[#3A060D]/80" />
                <span className="absolute left-[81%] top-[68%] h-1.5 w-1 rotate-12 rounded-full bg-[#FFD2B8]/65" />
                <span className="absolute left-[20%] top-[85%] h-1.5 w-1 rotate-90 rounded-full bg-[#3A060D]/80" />
                {/* Glossy jam air bubbles */}
                <span className="absolute left-[22%] top-[25%] h-2.5 w-2.5 rounded-full bg-white/30" />
                <span className="absolute left-[72%] top-[76%] h-3 w-3 rounded-full bg-white/25" />
                <span className="absolute left-[46%] top-[86%] h-2 w-2 rounded-full bg-white/35" />
              </div>

              {/* Inner red jam glow during swell */}
              {jamSwelled && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.35, 0.85, 0.45] }}
                  transition={{ duration: 0.7, repeat: Infinity }}
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-transparent via-[#FF667A]/35 to-[#FFF4E2]/45"
                />
              )}
            </motion.div>

            {/* Oversized Cream Mystery Label */}
            <motion.div
              animate={
                phase === 'spin'
                  ? { rotateY: [0, 360, 720], scale: [1, 0.94, 1.03] }
                  : { rotateY: 0, scale: 1 }
              }
              transition={{ duration: 0.56, ease: 'easeInOut' }}
              className="absolute inset-x-3 top-1/2 z-20 -translate-y-1/2 rounded-[8px] border-[3px] border-[#1E1412] bg-[#FFF4E2] px-4 py-5 text-center shadow-[0_10px_22px_rgba(18,11,10,0.45)] sm:inset-x-4 sm:py-6"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #FFF7EA 0%, #F4E6CE 100%)',
              }}
            >
              {/* Top red accent strip */}
              <div className="mx-auto mb-2.5 h-1.5 w-16 bg-[#D7192F]" />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#D7192F]">
                {phase === 'spin' ? 'DECODING...' : 'SEALED INSIGHT'}
              </p>
              <p className="mt-1 font-display text-2xl font-black uppercase leading-[0.95] text-[#1E1412] sm:text-[28px]">
                {phase === 'spin'
                  ? SPIN_WORDS[spinIndex]
                  : 'ONE BUSINESS TRUTH INSIDE'}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#5C4942]">
                <span>NO. 01</span>
                <span>·</span>
                <span>JAMMIE LAB</span>
              </div>
            </motion.div>

            {/* Thick Translucent Glass Vertical Specular Highlights */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 left-3 top-4 z-30 w-4 rounded-full bg-gradient-to-r from-white/40 via-white/15 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 right-3.5 top-6 z-30 w-2 rounded-full bg-white/20"
            />
            {/* Thick bottom glass base refraction */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-5 bg-gradient-to-t from-[#FFF4E2]/35 via-[#D7192F]/25 to-transparent"
            />
          </div>
        </motion.div>
      </div>

      {/* Primary Action */}
      <div className="relative z-10 flex flex-col items-center gap-2 text-center">
        <button
          type="button"
          disabled={isCracking}
          onClick={triggerCrack}
          className="jammie-btn-primary inline-flex min-h-[52px] items-center gap-2.5 px-8 py-3.5 text-xl tracking-wider disabled:opacity-70"
        >
          <Sparkles className="h-5 w-5" />
          <span>{isCracking ? 'CRACKING THE JAR...' : 'CRACK THE JAR'}</span>
        </button>
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#CDBAB0]">
          Tap or drag the lid upward
        </p>
      </div>
    </div>
  );
}
