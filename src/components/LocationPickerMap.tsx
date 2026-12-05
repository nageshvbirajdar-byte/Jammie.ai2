import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Building2,
  Check,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';
import type {
  ConfirmedLocation,
  DetectedSiteLocation,
  LocationBranch,
  OperationModel,
} from '../types/jammie.ts';

interface SearchCandidate {
  label: string;
  formattedAddress: string;
  cityRegion: string;
  country: string;
  lat: number;
  lng: number;
  placeType: string;
}

interface LocationPickerMapProps {
  value: ConfirmedLocation | null;
  detectedLocation?: DetectedSiteLocation | null;
  geographyFallback: string;
  onChange: (next: ConfirmedLocation, geographyText: string) => void;
}

const MODEL_OPTIONS: Array<{
  value: OperationModel;
  label: string;
  hint: string;
}> = [
  {
    value: 'single_location',
    label: 'Single Location',
    hint: 'One physical storefront, studio, or office',
  },
  {
    value: 'multi_location',
    label: 'Multi-Branch',
    hint: 'Multiple stores, clinics, or regional hubs',
  },
  {
    value: 'service_area',
    label: 'Service Area',
    hint: 'Mobile or local delivery covering a metro area',
  },
  {
    value: 'online_only',
    label: 'Online / Global',
    hint: 'Digital or remote product without local foot traffic',
  },
];

function createFounderPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'jammie-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#D7192F;border:3px solid #FFF4E2;box-shadow:0 6px 16px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;">
      <div style="width:8px;height:8px;border-radius:9999px;background:#1E1412;"></div>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function LocationPickerMap({
  value,
  detectedLocation,
  geographyFallback,
  onChange,
}: LocationPickerMapProps) {
  const [searchText, setSearchText] = useState(
    value?.formattedAddress || value?.cityRegion || ''
  );
  const [candidates, setCandidates] = useState<SearchCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReversing, setIsReversing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showMapCanvas, setShowMapCanvas] = useState(
    (value?.operationModel ?? 'single_location') !== 'online_only'
  );
  const [newBranchInput, setNewBranchInput] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const currentModel: OperationModel =
    value?.operationModel ??
    (detectedLocation?.operationModelGuess &&
    detectedLocation.operationModelGuess !== 'unknown'
      ? detectedLocation.operationModelGuess
      : 'single_location');

  const currentLat =
    value?.lat ?? detectedLocation?.coordinates?.lat ?? 40.7128;
  const currentLng =
    value?.lng ?? detectedLocation?.coordinates?.lng ?? -74.006;
  const hasPinnedCoords =
    typeof value?.lat === 'number' && typeof value?.lng === 'number';

  useEffect(() => {
    if (value?.formattedAddress || value?.cityRegion) {
      setSearchText(value.formattedAddress || value.cityRegion);
    }
  }, [value?.formattedAddress, value?.cityRegion]);

  // Mount / update Leaflet interactive map when visible
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !showMapCanvas || currentModel === 'online_only') {
      return;
    }

    if (!mapInstanceRef.current) {
      const map = L.map(container, {
        center: [currentLat, currentLng],
        zoom: hasPinnedCoords ? 13 : 11,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        {
          attribution: '&copy; OpenStreetMap &copy; CARTO',
          maxZoom: 19,
        }
      ).addTo(map);

      const marker = L.marker([currentLat, currentLng], {
        draggable: true,
        icon: createFounderPinIcon(),
      }).addTo(map);

      const handlePinMove = async (lat: number, lng: number) => {
        setIsReversing(true);
        setStatusMessage(null);
        try {
          const res = await fetch(
            `/api/location/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
          );
          const data = (await res.json()) as {
            ok: boolean;
            location: SearchCandidate | null;
          };
          const resolvedCity =
            data.location?.cityRegion ||
            geographyFallback ||
            `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
          const formattedAddress =
            data.location?.formattedAddress || resolvedCity;

          const next: ConfirmedLocation = {
            operationModel: currentModel,
            formattedAddress,
            cityRegion: resolvedCity,
            country: data.location?.country,
            lat,
            lng,
            serviceAreas: value?.serviceAreas,
            branches: value?.branches,
            confirmedByFounder: true,
            detectedFromUrl: Boolean(value?.detectedFromUrl),
            detectionConfidence: value?.detectionConfidence,
          };
          setSearchText(formattedAddress);
          onChange(next, resolvedCity);
          trackEvent('location_confirmed', {
            source: 'map_pin',
            model: currentModel,
          });
        } catch {
          const fallbackCity =
            value?.cityRegion ||
            geographyFallback ||
            `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
          onChange(
            {
              operationModel: currentModel,
              formattedAddress: fallbackCity,
              cityRegion: fallbackCity,
              lat,
              lng,
              serviceAreas: value?.serviceAreas,
              branches: value?.branches,
              confirmedByFounder: true,
              detectedFromUrl: Boolean(value?.detectedFromUrl),
            },
            fallbackCity
          );
        } finally {
          setIsReversing(false);
        }
      };

      map.on('click', (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        void handlePinMove(e.latlng.lat, e.latlng.lng);
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        void handlePinMove(pos.lat, pos.lng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;

      window.setTimeout(() => map.invalidateSize(), 120);
    } else {
      mapInstanceRef.current.setView([currentLat, currentLng], hasPinnedCoords ? 13 : 11, {
        animate: true,
      });
      markerRef.current?.setLatLng([currentLat, currentLng]);
    }
  }, [showMapCanvas, currentModel, currentLat, currentLng, hasPinnedCoords]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [showMapCanvas, currentModel]);

  const handleSearchLocation = async () => {
    const q = searchText.trim();
    if (q.length < 2) return;
    setIsSearching(true);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/location/search?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as {
        ok: boolean;
        results: SearchCandidate[];
        message?: string;
      };
      setCandidates(data.results ?? []);
      if (!data.results?.length) {
        setStatusMessage(
          data.message ||
            'No exact map match found. Try a city name or click the map directly.'
        );
      }
    } catch {
      setStatusMessage('Location search failed. You can click directly on the map.');
    } finally {
      setIsSearching(false);
    }
  };

  const selectCandidate = (cand: SearchCandidate) => {
    setCandidates([]);
    setSearchText(cand.label || cand.formattedAddress);
    const nextModel =
      currentModel === 'online_only' ? 'single_location' : currentModel;
    setShowMapCanvas(true);
    const next: ConfirmedLocation = {
      operationModel: nextModel,
      formattedAddress: cand.formattedAddress,
      cityRegion: cand.cityRegion,
      country: cand.country,
      lat: cand.lat,
      lng: cand.lng,
      serviceAreas: value?.serviceAreas,
      branches: value?.branches,
      confirmedByFounder: true,
      detectedFromUrl: false,
    };
    onChange(next, cand.cityRegion);
    trackEvent('location_confirmed', { source: 'search', model: nextModel });
  };

  const handleConfirmDetected = () => {
    if (!detectedLocation) return;
    const model: OperationModel =
      detectedLocation.operationModelGuess !== 'unknown'
        ? detectedLocation.operationModelGuess
        : 'single_location';
    const city =
      detectedLocation.cityRegion ||
      detectedLocation.primaryAddress ||
      geographyFallback ||
      'Confirmed Location';
    const branches: LocationBranch[] = detectedLocation.branches.map((b, i) => ({
      label: i === 0 ? 'Primary Location' : `Branch ${i + 1}`,
      address: b,
    }));

    const next: ConfirmedLocation = {
      operationModel: model,
      formattedAddress: detectedLocation.primaryAddress || city,
      cityRegion: city,
      country: detectedLocation.country,
      lat: detectedLocation.coordinates?.lat,
      lng: detectedLocation.coordinates?.lng,
      serviceAreas: detectedLocation.serviceAreas,
      branches: branches.length ? branches : undefined,
      confirmedByFounder: true,
      detectedFromUrl: true,
      detectionConfidence: detectedLocation.confidence,
    };
    setShowMapCanvas(model !== 'online_only');
    setSearchText(next.formattedAddress || city);
    onChange(next, city);
    trackEvent('location_confirmed', { source: 'url_detected', model });
  };

  const handleModelSelect = (model: OperationModel) => {
    const nextShow = model !== 'online_only';
    setShowMapCanvas(nextShow);
    const city =
      value?.cityRegion ||
      detectedLocation?.cityRegion ||
      geographyFallback ||
      (model === 'online_only' ? 'Global / Online' : '');

    onChange(
      {
        operationModel: model,
        formattedAddress:
          model === 'online_only' ? undefined : value?.formattedAddress,
        cityRegion: city || 'Global / Online',
        country: value?.country,
        lat: model === 'online_only' ? undefined : value?.lat,
        lng: model === 'online_only' ? undefined : value?.lng,
        serviceAreas: value?.serviceAreas,
        branches: value?.branches,
        confirmedByFounder: Boolean(value?.confirmedByFounder || model === 'online_only'),
        detectedFromUrl: Boolean(value?.detectedFromUrl),
        detectionConfidence: value?.detectionConfidence,
      },
      city || 'Global / Online'
    );
  };

  const addBranch = () => {
    const clean = newBranchInput.trim();
    if (!clean) return;
    const existing = value?.branches ?? [];
    const nextBranches = [
      ...existing,
      { label: `Branch ${existing.length + 1}`, address: clean },
    ];
    setNewBranchInput('');
    onChange(
      {
        ...(value ?? {
          operationModel: 'multi_location',
          cityRegion: geographyFallback || clean,
          confirmedByFounder: true,
          detectedFromUrl: false,
        }),
        operationModel: 'multi_location',
        branches: nextBranches,
        confirmedByFounder: true,
      },
      value?.cityRegion || geographyFallback || clean
    );
  };

  const removeBranch = (index: number) => {
    const nextBranches = (value?.branches ?? []).filter((_, i) => i !== index);
    if (!value) return;
    onChange(
      {
        ...value,
        branches: nextBranches,
      },
      value.cityRegion
    );
  };

  return (
    <div className="rounded-2xl border-2 border-[#1E1412] bg-[#F4E7D2] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#D7192F]" aria-hidden="true" />
          <span className="font-display font-bold text-lg text-[#1E1412]">
            Business Location & Footprint
          </span>
        </div>
        {value?.confirmedByFounder && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#1F7A3A] uppercase">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Confirmed</span>
          </span>
        )}
      </div>

      {/* URL-Detected Location Banner */}
      {detectedLocation && (
        <div className="rounded-xl border border-[#1E1412] bg-[#FFF9F0] p-3.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono font-bold uppercase text-[#B3122A]">
              Site Location Check · {detectedLocation.confidence} confidence
            </span>
            {detectedLocation.operationModelGuess !== 'unknown' && (
              <span className="font-mono text-[#6E5A4C] uppercase">
                {detectedLocation.operationModelGuess.replace('_', ' ')}
              </span>
            )}
          </div>
          <p className="text-[#1E1412] leading-snug">
            {detectedLocation.detectionNote}
          </p>
          {!value?.confirmedByFounder &&
            (detectedLocation.primaryAddress ||
              detectedLocation.cityRegion ||
              detectedLocation.serviceAreas.length > 0) && (
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmDetected}
                  className="px-3 py-1.5 rounded-lg border border-[#1E1412] bg-[#D7192F] text-[#FFF4E2] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Confirm Detected Location</span>
                </button>
              </div>
            )}
        </div>
      )}

      {/* Operation Model Selector */}
      <div>
        <span className="block font-mono text-[11px] font-bold uppercase text-[#6E5A4C] mb-1.5">
          How your business operates
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MODEL_OPTIONS.map((opt) => {
            const active = currentModel === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleModelSelect(opt.value)}
                className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1E1412] bg-[#1E1412] text-[#FFF4E2]'
                    : 'border-[#DFCBB1] bg-[#FFF9F0] text-[#1E1412] hover:border-[#1E1412]'
                }`}
              >
                <div className="font-bold text-xs">{opt.label}</div>
                <div
                  className={`text-[11px] mt-0.5 leading-tight ${
                    active ? 'text-[#FF8FA3]' : 'text-[#6E5A4C]'
                  }`}
                >
                  {opt.hint}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search + Interactive Map (for local/regional/multi-branch businesses) */}
      {currentModel !== 'online_only' ? (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#6E5A4C] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSearchLocation();
                  }
                }}
                placeholder="Search street address, neighborhood, or city..."
                aria-label="Search business location"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412] placeholder:text-[#9D8C80]"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSearchLocation()}
              disabled={isSearching || searchText.trim().length < 2}
              className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSearching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Find Location</span>
            </button>
          </div>

          {candidates.length > 0 && (
            <div className="rounded-xl border-2 border-[#1E1412] bg-white divide-y divide-[#DFCBB1] overflow-hidden">
              {candidates.map((cand, idx) => (
                <button
                  key={`${cand.lat}-${cand.lng}-${idx}`}
                  type="button"
                  onClick={() => selectCandidate(cand)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#FFF4E2] transition-colors cursor-pointer flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#1E1412]">
                      {cand.label}
                    </div>
                    <div className="text-[11px] text-[#6E5A4C] line-clamp-1">
                      {cand.formattedAddress}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-[#6E5A4C] shrink-0">
                    {cand.placeType}
                  </span>
                </button>
              ))}
            </div>
          )}

          {statusMessage && (
            <p className="text-xs font-medium text-[#B3122A]">{statusMessage}</p>
          )}

          {/* Interactive Leaflet Map */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#6E5A4C]">
              <span>
                Click map or drag pin to confirm exact neighborhood
              </span>
              {isReversing ? (
                <span className="text-[#D7192F] font-bold">Resolving pin...</span>
              ) : hasPinnedCoords ? (
                <span className="tabular-nums text-[#1E1412] font-semibold">
                  {value!.lat!.toFixed(4)}, {value!.lng!.toFixed(4)}
                </span>
              ) : (
                <span>No pin dropped yet</span>
              )}
            </div>
            <div
              ref={mapContainerRef}
              className="h-[220px] w-full rounded-xl border-2 border-[#1E1412] overflow-hidden relative z-10"
              aria-label="Interactive location picker map"
            />
          </div>

          {/* Multi-location branch list */}
          {currentModel === 'multi_location' && (
            <div className="rounded-xl border border-[#DFCBB1] bg-white p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E1412]">
                <Building2 className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                <span>Branches / Additional Locations</span>
              </div>
              {(value?.branches ?? []).length > 0 && (
                <div className="space-y-1.5">
                  {(value?.branches ?? []).map((b, i) => (
                    <div
                      key={`${b.label}-${i}`}
                      className="flex items-center justify-between gap-2 text-xs bg-[#F4E7D2] px-3 py-1.5 rounded-lg"
                    >
                      <span className="truncate">
                        <strong>{b.label}:</strong> {b.address || 'Confirmed'}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeBranch(i)}
                        aria-label={`Remove ${b.label}`}
                        className="text-[#6E5A4C] hover:text-[#D7192F] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBranchInput}
                  onChange={(e) => setNewBranchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addBranch();
                    }
                  }}
                  placeholder="Add another branch city or street address..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-[#DFCBB1] text-xs bg-[#FFF9F0]"
                />
                <button
                  type="button"
                  onClick={addBranch}
                  className="px-3 py-1.5 rounded-lg border border-[#1E1412] bg-[#FFF4E2] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-[#DFCBB1] bg-white p-3.5 flex items-center gap-2.5 text-xs text-[#6E5A4C]">
          <Globe className="w-4 h-4 text-[#D7192F] shrink-0" aria-hidden="true" />
          <span>
            Online / Global selected — Jammie will map digital category competitors rather than physical neighborhood storefronts.
          </span>
        </div>
      )}
    </div>
  );
}
