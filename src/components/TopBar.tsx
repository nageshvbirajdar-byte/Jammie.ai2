import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LayoutGrid,
  MoreHorizontal,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FIVE_SPILLS_META } from '../lib/spillModel.ts';
import { soundFx } from '../lib/soundFx.ts';
import type { RevealGateNumber, RevealGateView } from '../types/jammie.ts';
import { JammieBrandLockup } from './BrandMark.tsx';

export type NavDestination = 'hook' | 'reveal' | 'hq' | 'opportunities' | 'plan';

interface TopBarProps {
  screen: 'hook' | 'onboarding' | 'investigation' | 'reveal_ready' | 'reveal' | 'hq' | 'jar';
  hasWorkspace: boolean;
  activeDestination: NavDestination;
  revealGate: RevealGateView;
  visitedGates: RevealGateNumber[];
  isRetryingResearch?: boolean;
  onSelectGate?: (gate: RevealGateView) => void;
  onRetryLiveResearch?: () => void;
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
  isRetryingResearch = false,
  onSelectGate,
  onRetryLiveResearch,
  onNavigate,
  onOpenCard,
  onStartNewReveal,
}: TopBarProps) {
  const [soundOn, setSoundOn] = useState(soundFx.enabled);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return soundFx.subscribe(setSoundOn);
  }, []);

  useEffect(() => {
    if (!menuOpen && !pickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen, pickerOpen]);

  useEffect(() => {
    setMenuOpen(false);
    setPickerOpen(false);
  }, [screen, revealGate]);

  const toggleSound = () => {
    const next = !soundOn;
    soundFx.enabled = next;
    setSoundOn(next);
    if (next) soundFx.playPop();
  };

  const handleSelectSpill = (next: RevealGateView) => {
    setPickerOpen(false);
    if (next === 'overview') {
      soundFx.playScreenSwitch();
    } else {
      soundFx.playSpillSelect();
    }
    onSelectGate?.(next);
  };

  const isLanding = screen === 'hook';
  const isOnboarding = screen === 'onboarding';
  const isRevealFlow = screen === 'reveal';
  const isHq = screen === 'hq';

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-4 h-[74px]">
        {/* Left: Larger Jammie Logo */}
        <button
          type="button"
          onMouseEnter={() => soundFx.playHover()}
          onClick={() => onNavigate('hook')}
          className="whitespace-nowrap shrink-0 flex items-center cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7192F]"
          aria-label="Jammie home"
        >
          <JammieBrandLockup
            size={isRevealFlow ? 'prominent' : 'standard'}
            tone="dark"
          />
        </button>

        {/* Center slot: Jam Trail inside Five Spills, or compact HQ nav inside HQ */}
        <div className="flex items-center justify-center min-w-0">
          {isRevealFlow && (
            <div className="relative" ref={pickerRef}>
              {/* Desktop Jam Trail */}
              <div className="hidden md:flex items-center gap-1 rounded-full border border-[#3F2D28] bg-[#160D0C] px-2.5 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
                <button
                  type="button"
                  onClick={() => handleSelectSpill('overview')}
                  title="Five Spills Table"
                  aria-label="Five Spills Table"
                  className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                    revealGate === 'overview'
                      ? 'bg-[#FFF4E2] text-[#1E1412]'
                      : 'text-[#BBA99C] hover:text-[#FFF4E2] hover:bg-[#281B18]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <span aria-hidden="true" className="w-2 h-[1.5px] bg-[#3F2D28] mx-0.5" />

                {FIVE_SPILLS_META.map((spill, idx) => {
                  const isActive = revealGate === spill.id;
                  const isVisited = visitedGates.includes(spill.id);
                  return (
                    <div key={spill.id} className="flex items-center">
                      <button
                        type="button"
                        onClick={() => handleSelectSpill(spill.id)}
                        className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold tracking-wider uppercase inline-flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                          isActive
                            ? 'bg-[#D7192F] text-[#FFF4E2] border border-[#FFF4E2]/80 shadow-[0_2px_0_#120B0A]'
                            : isVisited
                              ? 'bg-[#281B18] text-[#FFF4E2] border border-[#3F2D28] hover:border-[#FF8FA3]'
                              : 'text-[#9D8C80] hover:text-[#FFF4E2] hover:bg-[#281B18]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 rounded-full inline-flex items-center justify-center ${
                            isActive
                              ? 'bg-[#FFF4E2] text-[#D7192F]'
                              : isVisited
                                ? 'bg-[#D7192F] text-[#FFF4E2]'
                                : 'bg-[#3F2D28]'
                          }`}
                        >
                          {isVisited && !isActive && (
                            <Check className="w-2 h-2 stroke-[3]" />
                          )}
                        </span>
                        <span>{spill.trailLabel}</span>
                      </button>

                      {idx < FIVE_SPILLS_META.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`w-2 h-[1.5px] mx-0.5 ${
                            isVisited ? 'bg-[#D7192F]/70' : 'bg-[#3F2D28]'
                          }`}
                        />
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setPickerOpen((v) => !v)}
                  aria-expanded={pickerOpen}
                  aria-label="Open visual spill picker"
                  className="ml-0.5 w-7 h-7 rounded-full text-[#D9C9BC] hover:text-[#FFF4E2] hover:bg-[#281B18] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${pickerOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {/* Compact Mobile Jam Trail Trigger */}
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                aria-expanded={pickerOpen}
                className="md:hidden inline-flex items-center gap-2 rounded-full border border-[#3F2D28] bg-[#160D0C] px-3 py-1.5 text-xs font-mono font-bold text-[#FFF4E2] cursor-pointer"
              >
                <span className="flex items-center gap-1" aria-hidden="true">
                  {FIVE_SPILLS_META.map((s) => {
                    const active = revealGate === s.id;
                    const visited = visitedGates.includes(s.id);
                    return (
                      <span
                        key={s.id}
                        className={`w-2 h-2 rounded-full ${
                          active
                            ? 'bg-[#FF8FA3] scale-125'
                            : visited
                              ? 'bg-[#D7192F]'
                              : 'bg-[#4E3832]'
                        }`}
                      />
                    );
                  })}
                </span>
                <span className="uppercase tracking-wider text-[11px]">
                  {revealGate === 'overview'
                    ? 'FIVE SPILLS'
                    : FIVE_SPILLS_META.find((s) => s.id === revealGate)?.trailLabel}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#FF8FA3]" aria-hidden="true" />
              </button>

              {/* Compact Visual Spill Picker Popover */}
              {pickerOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-12 w-[300px] sm:w-[340px] rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] shadow-[6px_6px_0px_#D7192F,0_20px_40px_rgba(0,0,0,0.5)] p-2 z-50 space-y-1">
                  <button
                    type="button"
                    onClick={() => handleSelectSpill('overview')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold cursor-pointer transition-colors ${
                      revealGate === 'overview'
                        ? 'bg-[#1E1412] text-[#FFF4E2]'
                        : 'hover:bg-[#F4E7D2]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <LayoutGrid className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                      <span>Breakfast Table (All 5 Spills)</span>
                    </span>
                    <span className="font-mono text-[10px] opacity-75">
                      {visitedGates.length}/5
                    </span>
                  </button>

                  <div className="border-t border-[#DFCBB1] my-1" />

                  {FIVE_SPILLS_META.map((spill) => {
                    const isActive = revealGate === spill.id;
                    const isVisited = visitedGates.includes(spill.id);
                    return (
                      <button
                        key={spill.id}
                        type="button"
                        onClick={() => handleSelectSpill(spill.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#D7192F] text-[#FFF4E2]'
                            : 'hover:bg-[#F4E7D2]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-display text-base font-black uppercase leading-none">
                            0{spill.id} · {spill.title}
                          </div>
                          <div
                            className={`text-[11px] truncate mt-0.5 ${
                              isActive ? 'text-[#FFF4E2]/85' : 'text-[#6E5A4C]'
                            }`}
                          >
                            {spill.teaser}
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                            isActive
                              ? 'bg-[#FFF4E2] text-[#D7192F] border-[#1E1412]'
                              : isVisited
                                ? 'bg-[#1F7A3A] text-[#FFF4E2] border-[#1E1412]'
                                : 'bg-[#FFF9F0] border-[#DFCBB1]'
                          }`}
                        >
                          {isVisited && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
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
        </div>

        {/* Right slot: Sound toggle + One compact overflow menu */}
        <div className="flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundOn ? 'Sound effects on' : 'Sound effects muted'}
            className={`min-w-[42px] min-h-[42px] px-2.5 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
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
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="Workspace actions menu"
                className="min-w-[42px] min-h-[42px] rounded-xl border border-[#3F2D28] bg-[#281B18] hover:border-[#FF8FA3] flex items-center justify-center text-[#D9C9BC] hover:text-[#FFF4E2] cursor-pointer transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-12 w-52 rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] shadow-[4px_4px_0px_#D7192F] p-1.5 z-50 text-xs font-bold">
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
                    Crack My Business Jar →
                  </button>
                  {onRetryLiveResearch && (
                    <button
                      type="button"
                      disabled={isRetryingResearch}
                      onClick={() => {
                        setMenuOpen(false);
                        onRetryLiveResearch();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F4E7D2] cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 text-[#8E5718] ${isRetryingResearch ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Retry Live Research</span>
                    </button>
                  )}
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
