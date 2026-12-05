import { useState } from 'react';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundFx } from '../lib/soundFx.ts';
import { JammieBrandLockup } from './BrandMark.tsx';

export type NavDestination = 'hook' | 'reveal' | 'hq' | 'opportunities' | 'plan';

interface TopBarProps {
  hasWorkspace: boolean;
  activeDestination: NavDestination;
  onNavigate: (dest: NavDestination) => void;
  onStartNewReveal: () => void;
}

export function TopBar({
  hasWorkspace,
  activeDestination,
  onNavigate,
  onStartNewReveal,
}: TopBarProps) {
  const [soundOn, setSoundOn] = useState(soundFx.enabled);

  const toggleSound = () => {
    const next = !soundOn;
    soundFx.enabled = next;
    setSoundOn(next);
    if (next) soundFx.playPop();
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#3F2D28] bg-[#1E1412]/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate('hook')}
          className="whitespace-nowrap shrink-0 flex items-center cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7192F]"
          aria-label="Jammie home"
        >
          <JammieBrandLockup compact />
        </button>

        {hasWorkspace ? (
          <nav
            aria-label="Workspace navigation"
            className="hidden sm:flex items-center gap-2 text-sm font-semibold"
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
        ) : (
          <div className="hidden md:flex items-center text-xs font-mono text-[#BBA99C] whitespace-nowrap">
            Outside-In Business Intelligence
          </div>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#3F2D28] bg-[#281B18] hover:border-[#FF8FA3] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-[#FFF4E2]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#9D8C80]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onStartNewReveal}
            className="jammie-btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{hasWorkspace ? 'New Reveal' : 'Reveal My Business'}</span>
          </button>
        </div>
      </div>

      {hasWorkspace && (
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
