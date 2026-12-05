import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundFx } from '../lib/soundFx.ts';
import type { RevealGateNumber, RevealGateView } from '../types/jammie.ts';
import { JammieBrandLockup } from './BrandMark.tsx';

export type NavDestination = 'hook' | 'reveal' | 'hq' | 'opportunities' | 'plan';

interface TopBarProps {
  screen: 'hook' | 'onboarding' | 'investigation' | 'reveal' | 'hq';
  hasWorkspace: boolean;
  activeDestination: NavDestination;
  revealGate: RevealGateView;
  visitedGates: RevealGateNumber[];
  onNavigate: (dest: NavDestination) => void;
  onOpenCard: () => void;
  onStartNewReveal: () => void;
}

export function TopBar({
  screen,
  hasWorkspace,
  activeDestination,
  revealGate,
  visitedGates,
  onNavigate,
  onOpenCard,
  onStartNewReveal,
}: TopBarProps) {
  const [soundOn, setSoundOn] = useState(soundFx.enabled);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return soundFx.subscribe(setSoundOn);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [screen, revealGate]);

  const toggleSound = () => {
    const next = !soundOn;
    soundFx.enabled = next;
    setSoundOn(next);
    if (next) soundFx.playPop();
  };

  const isLanding = screen === 'hook';
  const isOnboarding = screen === 'onboarding';
  const isRevealFlow = screen === 'reveal';
  const isHq = screen === 'hq';

  const revealProgressLabel =
    revealGate === 'overview'
      ? `Five Spills · ${visitedGates.length}/5 explored`
      : `Spill 0${revealGate} of 5`;

  const prioritizePlanAction =
    revealGate === 5 || visitedGates.length >= 5;

  if (isLanding || isOnboarding) {
    return (
      <header className="sticky top-0 z-40 w-full bg-[#D1162C]/95 backdrop-blur-sm pt-2.5 pb-2 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto jammie-nav-pill-3d rounded-full px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onMouseEnter={() => soundFx.playHover()}
            onClick={() => onNavigate('hook')}
            className="whitespace-nowrap shrink-0 flex items-center cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81127]"
            aria-label="Jammie home"
          >
            <JammieBrandLockup size="standard" tone="light" />
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            {isLanding && hasWorkspace && (
              <button
                type="button"
                onMouseEnter={() => soundFx.playHover()}
                onClick={() => onNavigate('reveal')}
                className="px-4 py-2 rounded-full bg-[#1E1412] text-[#FFF8EE] hover:bg-[#33221E] text-xs font-extrabold whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer shadow-[0_3px_0_#C81127] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
              >
                Resume Workspace
              </button>
            )}

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundOn ? 'Sound effects on' : 'Sound effects muted'}
              className={`min-w-[42px] min-h-[42px] px-3 rounded-full border-2 border-[#1E1412] flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-[0_3px_0_#1E1412] ${
                soundOn
                  ? 'bg-[#C81127] text-white'
                  : 'bg-[#FFFDF8] text-[#1E1412] hover:bg-[#F4E7D2]'
              }`}
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#3F2D28] bg-[#1E1412]/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 h-16">
        <button
          type="button"
          onMouseEnter={() => soundFx.playHover()}
          onClick={() => onNavigate('hook')}
          className="whitespace-nowrap shrink-0 flex items-center cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7192F]"
          aria-label="Jammie home"
        >
          <JammieBrandLockup size="standard" tone="dark" />
        </button>

        {/* Center slot: Progress during Five Spills, or HQ tabs inside HQ */}
        {isRevealFlow && (
          <div
            aria-label="Five Spills progress"
            className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#3F2D28] bg-[#160D0C]"
          >
            <div className="flex items-center gap-1">
              {([1, 2, 3, 4, 5] as RevealGateNumber[]).map((num) => {
                const isCurrent = revealGate === num;
                const isDone = visitedGates.includes(num);
                return (
                  <span
                    key={num}
                    className={`h-2 rounded-full transition-all ${
                      isCurrent
                        ? 'w-5 bg-[#FFF4E2]'
                        : isDone
                          ? 'w-2 bg-[#D7192F]'
                          : 'w-2 bg-[#3F2D28]'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono text-xs font-bold text-[#F5A54A] tabular-nums whitespace-nowrap">
              {revealProgressLabel}
            </span>
          </div>
        )}

        {isHq && hasWorkspace && (
          <nav
            aria-label="Workspace navigation"
            className="hidden sm:flex items-center gap-1.5 text-sm font-semibold"
          >
            {(
              [
                ['reveal', 'Five Spills'],
                ['hq', 'My HQ'],
                ['opportunities', 'Opportunities'],
                ['plan', '30-Day Plan'],
              ] as Array<[NavDestination, string]>
            ).map(([dest, label]) => {
              const active = activeDestination === dest;
              return (
                <button
                  key={dest}
                  type="button"
                  onClick={() => onNavigate(dest)}
                  className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2]'
                      : 'text-[#D9C9BC] hover:text-[#FFF4E2] hover:bg-[#2E201D]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right slot: Sound toggle + minimal contextual action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundOn ? 'Sound effects on' : 'Sound effects muted'}
            className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              soundOn
                ? 'border-[#FF8FA3] bg-[#2E201D] text-[#FFF4E2]'
                : 'border-[#3F2D28] bg-[#281B18] text-[#9D8C80] hover:border-[#FF8FA3] hover:text-[#FFF4E2]'
            }`}
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-[#FF8FA3]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {isRevealFlow && (
            <div className="relative flex items-center gap-2" ref={menuRef}>
              <button
                type="button"
                onMouseEnter={() => soundFx.playHover()}
                onClick={() =>
                  onNavigate(prioritizePlanAction ? 'plan' : 'hq')
                }
                className="jammie-btn-dark px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
              >
                {prioritizePlanAction ? '30-Day Plan' : 'My HQ'}
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="More workspace actions"
                className="min-w-[40px] min-h-[40px] rounded-xl border border-[#3F2D28] bg-[#281B18] hover:border-[#FF8FA3] flex items-center justify-center text-[#D9C9BC] hover:text-[#FFF4E2] cursor-pointer transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 w-48 rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] shadow-[4px_4px_0px_#D7192F] p-1.5 z-50 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('hq');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F4E7D2] cursor-pointer"
                  >
                    My HQ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('opportunities');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F4E7D2] cursor-pointer"
                  >
                    Opportunities
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('plan');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F4E7D2] cursor-pointer"
                  >
                    30-Day Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCard();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F4E7D2] cursor-pointer"
                  >
                    Reality Card
                  </button>
                  <div className="my-1 border-t border-[#DFCBB1]" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onStartNewReveal();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-[#D7192F] hover:bg-[#FFE6E9] cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Reveal</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {isHq && (
            <button
              type="button"
              onMouseEnter={() => soundFx.playHover()}
              onClick={onStartNewReveal}
              className="jammie-btn-dark px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF8FA3]" aria-hidden="true" />
              <span>New Reveal</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary bar only inside HQ or Five Spills progress */}
      {isRevealFlow && (
        <div className="sm:hidden border-t border-[#3F2D28] px-4 py-1.5 flex items-center justify-between text-[11px] font-mono text-[#F5A54A]">
          <span>{revealProgressLabel}</span>
          <span>Five Spills</span>
        </div>
      )}

      {isHq && hasWorkspace && (
        <nav
          aria-label="Mobile workspace navigation"
          className="sm:hidden border-t border-[#3F2D28] px-4 py-2 flex items-center gap-1.5 overflow-x-auto text-xs font-semibold"
        >
          {(
            [
              ['reveal', 'Five Spills'],
              ['hq', 'My HQ'],
              ['opportunities', 'Opportunities'],
              ['plan', '30-Day Plan'],
            ] as Array<[NavDestination, string]>
          ).map(([dest, label]) => {
            const active = activeDestination === dest;
            return (
              <button
                key={dest}
                type="button"
                onClick={() => onNavigate(dest)}
                className={`px-3 py-1.5 rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D7192F] text-[#FFF4E2]'
                    : 'text-[#D9C9BC] hover:text-[#FFF4E2] hover:bg-[#2E201D]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
