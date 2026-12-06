import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { soundFx } from '../lib/soundFx.ts';

interface RevealReadyScreenProps {
  businessName?: string;
  onOpenFiveSpills: () => void;
}

export function RevealReadyScreen({
  businessName,
  onOpenFiveSpills,
}: RevealReadyScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isOpening, setIsOpening] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleOpenClick = () => {
    if (isOpening) return;
    setIsOpening(true);
    soundFx.playBottleOpen();

    const delayMs = prefersReducedMotion ? 40 : 360;
    timerRef.current = window.setTimeout(() => {
      onOpenFiveSpills();
    }, delayMs);
  };

  return (
    <section
      aria-label="Reveal ready"
      className="relative min-h-[calc(100vh-4.5rem)] bg-[#1E1412] text-[#FFF4E2] overflow-hidden flex items-center justify-center px-5 sm:px-8 py-12"
    >
      {/* Subtle warm radial stage glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(215,25,47,0.24),rgba(18,11,10,0.98)_70%)]"
      />

      {/* Expanding jam ripple when button is clicked */}
      {isOpening && !prefersReducedMotion && (
        <motion.div
          initial={{ scale: 0.25, opacity: 0.72 }}
          animate={{ scale: 3.4, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-4 border-[#FF5268] bg-[radial-gradient(circle,rgba(215,25,47,0.34),transparent_70%)] z-10"
        />
      )}

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 max-w-2xl w-full text-center flex flex-col items-center space-y-6"
      >
        <div className="space-y-3">
          <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-[0.22em] text-[#FF8FA3]">
            YOUR BUSINESS IS READY
          </p>

          <h1 className="font-display text-5xl sm:text-7xl font-black uppercase tracking-tight text-[#FFF4E2] leading-[0.9] jammie-text-3d">
            THE FIVE SPILLS ARE WAITING.
          </h1>

          <p className="text-base sm:text-lg text-[#E6D8CE] max-w-lg mx-auto leading-relaxed">
            {businessName
              ? `Jammie has prepared five perspectives on ${businessName}. Open them when you are ready.`
              : 'Jammie has prepared five perspectives on your business. Open them when you are ready.'}
          </p>
        </div>

        {/* Single Impossible-To-Miss 3D Primary Pill */}
        <div className="pt-2 flex flex-col items-center space-y-4">
          <div className="relative inline-flex items-center justify-center jammie-idle-float">
            {isOpening && !prefersReducedMotion && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full border-2 border-[#FF8FA3]/85 jammie-droplet-ripple"
              />
            )}

            <button
              type="button"
              onMouseEnter={() => soundFx.playHover()}
              onClick={handleOpenClick}
              disabled={isOpening}
              className={`jammie-pill-3d jammie-pill-ready relative overflow-hidden rounded-full px-8 sm:px-11 py-4 sm:py-5 text-base sm:text-lg font-extrabold tracking-wide text-[#FFF4E2] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFF4E2] ${
                isOpening ? 'translate-y-[4px] scale-[0.98]' : ''
              }`}
            >
              {/* Subtle reflective highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-1 h-2.5 rounded-full bg-gradient-to-b from-white/40 to-transparent"
              />

              {/* Small glossy jam-drop icon */}
              <svg
                viewBox="0 0 24 26"
                className="w-5 h-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M12 2 C12 2 19.5 10.2 19.5 16 A7.5 7.5 0 1 1 4.5 16 C4.5 10.2 12 2 12 2 Z"
                  fill="#FFF4E2"
                  stroke="#1E1412"
                  strokeWidth="2"
                />
                <path
                  d="M9.2 13.5 C8.5 15 8.6 16.8 9.6 18"
                  fill="none"
                  stroke="#D7192F"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>

              <span className="relative z-10">OPEN THE FIVE SPILLS →</span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[#BBA99C]">
            Explore in any order. Your progress will be saved.
          </p>
        </div>
      </motion.div>
    </section>
  );
}
