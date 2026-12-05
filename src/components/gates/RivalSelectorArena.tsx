import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Compass, Map as MapIcon, Radar } from 'lucide-react';
import { trackEvent } from '../../lib/analytics.ts';
import type {
  CompetitorDeepIntel,
  CompetitorItem,
  FounderProfile,
} from '../../types/jammie.ts';
import { CompetitorIntelPanel } from '../CompetitorIntelPanel.tsx';

interface RivalSelectorArenaProps {
  profile: FounderProfile;
  competitors: CompetitorItem[];
  onEnrichCompetitor: (competitorId: string, deepIntel: CompetitorDeepIntel) => void;
  onAskJammieAbout: (competitor: CompetitorItem) => void;
}

type ArenaMode = 'orbit' | 'map';

export function RivalSelectorArena({
  profile,
  competitors,
  onEnrichCompetitor,
  onAskJammieAbout,
}: RivalSelectorArenaProps) {
  const normalizedCompetitors = useMemo(
    () =>
      competitors.map((c, idx) => ({
        ...c,
        id: c.id || `comp-${idx + 1}`,
      })),
    [competitors]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    normalizedCompetitors[0]?.id ?? null
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mode, setMode] = useState<ArenaMode>('orbit');
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);

  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (
      normalizedCompetitors.length > 0 &&
      !normalizedCompetitors.some((c) => c.id === selectedId)
    ) {
      setSelectedId(normalizedCompetitors[0].id ?? null);
    }
  }, [normalizedCompetitors, selectedId]);

  const activeId = hoveredId || selectedId;
  const inspectedCompetitor = useMemo(
    () =>
      normalizedCompetitors.find((c) => c.id === activeId) ??
      normalizedCompetitors.find((c) => c.id === selectedId) ??
      normalizedCompetitors[0] ??
      null,
    [normalizedCompetitors, activeId, selectedId]
  );

  const hasMapCoordinates = useMemo(
    () =>
      typeof profile.location?.lat === 'number' ||
      normalizedCompetitors.some(
        (c) => typeof c.lat === 'number' && typeof c.lng === 'number'
      ),
    [profile.location, normalizedCompetitors]
  );

  // Lightweight optional 2D geographic pin map (replaces legacy 3D towers cleanly)
  useEffect(() => {
    if (mode !== 'map') return;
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
  }, [mode, normalizedCompetitors, profile, inspectedCompetitor?.id]);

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

  // Compute radial orbit positions around center (50%, 50%)
  const orbitNodes = useMemo(() => {
    const total = normalizedCompetitors.length;
    return normalizedCompetitors.map((comp, idx) => {
      const angleRad = ((idx / Math.max(total, 1)) * 360 - 90) * (Math.PI / 180);
      const radiusPct = total <= 4 ? 36 : 38;
      return {
        comp,
        leftPct: 50 + radiusPct * Math.cos(angleRad),
        topPct: 50 + radiusPct * Math.sin(angleRad),
      };
    });
  }, [normalizedCompetitors]);

  const categoryRingStyle = (cat: CompetitorItem['category'], active: boolean) => {
    if (active) {
      return 'bg-[#D7192F] text-[#FFF4E2] border-[3px] border-[#FFF4E2] shadow-[0_14px_30px_rgba(215,25,47,0.55)] scale-110 z-20';
    }
    if (cat === 'direct') {
      return 'bg-[#FFF4E2] text-[#1E1412] border-2 border-[#D7192F] hover:scale-105 z-10';
    }
    if (cat === 'indirect') {
      return 'bg-[#281B18] text-[#FFF4E2] border-2 border-[#F5A54A] hover:scale-105 z-10';
    }
    return 'bg-[#160D0C] text-[#D9C9BC] border-2 border-[#6E5A4C] hover:border-[#FFF4E2] hover:scale-105 z-10';
  };

  return (
    <div className="space-y-5">
      {/* Rival Selector Header */}
      <div className="rounded-3xl border-2 border-[#3F2D28] bg-[#281B18] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF8FA3] inline-flex items-center gap-1.5">
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>
              Spill 02 · Rival Selector · {profile.location?.cityRegion || profile.geography}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-[#FFF4E2] leading-none">
            Compare your business against each orbiting rival.
          </h1>
        </div>

        {hasMapCoordinates && (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#160D0C] border border-[#3F2D28] p-1 shrink-0 self-start">
            <button
              type="button"
              onClick={() => {
                setMode('orbit');
                trackEvent('landscape_view_switched', { mode: 'orbit' });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === 'orbit'
                  ? 'bg-[#D7192F] text-[#FFF4E2]'
                  : 'text-[#D9C9BC] hover:text-[#FFF4E2]'
              }`}
            >
              <Radar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rival Orbit</span>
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
      </div>

      {/* Main Two-Column Arena: Orbit Selector Left + Comparison Panel Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Orbital Rival Selector (or Area Map) */}
        <div className="lg:col-span-6 space-y-4">
          {mode === 'orbit' ? (
            <div className="rounded-3xl border-2 border-[#3F2D28] bg-[radial-gradient(circle_at_50%_50%,rgba(215,25,47,0.22),rgba(22,13,12,0.98)_74%)] p-5 sm:p-6">
              {normalizedCompetitors.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="font-display text-2xl font-black uppercase text-[#FFF4E2]">
                    No verified rivals found yet
                  </p>
                  <p className="text-xs text-[#D9C9BC] max-w-sm mx-auto">
                    Re-run live research with a website URL or city location to populate local and category rivals.
                  </p>
                </div>
              ) : (
                <>
                  {/* DESKTOP / TABLET RADIAL ORBIT */}
                  <div className="hidden sm:block relative w-full h-[460px]">
                    <svg
                      viewBox="0 0 100 100"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      aria-hidden="true"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="37"
                        fill="none"
                        stroke="rgba(255,244,226,0.14)"
                        strokeWidth="0.4"
                        strokeDasharray="1.4 1.4"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="21"
                        fill="none"
                        stroke="rgba(255,143,163,0.12)"
                        strokeWidth="0.3"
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
                            strokeWidth={active ? '0.85' : '0.35'}
                            strokeDasharray={active ? undefined : '1.2 1.2'}
                          />
                        );
                      })}
                    </svg>

                    {/* Center: Your Business Medallion */}
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-36 h-36 rounded-full border-[3px] border-[#1E1412] bg-gradient-to-br from-[#FFF4E2] to-[#F4E7D2] text-[#1E1412] shadow-[0_14px_34px_rgba(215,25,47,0.45)] flex flex-col items-center justify-center text-center p-3">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D7192F]">
                        Your Center
                      </span>
                      <span className="font-display text-xl font-black uppercase leading-tight mt-0.5 line-clamp-2">
                        {profile.businessName || 'Your Brand'}
                      </span>
                    </div>

                    {/* Orbiting Rival Seals */}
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
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-[124px] h-[124px] rounded-full px-3 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF8FA3] ${categoryRingStyle(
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
                            <span className="font-mono text-[9px] opacity-75 mt-1 tabular-nums">
                              {comp.distanceKm} km
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* MOBILE CLUSTER FALLBACK */}
                  <div className="sm:hidden space-y-4">
                    <div className="mx-auto w-32 h-32 rounded-full border-[3px] border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] flex flex-col items-center justify-center text-center p-3 shadow-[0_10px_24px_rgba(215,25,47,0.4)]">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
                        Your Center
                      </span>
                      <span className="font-display text-lg font-black uppercase leading-tight mt-0.5 line-clamp-2">
                        {profile.businessName || 'Your Brand'}
                      </span>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2.5">
                      {normalizedCompetitors.map((comp) => {
                        const isActive = inspectedCompetitor?.id === comp.id;
                        return (
                          <button
                            key={comp.id}
                            type="button"
                            onClick={() => {
                              setSelectedId(comp.id ?? null);
                              setEnrichError(null);
                              trackEvent('competitor_inspected', {
                                source: 'orbit_mobile',
                              });
                            }}
                            className={`px-4 py-3 rounded-full text-xs font-extrabold cursor-pointer transition-all min-h-[44px] ${categoryRingStyle(
                              comp.category,
                              isActive
                            )}`}
                          >
                            {comp.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Subtle Legend */}
              <div className="mt-3 pt-3 border-t border-[#3F2D28] flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-[#D9C9BC]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFF4E2] border border-[#D7192F]" />
                  Direct Rival
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#281B18] border border-[#F5A54A]" />
                  Indirect Alternative
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#160D0C] border border-[#6E5A4C]" />
                  Status Quo
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border-2 border-[#3F2D28] bg-[#160D0C] overflow-hidden">
              <div ref={mapRef} className="w-full h-[460px]" />
            </div>
          )}
        </div>

        {/* Right: Detailed A–E Comparison Lens */}
        <div className="lg:col-span-6">
          <CompetitorIntelPanel
            competitor={inspectedCompetitor}
            profile={profile}
            isEnriching={isEnriching}
            enrichError={enrichError}
            onRequestDeepAnalysis={(c) => void handleRequestDeepAnalysis(c)}
            onAskJammieAbout={onAskJammieAbout}
          />
        </div>
      </div>
    </div>
  );
}
