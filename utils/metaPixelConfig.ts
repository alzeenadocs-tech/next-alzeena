/**
 * Runtime check to see if Meta Pixel should be disabled
 * This allows disabling the pixel without rebuilding, even if build-time value was true
 * 
 * Checks in order:
 * 1. Meta tag: <meta name="disable-meta-pixel" content="true" />
 * 2. Global variable: window.DISABLE_META_PIXEL = true
 * 3. localStorage: localStorage.setItem("DISABLE_META_PIXEL", "true")
 * 
 * @returns true if Meta Pixel should be disabled at runtime
 */
export function isMetaPixelDisabledAtRuntime(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  // Check for meta tag override: <meta name="disable-meta-pixel" content="true" />
  const metaTag = document.querySelector('meta[name="disable-meta-pixel"]');
  if (metaTag && metaTag.getAttribute("content") === "true") {
    return true;
  }

  // Check for global variable override: window.DISABLE_META_PIXEL = true
  if ((window as any).DISABLE_META_PIXEL === true) {
    return true;
  }

  // Check localStorage override
  try {
    if (localStorage.getItem("DISABLE_META_PIXEL") === "true") {
      return true;
    }
  } catch (e) {
    // localStorage might not be available
  }

  return false;
}

/**
 * Check if Meta Pixel should be active (combines build-time and runtime checks)
 * @param buildTimeActive - The build-time value from ACTIVE_META_PIXEL
 * @returns true if pixel should be active, false otherwise
 */
export function shouldLoadMetaPixel(buildTimeActive: boolean): boolean {
  if (!buildTimeActive) {
    return false;
  }
  
  // If build-time says active, check runtime overrides
  return !isMetaPixelDisabledAtRuntime();
}

