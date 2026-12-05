import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Globe,
  Loader2,
  MapPin,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';
import type {
  ConfirmedLocation,
  ExtractedSiteInfo,
  FounderProfile,
  FounderStage,
} from '../types/jammie.ts';
import { LocationPickerMap } from './LocationPickerMap.tsx';
import { ToasterStage3D } from './ToasterStage3D.tsx';

interface OnboardingScreenProps {
  initialProfile?: FounderProfile | null;
  isSubmitting: boolean;
  onBack: () => void;
  onStartInvestigation: (profile: FounderProfile) => void;
}

const STAGE_OPTIONS: Array<{
  value: FounderStage;
  label: string;
  desc: string;
}> = [
  {
    value: 'dreamer',
    label: 'Dreamer',
    desc: 'Idea stage, validating demand before full buildout',
  },
  {
    value: 'builder',
    label: 'Builder',
    desc: 'Launched or early traction, sharpening growth & positioning',
  },
  {
    value: 'scaler',
    label: 'Scaler',
    desc: 'Established product/revenue, hunting expansion wedges',
  },
];

const QUICK_STARTER_EXAMPLES: Array<Partial<FounderProfile>> = [
  {
    businessName: 'CrumbCraft Bakery',
    industry: 'Artisan Bakery & Sourdough',
    businessDescription:
      'Small-batch sourdough bakery & 15-minute neighborhood pickup subscription for busy urban households.',
    stage: 'builder',
    targetCustomer: 'Working parents and specialty food buyers in Williamsburg & Brooklyn',
    geography: 'Brooklyn, NY',
    primaryGoal: 'Stand out from neighborhood cafes and convert walk-in tasters into weekly subscribers',
    budgetRange: '$500/mo lean growth',
    location: {
      operationModel: 'single_location',
      formattedAddress: '248 Bedford Ave, Brooklyn, NY 11249',
      cityRegion: 'Brooklyn, NY',
      country: 'United States',
      lat: 40.7158,
      lng: -73.9598,
      confirmedByFounder: true,
      detectedFromUrl: false,
    },
  },
  {
    businessName: 'QuietLedger',
    industry: 'B2B FinTech / Studio Ops',
    businessDescription:
      'Automated cash-flow alert and invoice chasing buddy built for independent architecture & design studios.',
    stage: 'dreamer',
    targetCustomer: 'Solo and 2–10 person design studios tired of awkward late-invoice follow-ups',
    geography: 'Austin, TX',
    primaryGoal: 'Validate willingness to pay before writing full accounting integrations',
    budgetRange: '$0–$100 validation sprint',
    location: {
      operationModel: 'online_only',
      cityRegion: 'Austin, TX',
      country: 'United States',
      lat: 30.2672,
      lng: -97.7431,
      confirmedByFounder: true,
      detectedFromUrl: false,
    },
  },
];

