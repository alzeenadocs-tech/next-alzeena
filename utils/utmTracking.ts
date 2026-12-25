// UTM Tracking Utility Functions
import { UTMParams } from "../types";

/**
 * Get UTM parameters from URL
 */
export function getUTMParams(): UTMParams {
  if (typeof window === 'undefined') {
    return {};
  }

  const urlParams = new URLSearchParams(window.location.search);
  const utmParams = {
    utm_source: urlParams.get('utm_source') || undefined,
    utm_medium: urlParams.get('utm_medium') || undefined,
    utm_campaign: urlParams.get('utm_campaign') || undefined,
    utm_term: urlParams.get('utm_term') || undefined,
    utm_content: urlParams.get('utm_content') || undefined,
  };
  
  console.log('URL UTM Params:', utmParams); // Debug log
  return utmParams;
}

/**
 * Get UTM source from URL parameters
 */
export function getUTMSource(): string | undefined {
  const utmParams = getUTMParams();
  return utmParams.utm_source;
}

/**
 * Store UTM parameters in session storage
 */
export function storeUTMParams(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const utmParams = getUTMParams();
  const hasUTMParams = Object.values(utmParams).some(param => param !== undefined);
  
  if (hasUTMParams) {
    sessionStorage.setItem('utmParams', JSON.stringify(utmParams));
    console.log('UTM Params stored:', utmParams); // Debug log
  }
}

/**
 * Get stored UTM parameters from session storage
 */
export function getStoredUTMParams(): UTMParams {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const stored = sessionStorage.getItem('utmParams');
    console.log('Raw stored UTM data:', stored); // Debug log
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Error parsing stored UTM params:', error);
    return {};
  }
}

/**
 * Get stored UTM source
 */
export function getStoredUTMSource(): string | undefined {
  const utmParams = getStoredUTMParams();
  console.log('Stored UTM Params:', utmParams); // Debug log
  return utmParams.utm_source;
}

/**
 * Get effective UTM parameters by combining current URL params with stored params.
 * Current URL values take precedence when present.
 */
export function getEffectiveUTMParams(): UTMParams {
  const currentParams = getUTMParams();
  const storedParams = getStoredUTMParams();

  return {
    utm_source: currentParams.utm_source || storedParams.utm_source,
    utm_medium: currentParams.utm_medium || storedParams.utm_medium,
    utm_campaign: currentParams.utm_campaign || storedParams.utm_campaign,
    utm_term: currentParams.utm_term || storedParams.utm_term,
    utm_content: currentParams.utm_content || storedParams.utm_content,
  };
}

/**
 * Clear stored UTM parameters
 */
export function clearUTMParams(): void {
  if (typeof window === 'undefined') {
    return;
  }
  
  sessionStorage.removeItem('utmParams');
}
