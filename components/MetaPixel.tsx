import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";
import { ACTIVE_META_PIXEL } from "../config/slider";
import { shouldLoadMetaPixel } from "../utils/metaPixelConfig";

declare global {
  interface Window {
    fbq: any;
  }
}

export default function MetaPixel() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [shouldLoad, setShouldLoad] = useState(ACTIVE_META_PIXEL);

  // Runtime check to disable Meta Pixel (overrides build-time value)
  // This allows disabling the pixel without rebuilding
  useEffect(() => {
    setShouldLoad(shouldLoadMetaPixel(ACTIVE_META_PIXEL));
  }, []);

  // Only render if Meta Pixel should be loaded
  // Note: ACTIVE_META_PIXEL is determined at build time from NEXT_PUBLIC_ACTIVE_META_PIXEL
  // Runtime overrides can disable it via meta tag, window.DISABLE_META_PIXEL, or localStorage
  if (!shouldLoad) {
    return null;
  }

  // Get Facebook Pixel ID - শুধুমাত্র environment variable থেকে
  // API (pageInfo.fb_pixel_id) থেকে কখনো নেবে না
  const pixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID || null;
  
  // If no pixel ID is provided, don't render
  if (!pixelId) {
    return null;
  }

  // Optional test event code (build-time env NEXT_PUBLIC_FB_TEST_EVENT_CODE).
  // When set, browser events (PageView/ViewContent) go to Meta Test Events
  // tab for verification. Remove the env var and rebuild after testing —
  // test events do not count toward ads optimization.
  const testEventCode = (process.env.NEXT_PUBLIC_FB_TEST_EVENT_CODE || "").trim();
  const fbqInitCall = testEventCode
    ? "fbq('init', '" + pixelId + "', { test_event_code: '" + testEventCode + "' });"
    : "fbq('init', '" + pixelId + "');";

  useEffect(() => {
    // Track page view when route changes
    if (typeof window !== "undefined" && window.fbq) {
      window.fbq("track", "PageView");
    }
  }, [pathname, searchParams]);

  return (
    <>
      <Script
        id="fb-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            ${fbqInitCall}
            fbq('track', 'PageView');
          `,
        }}
      />
      <noscript>
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