export function OnboardingScreen({
  initialProfile,
  isSubmitting,
  onBack,
  onStartInvestigation,
}: OnboardingScreenProps) {
  const [step, setStep] = useState<'essentials' | 'optional' | 'confirm'>(
    'essentials'
  );
  const [typingPulse, setTypingPulse] = useState(0);

  const [businessDescription, setBusinessDescription] = useState(
    initialProfile?.businessDescription ?? ''
  );
  const [stage, setStage] = useState<FounderStage>(
    initialProfile?.stage ?? 'builder'
  );
  const [targetCustomer, setTargetCustomer] = useState(
    initialProfile?.targetCustomer ?? ''
  );
  const [geography, setGeography] = useState(
    initialProfile?.geography ?? ''
  );
  const [primaryGoal, setPrimaryGoal] = useState(
    initialProfile?.primaryGoal ?? ''
  );

  const [websiteUrl, setWebsiteUrl] = useState(initialProfile?.websiteUrl ?? '');
  const [businessName, setBusinessName] = useState(
    initialProfile?.businessName ?? ''
  );
  const [industry, setIndustry] = useState(initialProfile?.industry ?? '');
  const [budgetRange, setBudgetRange] = useState(
    initialProfile?.budgetRange ?? ''
  );
  const [socialLinks, setSocialLinks] = useState(
    initialProfile?.socialLinks ?? ''
  );
  const [extractedSite, setExtractedSite] = useState<ExtractedSiteInfo | null>(
    initialProfile?.extractedSite ?? null
  );
  const [location, setLocation] = useState<ConfirmedLocation | null>(
    initialProfile?.location ?? null
  );
  const [showLocationEditor, setShowLocationEditor] = useState(
    Boolean(initialProfile?.location || initialProfile?.extractedSite?.detectedLocation)
  );

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractMessage, setExtractMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const extractSessionRef = useRef(0);

  const hasAnyInput = Boolean(
    businessDescription ||
      targetCustomer ||
      geography ||
      primaryGoal ||
      websiteUrl ||
      businessName ||
      industry ||
      location
  );

  const handleClearForm = () => {
    extractSessionRef.current += 1;
    setBusinessDescription('');
    setStage('builder');
    setTargetCustomer('');
    setGeography('');
    setPrimaryGoal('');
    setWebsiteUrl('');
    setBusinessName('');
    setIndustry('');
    setBudgetRange('');
    setSocialLinks('');
    setExtractedSite(null);
    setLocation(null);
    setShowLocationEditor(false);
    setExtractMessage(null);
    setValidationError(null);
  };

  const bumpPulse = () => setTypingPulse((p) => p + 1);

  const handleWebsiteUrlChange = (nextVal: string) => {
    setWebsiteUrl(nextVal);
    bumpPulse();
    if (extractedSite) {
      const normalizedNext = nextVal.trim().toLowerCase();
      const normalizedPrev = extractedSite.url.toLowerCase();
      if (!normalizedNext || !normalizedPrev.includes(normalizedNext.replace(/^https?:\/\//, ''))) {
        setExtractedSite(null);
        setExtractMessage(null);
        if (location?.detectedFromUrl) {
          setLocation(null);
        }
      }
    }
  };

  const handleExtractWebsite = async () => {
    const clean = websiteUrl.trim();
    if (!clean) return;
    const reqId = extractSessionRef.current + 1;
    extractSessionRef.current = reqId;
    setIsExtracting(true);
    setExtractMessage(null);

    const prevExtractedUrl = extractedSite?.url;

    try {
      const res = await fetch('/api/extract-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      });
      if (reqId !== extractSessionRef.current) return;

      const data = (await res.json()) as {
        site?: ExtractedSiteInfo;
        message?: string;
      };
      if (!res.ok || !data.site) {
        setExtractMessage(
          data.message ||
            'Could not inspect that URL right now. You can continue and confirm your location manually.'
        );
        setExtractedSite(null);
        if (location?.detectedFromUrl) {
          setLocation(null);
        }
      } else {
        const isSwitchingSite = Boolean(prevExtractedUrl && prevExtractedUrl !== data.site.url);
        setExtractedSite(data.site);
        setWebsiteUrl(data.site.url);

        if (isSwitchingSite || !businessName.trim()) {
          setBusinessName(
            data.site.title
              ? data.site.title.split('|')[0].split('—')[0].trim().slice(0, 60)
              : ''
          );
        }
        if (isSwitchingSite || !businessDescription.trim()) {
          const nextDesc = [data.site.h1, data.site.description]
            .filter(Boolean)
            .join(' — ')
            .slice(0, 320);
          if (nextDesc || isSwitchingSite) {
            setBusinessDescription(nextDesc);
          }
        }
        if (isSwitchingSite) {
          setIndustry('');
          setTargetCustomer('');
          setPrimaryGoal('');
        }

        const detected = data.site.detectedLocation;
        if (detected) {
          setShowLocationEditor(true);
          if (detected.cityRegion) {
            setGeography(detected.cityRegion);
          }
          setLocation({
            operationModel:
              detected.operationModelGuess !== 'unknown'
                ? detected.operationModelGuess
                : 'single_location',
            formattedAddress: detected.primaryAddress,
            cityRegion: detected.cityRegion || (isSwitchingSite ? '' : geography),
            country: detected.country,
            lat: detected.coordinates?.lat,
            lng: detected.coordinates?.lng,
            serviceAreas: detected.serviceAreas,
            branches: detected.branches.map((b, i) => ({
              label: i === 0 ? 'Primary' : `Branch ${i + 1}`,
              address: b,
            })),
            confirmedByFounder: false,
            detectedFromUrl: true,
            detectionConfidence: detected.confidence,
          });
        } else if (isSwitchingSite || location?.detectedFromUrl) {
          setLocation(null);
          if (isSwitchingSite) setGeography('');
        }

        setExtractMessage(`Read live public context from ${data.site.title}`);
        trackEvent('url_extracted', {
          hasDescription: Boolean(data.site.description),
          hasDetectedLocation: Boolean(detected?.primaryAddress || detected?.cityRegion),
        });
        bumpPulse();
      }
    } catch {
      setExtractMessage('Network error inspecting that URL. You can continue anyway.');
    } finally {
      setIsExtracting(false);
    }
  };

  const applyExample = (ex: Partial<FounderProfile>) => {
    setBusinessName(ex.businessName ?? '');
    setIndustry(ex.industry ?? '');
    setBusinessDescription(ex.businessDescription ?? '');
    setStage(ex.stage ?? 'builder');
    setTargetCustomer(ex.targetCustomer ?? '');
    setGeography(ex.geography ?? 'Global');
    setPrimaryGoal(ex.primaryGoal ?? '');
    setBudgetRange(ex.budgetRange ?? '');
    setLocation(ex.location ?? null);
    setShowLocationEditor(Boolean(ex.location));
    setValidationError(null);
    bumpPulse();
  };

  const validateEssentials = (): boolean => {
    if (businessDescription.trim().length < 8) {
      setValidationError(
        'Tell Jammie what your business or idea does in at least a short sentence.'
      );
      return false;
    }
    if (targetCustomer.trim().length < 3) {
      setValidationError('Tell Jammie who you are trying to reach (even a guess helps).');
      return false;
    }
    if (primaryGoal.trim().length < 4) {
      setValidationError('Share your primary goal or biggest current challenge.');
      return false;
    }
    setValidationError(null);
    return true;
  };

  const buildProfile = (): FounderProfile => ({
    businessDescription: businessDescription.trim(),
    stage,
    targetCustomer: targetCustomer.trim(),
    geography: geography.trim() || location?.cityRegion || 'Global / Online',
    primaryGoal: primaryGoal.trim(),
    websiteUrl: websiteUrl.trim() || undefined,
    businessName: businessName.trim() || undefined,
    industry: industry.trim() || undefined,
    budgetRange: budgetRange.trim() || undefined,
    socialLinks: socialLinks.trim() || undefined,
    extractedSite,
    location,
  });

  const handleLaunch = () => {
    if (!validateEssentials()) return;
    const profile = buildProfile();
    trackEvent('onboarding_completed', {
      stage: profile.stage,
      hasWebsite: Boolean(profile.websiteUrl),
      hasBudget: Boolean(profile.budgetRange),
      hasConfirmedLocation: Boolean(profile.location?.confirmedByFounder),
    });
    onStartInvestigation(profile);
  };

  const toasterMood =
    step === 'confirm' ? 'thinking' : isExtracting ? 'investigating' : 'listening';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-semibold text-[#D9C9BC] hover:text-[#FFF4E2] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="font-mono text-xs text-[#FF8FA3] tabular-nums">
          {step === 'essentials' && 'Step 1 of 3 · Essentials & Location (~30s)'}
          {step === 'optional' && 'Step 2 of 3 · Sharpness Boosters (Optional)'}
          {step === 'confirm' && 'Step 3 of 3 · Confirm & Launch'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Jammie companion */}
        <div className="lg:col-span-4 space-y-4">
          <div className="h-[260px] sm:h-[310px] rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_45%,rgba(215,25,47,0.24),rgba(30,20,18,0.96)_76%)] overflow-hidden">
            <ToasterStage3D
              mood={toasterMood}
              typingPulse={typingPulse}
              compact
              showPlaques={false}
            />
          </div>

          <div className="jammie-card-dark rounded-2xl p-5 space-y-2.5">
            <p className="font-mono text-xs font-bold text-[#F5A54A] uppercase">
              Jammie Investigation Note
            </p>
            <p className="text-sm text-[#E6D8CE] leading-relaxed">
              {step === 'essentials' &&
                'Drop your website or pick your neighborhood on the map so Jammie can locate real nearby competitors for your Rival Selector.'}
              {step === 'optional' &&
                'Adding budget and social links helps Jammie size your 30-day growth journey and spot distribution blind spots.'}
              {step === 'confirm' &&
                'Quick sanity check before Jammie uncorks the Five Spills for your business.'}
            </p>
          </div>
        </div>

        {/* Right: Warm Cream Conversational Intake Card */}
        <div className="lg:col-span-8 jammie-card-cream rounded-3xl p-6 sm:p-8 space-y-6">
          {step === 'essentials' && (
            <>
              <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-[#1E1412]">
                    Tell Jammie about your business
                  </h1>
                  <p className="text-sm text-[#6E5A4C] mt-1">
                    Takes 30 seconds. Paste your site to auto-fill or enter the essentials below.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#6E5A4C]">
                    Try sample:
                  </span>
                  {QUICK_STARTER_EXAMPLES.map((ex) => (
                    <button
                      key={ex.businessName}
                      type="button"
                      onClick={() => applyExample(ex)}
                      className="px-2.5 py-1 rounded-lg border border-[#DFCBB1] bg-[#F4E7D2] hover:bg-[#D7192F] hover:text-[#FFF4E2] hover:border-[#1E1412] text-xs font-semibold text-[#1E1412] cursor-pointer transition-colors"
                    >
                      {ex.businessName}
                    </button>
                  ))}
                  {hasAnyInput && (
                    <button
                      type="button"
                      onClick={handleClearForm}
                      className="ml-auto px-2.5 py-1 rounded-lg text-xs font-semibold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-5">
                {/* Optional URL Auto-Fill Box */}
                <div className="rounded-2xl bg-[#F4E7D2] border border-[#DFCBB1] p-4 space-y-2">
                  <label
                    htmlFor="website-quick-input"
                    className="block text-xs font-mono font-bold uppercase text-[#6E5A4C]"
                  >
                    Website URL (optional — auto-fills details & location)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Globe
                        className="w-4 h-4 text-[#6E5A4C] absolute left-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="website-quick-input"
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => handleWebsiteUrlChange(e.target.value)}
                        placeholder="https://yourcompany.com"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleExtractWebsite}
                      disabled={isExtracting || !websiteUrl.trim()}
                      className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                    >
                      {isExtracting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          <span>Reading...</span>
                        </>
                      ) : (
                        <span>Auto-Fill from Site</span>
                      )}
                    </button>
                  </div>
                  {extractMessage && (
                    <p className="text-xs font-medium text-[#6E5A4C]">
                      {extractMessage}
                    </p>
                  )}
                </div>

                {/* 1. Core Idea */}
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="business-desc"
                      className="block text-sm font-bold text-[#1E1412] mb-1.5"
                    >
                      1. What does your business or idea do? *
                    </label>
                    <textarea
                      id="business-desc"
                      rows={3}
                      value={businessDescription}
                      onChange={(e) => {
                        setBusinessDescription(e.target.value);
                        setValidationError(null);
                        bumpPulse();
                      }}
                      placeholder="e.g., Neighborhood sourdough bakery and morning pickup subscription, or B2B software that helps dental clinics fill cancelled slots."
                      className="w-full px-4 py-3 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="biz-name-quick"
                        className="block text-xs font-semibold text-[#6E5A4C] mb-1"
                      >
                        Business name (optional)
                      </label>
                      <input
                        id="biz-name-quick"
                        type="text"
                        value={businessName}
                        onChange={(e) => {
                          setBusinessName(e.target.value);
                          bumpPulse();
                        }}
                        placeholder="e.g., CrumbCraft Bakery"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="biz-category-quick"
                        className="block text-xs font-semibold text-[#6E5A4C] mb-1"
                      >
                        Category / Industry (optional)
                      </label>
                      <input
                        id="biz-category-quick"
                        type="text"
                        value={industry}
                        onChange={(e) => {
                          setIndustry(e.target.value);
                          bumpPulse();
                        }}
                        placeholder="e.g., Specialty Coffee, Dental Clinic, SaaS"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Stage */}
                <div>
                  <span className="block text-sm font-bold text-[#1E1412] mb-2">
                    2. Where are you right now? *
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {STAGE_OPTIONS.map((opt) => {
                      const active = stage === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setStage(opt.value);
                            bumpPulse();
                          }}
                          className={`text-left p-3.5 rounded-xl transition-all cursor-pointer ${
                            active
                              ? 'border-2 border-[#1E1412] bg-[#D7192F] text-[#FFF4E2] shadow-[3px_3px_0px_#1E1412]'
                              : 'border border-[#CFC0AA] bg-white text-[#1E1412] hover:bg-[#F4E7D2]'
                          }`}
                        >
                          <div className="font-display font-black text-xl uppercase">
                            {opt.label}
                          </div>
                          <div
                            className={`text-xs mt-0.5 leading-snug ${
                              active ? 'text-[#FFF4E2]/90' : 'text-[#6E5A4C]'
                            }`}
                          >
                            {opt.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Customer & Market */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="target-customer"
                      className="block text-sm font-bold text-[#1E1412] mb-1.5"
                    >
                      3. Who is your customer? *
                    </label>
                    <input
                      id="target-customer"
                      type="text"
                      value={targetCustomer}
                      onChange={(e) => {
                        setTargetCustomer(e.target.value);
                        setValidationError(null);
                        bumpPulse();
                      }}
                      placeholder="e.g., Busy parents, indie studios"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="geography"
                      className="block text-sm font-bold text-[#1E1412] mb-1.5"
                    >
                      Market / City *
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="geography"
                        type="text"
                        value={geography}
                        onChange={(e) => {
                          setGeography(e.target.value);
                          bumpPulse();
                        }}
                        placeholder="e.g., Brooklyn NY, Austin TX, Global"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLocationEditor((v) => !v)}
                        className="px-3 py-2.5 rounded-xl border border-[#1E1412] bg-[#F4E7D2] hover:bg-[#FFE6E9] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                        <span>{showLocationEditor ? 'Hide Map' : 'Pin Map'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {showLocationEditor && (
                  <LocationPickerMap
                    value={location}
                    detectedLocation={extractedSite?.detectedLocation}
                    geographyFallback={geography}
                    onChange={(nextLoc, cityText) => {
                      setLocation(nextLoc);
                      if (cityText) setGeography(cityText);
                      bumpPulse();
                    }}
                  />
                )}

                {/* 4. Goal */}
                <div>
                  <label
                    htmlFor="primary-goal"
                    className="block text-sm font-bold text-[#1E1412] mb-1.5"
                  >
                    4. Biggest goal or challenge right now *
                  </label>
                  <input
                    id="primary-goal"
                    type="text"
                    value={primaryGoal}
                    onChange={(e) => {
                      setPrimaryGoal(e.target.value);
                      setValidationError(null);
                      bumpPulse();
                    }}
                    placeholder="e.g., Get first 20 paying customers, stand out from nearby competitors"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                  />
                </div>
              </div>

              {validationError && (
                <p className="text-sm font-semibold text-[#D7192F]" role="alert">
                  {validationError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (validateEssentials()) setStep('optional');
                  }}
                  className="jammie-btn-secondary px-4 py-3 rounded-xl text-sm font-bold cursor-pointer"
                >
                  Add Budget & Social Context
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (validateEssentials()) setStep('confirm');
                  }}
                  className="jammie-btn-primary px-6 py-3 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Review & Investigate</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {step === 'optional' && (
            <>
              <div>
                <h2 className="font-display text-3xl font-black uppercase text-[#1E1412]">
                  Optional sharpness boosters
                </h2>
                <p className="text-sm text-[#6E5A4C] mt-1">
                  Skip anything you do not have yet. Budget helps Jammie size your 30-day plan realistically.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="biz-budget"
                    className="block text-sm font-bold text-[#1E1412] mb-1.5"
                  >
                    Monthly marketing / test budget
                  </label>
                  <input
                    id="biz-budget"
                    type="text"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    placeholder="e.g., $0 organic, $500/mo, $3k/mo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="biz-social"
                    className="block text-sm font-bold text-[#1E1412] mb-1.5"
                  >
                    Social handle or community
                  </label>
                  <input
                    id="biz-social"
                    type="text"
                    value={socialLinks}
                    onChange={(e) => setSocialLinks(e.target.value)}
                    placeholder="e.g., @crumbcraft on Instagram / LinkedIn"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFC0AA] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80] focus:outline-none focus:border-[#D7192F] focus:ring-2 focus:ring-[#D7192F]/20"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('essentials')}
                  className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  Back to Essentials
                </button>
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="jammie-btn-primary px-6 py-3 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Confirm Summary</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {step === 'confirm' && (
            <>
              <div>
                <h2 className="font-display text-3xl font-black uppercase text-[#1E1412]">
                  Does Jammie have this right?
                </h2>
                <p className="text-sm text-[#6E5A4C] mt-1">
                  Review your snapshot before Jammie maps nearby rivals and unlocks your Five Entry Gates.
                </p>
              </div>

              <div className="jammie-card-cream-soft rounded-2xl p-5 space-y-3 text-sm">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs font-bold text-[#D7192F] uppercase">
                  <span>{stage} stage</span>
                  <span>·</span>
                  <span>{geography}</span>
                  {industry && (
                    <>
                      <span>·</span>
                      <span>{industry}</span>
                    </>
                  )}
                  {businessName && (
                    <>
                      <span>·</span>
                      <span>{businessName}</span>
                    </>
                  )}
                </div>

                <div>
                  <div className="text-xs font-mono font-bold text-[#6E5A4C] uppercase">
                    What you do
                  </div>
                  <p className="font-medium text-[#1E1412] mt-0.5">
                    {businessDescription}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="text-xs font-mono font-bold text-[#6E5A4C] uppercase">
                      Target customer
                    </div>
                    <p className="text-[#1E1412] mt-0.5">{targetCustomer}</p>
                  </div>
                  <div>
                    <div className="text-xs font-mono font-bold text-[#6E5A4C] uppercase">
                      Primary goal
                    </div>
                    <p className="text-[#1E1412] mt-0.5">{primaryGoal}</p>
                  </div>
                </div>

                {location && (
                  <div className="pt-2 border-t border-[#DFCBB1] text-xs space-y-1">
                    <div className="font-mono font-bold text-[#1E1412] inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                      <span>
                        {location.operationModel.replace('_', ' ')} ·{' '}
                        {location.formattedAddress || location.cityRegion}
                      </span>
                    </div>
                    {typeof location.lat === 'number' && typeof location.lng === 'number' && (
                      <div className="font-mono text-[11px] text-[#6E5A4C] tabular-nums">
                        Pinned at {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                      </div>
                    )}
                  </div>
                )}

                {extractedSite && (
                  <div className="pt-2 border-t border-[#DFCBB1]">
                    <div className="text-xs font-mono font-bold text-[#1E1412] inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1F7A3A]" aria-hidden="true" />
                      <span>Website read: {extractedSite.title}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('essentials')}
                  disabled={isSubmitting}
                  className="jammie-btn-secondary px-4 py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50"
                >
                  Edit Details
                </button>

                <button
                  type="button"
                  onClick={handleLaunch}
                  disabled={isSubmitting}
                  className="jammie-btn-primary px-7 py-3.5 rounded-xl font-display font-extrabold text-xl tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Starting Investigation...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      <span>Start Jammie Investigation</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
