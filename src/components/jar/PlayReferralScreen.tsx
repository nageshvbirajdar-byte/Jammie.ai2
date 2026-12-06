import { useState } from 'react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { recordPrototypeMetric } from '../../lib/analytics.ts';
import {
  formatWaitlistBadgeLabel,
  usePublicConfig,
} from '../../lib/publicConfig.ts';
import { soundFx } from '../../lib/soundFx.ts';
import type { ShareCardRecord } from '../../types/jammie.ts';
import { JammieBrandLockup, JammieMascotBadge } from '../BrandMark.tsx';
import { BusinessLabelCardView } from './BusinessLabelCardView.tsx';

interface PlayReferralScreenProps {
  shareId: string;
  sharedCard: ShareCardRecord | null;
  status: 'loading' | 'ready' | 'expired';
  onCrackOwnJar: () => void;
  onExploreHome: () => void;
}

export function PlayReferralScreen({
  shareId,
  sharedCard,
  status,
  onCrackOwnJar,
  onExploreHome,
}: PlayReferralScreenProps) {
  const [soundOn, setSoundOn] = useState(soundFx.enabled);
  const publicConfig = usePublicConfig();
  const waitlistLabel = formatWaitlistBadgeLabel(publicConfig);

  const toggleSound = () => {
    const next = !soundOn;
    soundFx.enabled = next;
    setSoundOn(next);
    if (next) {
      soundFx.unlock();
      soundFx.playPop();
    }
  };

  const handleWaitlistClick = () => {
    const clickNonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    recordPrototypeMetric('waitlist_clicks', `wl_play_${clickNonce}`, shareId);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#120B0A] text-[#FFF4E2]">
      {/* Spotlight backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(215, 25, 47, 0.28) 0%, rgba(30, 20, 18, 0.96) 58%, #120B0A 100%)',
        }}
      />

      {/* Clean focused header */}
      <header className="relative z-20 mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onExploreHome}
          className="inline-flex items-center cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E2]"
          aria-label="Jammie home"
        >
          <JammieBrandLockup size="compact" tone="dark" />
        </button>

        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={soundOn}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[#3E2C27] bg-[#1E1412]/85 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#E6D8CE] transition hover:border-[#F5A54A] hover:text-[#F5A54A] cursor-pointer"
        >
          {soundOn ? (
            <>
              <Volume2 className="h-4 w-4 text-[#F5A54A]" />
              <span className="hidden sm:inline">Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4" />
              <span className="hidden sm:inline">Muted</span>
            </>
          )}
        </button>
      </header>

      <main className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-4 pb-16 pt-4 text-center sm:px-6">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF8FA3]">
          FRIEND REFERRAL CHALLENGE
        </span>

        <h1 className="mt-3 font-display text-4xl font-black uppercase leading-[0.94] tracking-[0.01em] text-[#FFF4E2] sm:text-5xl">
          YOUR FRIEND CRACKED THEIR BUSINESS JAR. WHAT WILL JAMMIE FIND IN YOURS?
        </h1>

        <div className="mt-7 w-full flex flex-col items-center">
          {status === 'loading' && (
            <div className="flex min-h-[420px] w-full max-w-[400px] items-center justify-center border-4 border-[#3F2D28] bg-[#1E1412] p-8">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#FF8FA3]">
                Unsealing shared business label…
              </p>
            </div>
          )}

          {status === 'ready' && sharedCard && (
            <BusinessLabelCardView
              card={sharedCard.card}
              animateReveal={false}
              shareId={sharedCard.id}
            />
          )}

          {status === 'expired' && (
            <div className="w-full max-w-[400px] border-4 border-[#1E1412] bg-[#FFF4E2] p-7 text-[#1E1412] shadow-[10px_10px_0px_#D7192F]">
              <div className="mx-auto flex justify-center">
                <JammieMascotBadge size="lg" tone="light" />
              </div>
              <h2 className="mt-4 font-display text-3xl font-black uppercase leading-none">
                THAT SHARED JAR EXPIRED
              </h2>
              <p className="mt-2.5 text-sm font-medium text-[#4A3A32]">
                Crack your own business jar in 30 seconds to uncover what the outside market notices first.
              </p>
            </div>
          )}
        </div>

        {/* One main CTA */}
        <div className="mt-8 flex w-full max-w-[400px] flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundFx.unlock();
              soundFx.playRevealStart();
              onCrackOwnJar();
            }}
            className="jammie-btn-primary inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 px-8 py-4 text-2xl tracking-wider cursor-pointer"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            <span>CRACK MY BUSINESS JAR</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <p className="text-xs font-medium text-[#CDBAB0]">
            30 seconds · Interactive jam jar + personalized outside-in Reality Card
          </p>
        </div>

        {/* Small Jammie badge + configurable waitlist link */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-[#D9C9BC]">
          <span className="inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-[0.14em] text-[#FFF4E2]">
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
                className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF8FA3] hover:text-[#FFF4E2] underline underline-offset-2 transition-colors"
              >
                {waitlistLabel}
              </a>
            ) : (
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#D9C9BC]">
                {waitlistLabel}
              </span>
            )
          )}
        </div>
      </main>
    </div>
  );
}
