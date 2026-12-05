import type {
  JammieAnalyticsEventName,
  JammieAnalyticsPayload,
} from '../types/jammie.ts';

const STORAGE_KEY = 'jammie_analytics_events';
const REF_STORAGE_KEY = 'jammie_ref';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    __jammieEvents?: JammieAnalyticsPayload[];
  }
}

export function captureReferralFromUrl(search?: string): string | null {
  if (typeof window === 'undefined') return null;
  const query = search ?? window.location.search;
  const params = new URLSearchParams(query);
  const ref = params.get('ref');
  if (ref) {
    const clean = ref.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    if (clean) {
      try {
        window.sessionStorage.setItem(REF_STORAGE_KEY, clean);
      } catch {
        // Ignore storage errors
      }
      return clean;
    }
  }
  try {
    return window.sessionStorage.getItem(REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function captureShareIdFromUrl(search?: string): string | null {
  if (typeof window === 'undefined') return null;
  const query = search ?? window.location.search;
  const params = new URLSearchParams(query);
  const raw = params.get('share');
  if (!raw) return null;
  const clean = raw.trim();
  return /^[a-zA-Z0-9_-]{4,24}$/.test(clean) ? clean : null;
}

export function sanitizeMetadata(
  metadata?: Record<string, string | number | boolean>
): Record<string, string | number | boolean> | undefined {
  if (!metadata) return undefined;
  const forbiddenKeys = new Set([
    'name',
    'firstName',
    'founderName',
    'businessName',
    'businessDescription',
    'websiteUrl',
    'email',
    'phone',
    'user',
    'product',
    'socialLinks',
  ]);
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(metadata)) {
    if (!forbiddenKeys.has(k)) {
      clean[k] = v;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function trackEvent(
  eventName: JammieAnalyticsEventName,
  metadata?: Record<string, string | number | boolean>
): JammieAnalyticsPayload {
  const ref = typeof window !== 'undefined' ? captureReferralFromUrl() : null;
  const payload: JammieAnalyticsPayload = {
    eventName,
    timestamp: new Date().toISOString(),
    ref,
    metadata: sanitizeMetadata(metadata),
  };

  if (typeof window !== 'undefined') {
    window.__jammieEvents = window.__jammieEvents ?? [];
    window.__jammieEvents.push(payload);

    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event: eventName,
        ref,
        ...payload.metadata,
      });
    }

    try {
      const existingRaw = window.localStorage.getItem(STORAGE_KEY);
      const existing: JammieAnalyticsPayload[] = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      existing.push(payload);
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(existing.slice(-100))
      );
    } catch {
      // Ignore storage errors
    }

    window.dispatchEvent(
      new CustomEvent('jammie_analytics', { detail: payload })
    );

    const body = JSON.stringify(payload);
    try {
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.sendBeacon === 'function'
      ) {
        const blob = new Blob([body], { type: 'application/json' });
        const sent = navigator.sendBeacon('/api/events', blob);
        if (sent) return payload;
      }
      void fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {
        // Non-blocking
      });
    } catch {
      // Non-blocking
    }
  }

  return payload;
}

export function getRecordedEvents(): JammieAnalyticsPayload[] {
  if (typeof window === 'undefined') return [];
  if (window.__jammieEvents && window.__jammieEvents.length > 0) {
    return window.__jammieEvents;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as JammieAnalyticsPayload[]) : [];
  } catch {
    return [];
  }
}
