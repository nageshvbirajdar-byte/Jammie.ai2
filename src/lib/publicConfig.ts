import { useEffect, useState } from 'react';
import { sanitizeExternalHref } from './share.ts';

export interface PublicAppConfig {
  waitlistUrl: string | null;
  teamTag: string | null;
}

const DEFAULT_CONFIG: PublicAppConfig = {
  waitlistUrl: null,
  teamTag: null,
};

let cachedConfig: PublicAppConfig | null = null;
let inflightPromise: Promise<PublicAppConfig> | null = null;

export async function fetchPublicConfig(): Promise<PublicAppConfig> {
  if (cachedConfig) return cachedConfig;
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  if (!inflightPromise) {
    inflightPromise = fetch('/api/config')
      .then(async (res) => {
        if (!res.ok) return DEFAULT_CONFIG;
        const json = (await res.json()) as {
          waitlistUrl?: string | null;
          teamTag?: string | null;
        };
        const cleanUrl = json.waitlistUrl
          ? sanitizeExternalHref(json.waitlistUrl) ?? null
          : null;
        const cleanTag =
          typeof json.teamTag === 'string' && json.teamTag.trim()
            ? json.teamTag.trim().slice(0, 48)
            : null;
        const result: PublicAppConfig = {
          waitlistUrl: cleanUrl,
          teamTag: cleanTag,
        };
        cachedConfig = result;
        return result;
      })
      .catch(() => DEFAULT_CONFIG);
  }
  return inflightPromise;
}

export function usePublicConfig(): PublicAppConfig {
  const [config, setConfig] = useState<PublicAppConfig>(
    () => cachedConfig ?? DEFAULT_CONFIG
  );

  useEffect(() => {
    let active = true;
    void fetchPublicConfig().then((next) => {
      if (active) setConfig(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return config;
}

export function formatWaitlistBadgeLabel(config: PublicAppConfig): string | null {
  if (!config.waitlistUrl && !config.teamTag) return null;
  if (config.teamTag && config.waitlistUrl) {
    return `Built with Jammie · ${config.teamTag} →`;
  }
  if (config.waitlistUrl) {
    return 'Built with Jammie · Join the waitlist →';
  }
  return `Built with Jammie · ${config.teamTag}`;
}
