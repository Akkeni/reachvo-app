import { _ISO_ALPHA2_CODES } from '@/lib/constants';

// V8/Node Intl-based display name lookup map
const _COUNTRY_NAME_TO_CODE = ((): Map<string, string> => {
  const map = new Map<string, string>();
  try {
    const fmt = new Intl.DisplayNames(['en'], { type: 'region' });
    for (const code of _ISO_ALPHA2_CODES) {
      const name = fmt.of(code);
      if (name) {
        map.set(name.toLowerCase(), code);
      }
    }
  } catch {
    // Safely degrade if Intl is not available
  }
  return map;
})();

const GEOCONTEXT_API_BASE_URL = process.env.GEOCONTEXT_API_BASE_URL || 'https://nominatim.openstreetmap.org/search';
const GEOCONTEXT_USER_AGENT = process.env.GEOCONTEXT_USER_AGENT || 'Reachvo-App/1.0';

// City/State heuristic helpers from constants
import {
  US_CITIES_AND_STATES,
  UK_CITIES,
  CA_CITIES,
  DE_CITIES,
  FR_CITIES,
  NL_CITIES,
  ES_CITIES,
  IE_CITIES,
  IN_CITIES,
  SG_CITIES,
  JP_CITIES
} from '@/lib/constants';

/**
 * Extracts an ISO 3166-1 alpha-2 country code from a free-text location string
 * and/or raw metadata locale context.
 */
export async function deriveCountryCode(location: string | null | undefined, rawMetadata?: unknown): Promise<string | null> {
  const loc = location ? location.trim() : '';

  // 1. Try Nominatim Geocoding API first
  if (loc) {
    try {
      const cleanedLoc = loc
        .replace(/Metropolitan Area/gi, '')
        .replace(/Area/gi, '')
        .replace(/Greater/gi, '')
        .trim();

      const response = await fetch(
        `${GEOCONTEXT_API_BASE_URL}?q=${encodeURIComponent(cleanedLoc)}&format=json&addressdetails=1&limit=1`,
        {
          headers: {
            'User-Agent': GEOCONTEXT_USER_AGENT
          }
        }
      );

      if (response.ok) {
        const data = (await response.json()) as Array<{ address?: { country_code?: string } }>;
        if (data && data.length > 0 && data[0].address?.country_code) {
          return data[0].address.country_code.toUpperCase();
        }
      }
    } catch (err) {
      console.warn('[deriveCountryCode] Geocoding API call failed:', err);
    }
  }

  // 2. Try static name mapping / patterns if Nominatim failed
  if (loc) {
    const bareCodeMatch = loc.match(/(?:^|[\s,/])([A-Z]{2})(?:[\s,/]|$)/);
    if (bareCodeMatch) {
      const candidate = bareCodeMatch[1];
      if (_ISO_ALPHA2_CODES.includes(candidate)) {
        return candidate;
      }
    }

    const lowerLoc = loc.toLowerCase();
    let bestCode: string | null = null;
    let bestLen = 0;
    for (const [name, code] of _COUNTRY_NAME_TO_CODE) {
      if (lowerLoc.includes(name) && name.length > bestLen) {
        bestLen = name.length;
        bestCode = code;
      }
    }
    if (bestCode) {
      return bestCode;
    }

    if (US_CITIES_AND_STATES.some(keyword => lowerLoc.includes(keyword))) {
      return 'US';
    }
    if (UK_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'GB';
    }
    if (CA_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'CA';
    }
    if (DE_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'DE';
    }
    if (FR_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'FR';
    }
    if (NL_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'NL';
    }
    if (ES_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'ES';
    }
    if (IE_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'IE';
    }
    if (IN_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'IN';
    }
    if (SG_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'SG';
    }
    if (JP_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'JP';
    }
  }

  // 3. Fall back to locale only if everything else failed
  if (rawMetadata) {
    const meta = rawMetadata as Record<string, unknown>;
    const specifics = meta.specifics as Record<string, unknown> | undefined;
    const defaultLocale = specifics?.default_locale || meta.default_locale;
    if (typeof defaultLocale === 'string') {
      const parts = defaultLocale.split(/[-_]/);
      const parsedCode = parts[parts.length - 1]?.toUpperCase();
      if (parsedCode && _ISO_ALPHA2_CODES.includes(parsedCode)) {
        if (parsedCode === 'US') {
          const lowerLoc = loc.toLowerCase();
          const hasUSIndicator =
            !loc ||
            lowerLoc.includes('usa') ||
            lowerLoc.includes('united states') ||
            /(?:^|[\s,/])(us|usa)(?:[\s,/]|$)/i.test(loc) ||
            US_CITIES_AND_STATES.some(keyword => lowerLoc.includes(keyword));

          if (hasUSIndicator) {
            return 'US';
          }
        } else {
          return parsedCode;
        }
      }
    }
  }

  return null;
}
