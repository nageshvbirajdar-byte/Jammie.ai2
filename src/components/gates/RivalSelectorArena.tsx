import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  LayoutGrid,
  Map as MapIcon,
  Radar,
} from 'lucide-react';
import { trackEvent } from '../../lib/analytics.ts';
import type {
  CompetitorDeepIntel,
  CompetitorItem,
  FounderProfile,
} from '../../types/jammie.ts';
import { CompetitorIntelPanel } from '../CompetitorIntelPanel.tsx';
import { CrackJarPrompt, EvidenceBadge, OriginBadge, SourceLinkChip } from './GateHelpers.tsx';

interface RivalSelectorArenaProps {
  profile: FounderProfile;
  competitors: CompetitorItem[];
  defaultExpandedComparison?: boolean;
  onEnrichCompetitor: (competitorId: string, deepIntel: CompetitorDeepIntel) => void;
  onAskJammieAbout: (competitor: CompetitorItem) => void;
  onGoToNextSpill?: () => void;
  onGoToPrevSpill?: () => void;
  onBackToOverview?: () => void;
  onCrackJar?: () => void;
}

type CategoryFilter = 'all' | 'direct' | 'indirect' | 'status_quo';
type ArenaMode = 'arena' | 'map';

export function RivalSelectorArena({
  profile,
  competitors,
  defaultExpandedComparison = false,
  onEnrichCompetitor,
  onAskJammieAbout,
  onGoToNextSpill,
  onGoToPrevSpill,
  onBackToOverview,
  onCrackJar,
}: RivalSelectorArenaProps) {
  const normalizedCompetitors = useMemo(
    () =>
      competitors.map((c, idx) => ({
        ...c,
        id: c.id || `comp-${idx + 1}`,
      })),
    [competitors]
  );

  const [filter, setFilter] = useState<CategoryFilter>('all');
  const filteredCompetitors = useMemo(
    () =>
      filter === 'all'
        ? normalizedCompetitors
        : normalizedCompetitors.filter((c) => c.category === filter),
    [normalizedCompetitors, filter]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    normalizedCompetitors[0]?.id ?? null
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mode, setMode] = useState<ArenaMode>('arena');
  const [showComparison, setShowComparison] = useState(defaultExpandedComparison);
  const [showEvidence, setShowEvidence] = useState(false);
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);

  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const pool = filteredCompetitors.length > 0 ? filteredCompetitors : normalizedCompetitors;
    if (pool.length > 0 && !pool.some((c) => c.id === selectedId)) {
      setSelectedId(pool[0].id ?? null);
    }
  }, [filteredCompetitors, normalizedCompetitors, selectedId]);

  const activeId = hoveredId || selectedId;
  const inspectedCompetitor = useMemo(
    () =>
      normalizedCompetitors.find((c) => c.id === activeId) ??
      filteredCompetitors[0] ??
      normalizedCompetitors[0] ??
      null,
    [normalizedCompetitors, filteredCompetitors, activeId]
  );

  const hasMapCoordinates = useMemo(
    () =>
      typeof profile.location?.lat === 'number' ||
      normalizedCompetitors.some(
        (c) => typeof c.lat === 'number' && typeof c.lng === 'number'
      ),
    [profile.location, normalizedCompetitors]
  );

  useEffect(() => {
    if (!showComparison || mode !== 'map') return;
    const container = mapRef.current;
    if (!container) return;

    const geocodedComps = normalizedCompetitors.filter(
      (c) => typeof c.lat === 'number' && typeof c.lng === 'number'
    );
    const hasFounder =
      typeof profile.location?.lat === 'number' &&
      typeof profile.location?.lng === 'number';

    const centerLat = profile.location?.lat ?? geocodedComps[0]?.lat ?? 40.7128;
    const centerLng = profile.location?.lng ?? geocodedComps[0]?.lng ?? -74.006;

    const map = L.map(container, {
      center: [centerLat, centerLng],
      zoom: 12,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const bounds: L.LatLngTuple[] = [];

    if (hasFounder) {
      bounds.push([centerLat, centerLng]);
      const youIcon = L.divIcon({
        className: 'jammie-map-pin',
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:#D7192F;border:3px solid #FFF4E2;box-shadow:0 4px 12px rgba(0,0,0,0.6);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      L.marker([centerLat, centerLng], { icon: youIcon })
        .addTo(map)
        .bindPopup(
          `<strong>${profile.businessName || 'Your Business'}</strong><br/>${
            profile.location?.cityRegion || profile.geography
          }`
        );
    }

    for (const comp of geocodedComps) {
      const isSel = comp.id === inspectedCompetitor?.id;
      const color =
        comp.category === 'direct'
          ? '#D7192F'
          : comp.category === 'indirect'
            ? '#F5A54A'
            : '#FFF4E2';
      bounds.push([comp.lat!, comp.lng!]);
      const compIcon = L.divIcon({
        className: 'jammie-map-pin',
        html: `<div style="width:${isSel ? 22 : 16}px;height:${
          isSel ? 22 : 16
        }px;border-radius:9999px;background:${color};border:2px solid #1E1412;box-shadow:0 3px 10px rgba(0,0,0,0.6);"></div>`,
        iconSize: [isSel ? 22 : 16, isSel ? 22 : 16],
        iconAnchor: [isSel ? 11 : 8, isSel ? 11 : 8],
      });
      const marker = L.marker([comp.lat!, comp.lng!], { icon: compIcon }).addTo(map);
      marker.on('click', () => {
        setSelectedId(comp.id ?? null);
        setEnrichError(null);
        trackEvent('competitor_inspected', { source: '2d_map' });
      });
      marker.bindTooltip(comp.name, { direction: 'top' });
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }

    mapInstanceRef.current = map;
    window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [showComparison, mode, normalizedCompetitors, profile, inspectedCompetitor?.id]);

  const handleRequestDeepAnalysis = async (comp: CompetitorItem) => {
    const compId = comp.id || comp.name;
    setIsEnriching(true);
    setEnrichError(null);
    try {
      const res = await fetch('/api/competitors/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, competitor: comp }),
      });
      const data = (await res.json()) as {
        deepIntel?: CompetitorDeepIntel;
        message?: string;
      };
      if (!res.ok || !data.deepIntel) {
        setEnrichError(
          data.message || 'Live deep teardown unavailable right now.'
        );
      } else {
        onEnrichCompetitor(compId, data.deepIntel);
      }
    } catch {
      setEnrichError('Network error running deep teardown.');
    } finally {
      setIsEnriching(false);
    }
  };

  // Compute radial 3D arena positions for up to 5 rivals around Founder Jar center
  const displayRivals = filteredCompetitors.slice(0, 5);
  const orbitNodes = useMemo(() => {
    const total = displayRivals.length;
    return displayRivals.map((comp, idx) => {
      const angleRad = ((idx / Math.max(total, 1)) * 360 - 90) * (Math.PI / 180);
      const radiusX = total <= 3 ? 34 : 36;
      const radiusY = total <= 3 ? 32 : 35;
      return {
        comp,
        leftPct: 50 + radiusX * Math.cos(angleRad),
        topPct: 50 + radiusY * Math.sin(angleRad),
      };
    });
  }, [displayRivals]);

  const categoryStyles = (cat: CompetitorItem['category'], active: boolean) => {
    if (active) {
      return 'bg-[#D7192F] text-[#FFF4E2] border-[3px] border-[#FFF4E2] shadow-[0_14px_28px_rgba(215,25,47,0.55),0_4px_0_#120B0A] scale-110 z-20';
    }
    if (cat === 'direct') {
      return 'bg-[#FFF4E2] text-[#1E1412] border-2 border-[#D7192F] shadow-[0_8px_18px_rgba(0,0,0,0.4)] hover:scale-105 z-10';
    }
    if (cat === 'indirect') {
      return 'bg-[#281B18] text-[#FFF4E2] border-2 border-[#F5A54A] shadow-[0_8px_18px_rgba(0,0,0,0.4)] hover:scale-105 z-10';
    }
    return 'bg-[#160D0C] text-[#D9C9BC] border-2 border-[#6E5A4C] hover:border-[#FFF4E2] hover:scale-105 z-10';
  };

  return (
    <div className="jammie-card-cream rounded-[2.2rem] p-6 sm:p-9 space-y-6">
      {/* 1. Chapter Eyebrow + One Clear Question */}
      <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#D7192F] inline-flex items-center gap-1.5">
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>
              Spill 02 · The Rivals · {profile.location?.cityRegion || profile.geography}
            </span>
          </span>
          {inspectedCompetitor && (
            <EvidenceBadge
              tag={inspectedCompetitor.tag}
              confidence={inspectedCompetitor.confidence}
              compact
            />
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.94]">
          What are people choosing instead of you?
        </h1>
      </div>

      {/* 2. Main 3D Visual Metaphor: 3D Jam Arena Stage */}
      <div className="perspective-stage">
        <div
          style={{
            transform: 'rotateX(6deg)',
            transformStyle: 'preserve-3d',
          }}
          className="rounded-3xl border-[3px] border-[#1E1412] bg-[radial-gradient(circle_at_50%_48%,rgba(215,25,47,0.28),rgba(22,13,12,0.98)_74%)] p-5 sm:p-6 shadow-[0_22px_48px_rgba(18,11,10,0.45),6px_6px_0px_#D7192F] space-y-4"
        >
          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                ['all', 'All Alternatives'],
                ['direct', 'Direct'],
                ['indirect', 'Indirect'],
                ['status_quo', 'Status Quo'],
              ] as Array<[CategoryFilter, string]>
            ).map(([cat, label]) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer border transition-colors ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2]'
                      : 'bg-[#1E1412] text-[#D9C9BC] border-[#3F2D28] hover:border-[#FF8FA3]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {displayRivals.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-display text-2xl font-black uppercase text-[#FFF4E2]">
                No alternatives in this filter
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="font-mono text-xs text-[#FF8FA3] underline cursor-pointer"
              >
                Show all alternatives
              </button>
            </div>
          ) : (
            <>
              {/* Desktop 3D Arena */}
              <div className="hidden sm:block relative w-full h-[350px]">
                <svg
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="50"
                    cy="50"
                    rx="36"
                    ry="34"
                    fill="none"
                    stroke="rgba(255,244,226,0.16)"
                    strokeWidth="0.45"
                    strokeDasharray="1.4 1.4"
                  />
                  {orbitNodes.map(({ comp, leftPct, topPct }) => {
                    const active = inspectedCompetitor?.id === comp.id;
                    return (
                      <line
                        key={comp.id}
                        x1="50"
                        y1="50"
                        x2={leftPct}
                        y2={topPct}
                        stroke={active ? '#FF8FA3' : 'rgba(255,244,226,0.18)'}
                        strokeWidth={active ? '0.9' : '0.35'}
                      />
                    );
                  })}
                </svg>

                {/* Center: Founder Jam Jar Medallion */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-32 h-32 rounded-full border-[3px] border-[#1E1412] bg-gradient-to-br from-[#FFFDF8] to-[#F4E7D2] text-[#1E1412] shadow-[0_14px_30px_rgba(215,25,47,0.48)] flex flex-col items-center justify-center text-center p-2.5">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#D7192F]">
                    Your Jar
                  </span>
                  <span className="font-display text-lg font-black uppercase leading-tight mt-0.5 line-clamp-2">
                    {profile.businessName || 'Your Brand'}
                  </span>
                </div>

                {/* Rival Jam / Toast Tokens */}
                {orbitNodes.map(({ comp, leftPct, topPct }) => {
                  const isActive = inspectedCompetitor?.id === comp.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(comp.id ?? null);
                        setEnrichError(null);
                        trackEvent('competitor_inspected', { source: 'orbit' });
                      }}
                      onMouseEnter={() => setHoveredId(comp.id ?? null)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setSelectedId(comp.id ?? null)}
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-[118px] h-[118px] rounded-full px-3 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF8FA3] ${categoryStyles(
                        comp.category,
                        isActive
                      )}`}
                    >
                      <span className="font-mono text-[9px] font-bold uppercase opacity-80">
                        {comp.category.replace('_', ' ')}
                      </span>
                      <span className="font-display text-base font-black uppercase leading-tight mt-1 line-clamp-2">
                        {comp.name}
                      </span>
                      {typeof comp.distanceKm === 'number' && (
                        <span className="font-mono text-[9px] opacity-75 mt-0.5 tabular-nums">
                          {comp.distanceKm} km
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Arena Pills */}
              <div className="sm:hidden flex flex-wrap justify-center gap-2">
                {displayRivals.map((comp) => {
                  const isActive = inspectedCompetitor?.id === comp.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(comp.id ?? null);
                        setEnrichError(null);
                      }}
                      className={`px-4 py-2.5 rounded-full text-xs font-extrabold cursor-pointer transition-all min-h-[40px] ${categoryStyles(
                        comp.category,
                        isActive
                      )}`}
                    >
                      {comp.name}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. One Clear Readout Sentence */}
      {inspectedCompetitor && (
        <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-4 sm:p-5">
          <p className="text-base sm:text-lg font-extrabold text-[#1E1412] leading-snug">
            {inspectedCompetitor.name}: {inspectedCompetitor.positioning}
          </p>
        </div>
      )}

      {/* 4. Up to 3 Concise Insight Points */}
      {inspectedCompetitor && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
              Closest Alternative
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
              {inspectedCompetitor.name} ({inspectedCompetitor.category.replace('_', ' ')}).{' '}
              {inspectedCompetitor.relevanceReason}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
              Why Customers Choose It
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
              {inspectedCompetitor.strengths}
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#1E1412] bg-[#E9F7EE] p-4 space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A]">
              1 White-Space Opportunity
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
              {inspectedCompetitor.gaps}
            </p>
          </div>
        </div>
      )}

      {/* 5. Progressive Disclosure Toggles: See comparison + Evidence & assumptions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setShowComparison((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>See comparison</span>
          {showComparison ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowEvidence((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Evidence &amp; assumptions</span>
          {showEvidence ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showComparison && (
        <div className="space-y-4">
          {hasMapCoordinates && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1412] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('arena');
                  trackEvent('landscape_view_switched', { mode: 'orbit' });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'arena'
                    ? 'bg-[#D7192F] text-[#FFF4E2]'
                    : 'text-[#D9C9BC] hover:text-[#FFF4E2]'
                }`}
              >
                <Radar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Side-by-Side Lens</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('map');
                  trackEvent('landscape_view_switched', { mode: '2d_map' });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'map'
                    ? 'bg-[#D7192F] text-[#FFF4E2]'
                    : 'text-[#D9C9BC] hover:text-[#FFF4E2]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Area Map</span>
              </button>
            </div>
          )}

          {mode === 'map' && hasMapCoordinates ? (
            <div className="rounded-3xl border-2 border-[#1E1412] bg-[#160D0C] overflow-hidden">
              <div ref={mapRef} className="w-full h-[380px]" />
            </div>
          ) : (
            <CompetitorIntelPanel
              competitor={inspectedCompetitor}
              profile={profile}
              isEnriching={isEnriching}
              enrichError={enrichError}
              onRequestDeepAnalysis={(c) => void handleRequestDeepAnalysis(c)}
              onAskJammieAbout={onAskJammieAbout}
            />
          )}
        </div>
      )}

      {showEvidence && inspectedCompetitor && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 sm:p-5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <OriginBadge
              origin={
                inspectedCompetitor.tag === 'hypothesis'
                  ? 'ai_hypothesis'
                  : 'live_research'
              }
              compact
            />
            {inspectedCompetitor.cityRegion && (
              <span className="font-mono text-[11px] text-[#6E5A4C]">
                Market scope: {inspectedCompetitor.cityRegion}
              </span>
            )}
          </div>
          {inspectedCompetitor.limitationNote && (
            <p className="text-[#3D2E29] leading-relaxed">
              {inspectedCompetitor.limitationNote}
            </p>
          )}
          {(inspectedCompetitor.placeUri || inspectedCompetitor.sourceUrl) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {inspectedCompetitor.sourceUrl && (
                <SourceLinkChip
                  sourceName={inspectedCompetitor.sourceName || inspectedCompetitor.name}
                  sourceUrl={inspectedCompetitor.sourceUrl}
                />
              )}
              {inspectedCompetitor.placeUri && (
                <SourceLinkChip
                  sourceName="Maps Listing"
                  sourceUrl={inspectedCompetitor.placeUri}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. One Clear Main CTA + Subtle Next Spill Navigation */}
      <div className="pt-3 border-t border-[#DFCBB1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {inspectedCompetitor && (
            <button
              type="button"
              onClick={() => {
                if (!showComparison) {
                  setShowComparison(true);
                } else {
                  onAskJammieAbout(inspectedCompetitor);
                }
              }}
              className="jammie-btn-primary px-5 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{showComparison ? 'ASK JAMMIE ABOUT GAP' : 'SEE THE GAP'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          {onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="px-3 py-2.5 rounded-full text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Five Spills</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          {onGoToPrevSpill && (
            <button
              type="button"
              onClick={onGoToPrevSpill}
              className="font-mono text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mirror</span>
            </button>
          )}
          {onGoToNextSpill && (
            <button
              type="button"
              onClick={onGoToNextSpill}
              className="font-mono text-xs font-bold text-[#1E1412] hover:text-[#D7192F] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Go to The Market</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <CrackJarPrompt onCrackJar={onCrackJar} />
    </div>
  );
}
