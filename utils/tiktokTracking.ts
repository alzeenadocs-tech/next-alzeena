// TikTok Pixel Tracking Utilities

declare global {
  interface Window {
    ttq: any;
  }
}

export const tiktokTrack = {
  // Track page view
  page: () => {
    if (typeof window !== "undefined" && window.ttq) {
      window.ttq.page();
    }
  },

  // Track custom events
  track: (eventName: string, parameters?: Record<string, any>) => {
    if (typeof window !== "undefined" && window.ttq) {
      window.ttq.track(eventName, parameters);
    }
  },

  // Track purchase events
  trackPurchase: (value: number, currency: string = "USD", contentId?: string) => {
    if (typeof window !== "undefined" && window.ttq) {
      window.ttq.track("Purchase", {
        value: value,
        currency: currency,
        content_id: contentId,
      });
    }
  },

  // Track add to cart events
  trackAddToCart: (value: number, currency: string = "USD", contentId?: string) => {
    if (typeof window !== "undefined" && window.ttq) {
      window.ttq.track("AddToCart", {
        value: value,
        currency: currency,
        content_id: contentId,
      });
    }
  },

  // Track view content events
  trackViewContent: (contentId: string, value?: number, currency: string = "USD") => {
    if (typeof window !== "undefined" && window.ttq) {
      window.ttq.track("ViewContent", {
        content_id: contentId,
        value: value,
        currency: currency,
      });
    }
  },

  // Track search events
  trackSearch: (query: string, value?: number, currency: string = "USD") => {
    if (typeof window !== "undefined" && window.ttq) {
      window.ttq.track("Search", {
        query: query,
        value: value,
        currency: currency,
      });
    }
  },

  // Check if TikTok pixel is loaded
  isLoaded: (): boolean => {
    return typeof window !== "undefined" && !!window.ttq;
  },
};
