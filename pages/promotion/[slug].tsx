import { useRouter } from "next/router";
import { useContext, useEffect, useState, useRef } from "react";
import Head from "next/head";
import Script from "next/script";
import { BASE_URL } from "../../config/api";
import { buildGtmItemFromProduct, pushViewItemEvent } from "../../utils/gtm";
import { getPromotionUnitPrice } from "../../utils/promotionPricing";
import { PromotionPageResponse } from "../../types/promotion";
import CountdownTimer from "../../components/promotion/CountdownTimer";
import PromotionBanner from "../../components/promotion/PromotionBanner";
import YouTubeSection from "../../components/promotion/YouTubeSection";
import WinnersGallery from "../../components/promotion/WinnersGallery";
import PromotionalSection from "../../components/promotion/PromotionalSection";
import ImageCarousel from "../../components/promotion/ImageCarousel";
import InvestmentSection from "../../components/promotion/InvestmentSection";
import PromotionCheckout from "../../components/promotion/PromotionCheckout";
import { storeUTMParams } from "../../utils/utmTracking";
import { ACTIVE_META_PIXEL } from "../../config/slider";
import { PageInfoContext } from "../../components/Layout";

// Declare global interfaces for pixels
declare global {
  interface Window {
    fbq: any;
    ttq: any;
  }
}

// Pixel tracking functions - these will be updated to use runtime check
// Note: These functions are called before the component mounts, so they use build-time check
// The script injection below uses the runtime check
const trackPageView = () => {
  // Facebook Pixel - Only track if Meta Pixel is active
  
  
  // TikTok Pixel
  if (typeof window !== "undefined" && window.ttq) {
    window.ttq.page();
  }
};

const trackPurchase = (value: number, currency: string = "BDT", contentId?: string) => {
  // Facebook Pixel - Only track if Meta Pixel is active
  if (ACTIVE_META_PIXEL && typeof window !== "undefined" && window.fbq) {
    window.fbq("track", "Purchase", {
      value: value,
      currency: currency,
      content_ids: contentId ? [contentId] : undefined,
    });
  }
  
  // TikTok Pixel
  if (typeof window !== "undefined" && window.ttq) {
    window.ttq.track("Purchase", {
      value: value,
      currency: currency,
      content_id: contentId,
    });
  }
};

function isPopupEnabled(value: unknown) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function hasFreeDelivery(value: unknown) {
  return value === true || value === 1 || value === "1" || value === "true";
}

export default function PromotionPage() {
  const router = useRouter();
  const pageInfo = useContext(PageInfoContext);
  const { slug } = router.query;
  const [data, setData] = useState<PromotionPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [popupVisible, setPopupVisible] = useState(false);
  
  // Note: Meta Pixel is now handled by MetaPixel component in _app.tsx
  // This ensures single source of truth across entire site
  const checkoutRef = useRef<HTMLDivElement>(null);
  const lastViewedPromotionSlugRef = useRef<string | null>(null);

  useEffect(() => {
    storeUTMParams();
    // Track page view after a short delay to ensure pixels are loaded
    setTimeout(() => {
      trackPageView();
    }, 1000);
  }, []);

  useEffect(() => {
    if (!slug) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${BASE_URL}/public/api/promotion/page/product/${slug}`
        );
        if (!response.ok) {
          throw new Error("Failed to fetch promotion data");
        }
        const result = await response.json();
        setData(result);
      } catch (err: any) {
        console.error("Error fetching promotion:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [slug]);

  useEffect(() => {
    const firstProduct = data?.product_list?.[0];
    const currentSlug = typeof slug === "string" ? slug : "";
    if (!firstProduct || !currentSlug) return;
    if (lastViewedPromotionSlugRef.current === currentSlug) return;
    lastViewedPromotionSlugRef.current = currentSlug;
    const price = getPromotionUnitPrice(
      firstProduct,
      1,
      data?.promotion_page?.quantity_price_rules || []
    );
    const item = buildGtmItemFromProduct(firstProduct, {
      price,
      quantity: 1,
      variant: "",
      index: 0,
    });
    pushViewItemEvent([item], price);
        // Facebook ViewContent (browser). Purchase is server-side (Conversions API).
    if (ACTIVE_META_PIXEL && typeof window !== "undefined" && window.fbq) {
      const contentId = (firstProduct as any).id ?? (firstProduct as any).product_id;
      window.fbq("track", "ViewContent", {
        content_ids: contentId ? [String(contentId)] : [],
        content_type: "product",
        value: price,
        currency: "BDT",
      });
    }
  }, [data, slug]);

  useEffect(() => {
    setPopupVisible(false);

    const popupEnabled = isPopupEnabled(data?.promotion_page.enable_popup);
    const popupText = data?.promotion_page.popup_text?.trim();

    if (!popupEnabled || !popupText) return;

    const timer = window.setTimeout(() => {
      setPopupVisible(true);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [data?.promotion_page.enable_popup, data?.promotion_page.popup_text, slug]);

  const scrollToCheckout = () => {
    const productSection = document.getElementById("product-section");
    if (productSection) {
      // Get the element's position
      const elementPosition = productSection.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset;
      
      // Scroll to the exact top of the product section
      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
  };

  const handlePopupOrder = () => {
    setPopupVisible(false);
    scrollToCheckout();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading promotion...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-red-600 mb-4">Error</h1>
          <p className="text-gray-600 mb-4">
            {error || "Failed to load promotion page"}
          </p>
          <button
            onClick={() => router.push("/")}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const { promotion_page, product_list } = data;
  const config = promotion_page.config;
  const whatsappNumber =
    pageInfo?.seller_phone?.split("/")[0]?.replace(/\D/g, "") || "8801822437038";
  const whatsappPromptText = promotion_page.whatsapp_prompt_text?.trim();
  const whatsappLink = whatsappPromptText
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappPromptText)}`
    : `https://wa.me/${whatsappNumber}`;
  const callLink = `tel:+${whatsappNumber}`;

  return (
    <>
      <Head>
        <title>{promotion_page.title}</title>
        <meta name="description" content={promotion_page.description} />
        <meta property="og:title" content={promotion_page.title} />
        <meta property="og:description" content={promotion_page.description} />
        <meta property="og:type" content="website" />
      </Head>

      {/* 
        Meta Pixel removed from here - now handled by MetaPixel component in _app.tsx
        This ensures single source of truth for pixel across entire site
        MetaPixel component will handle both regular and promotion pages
      */}

      {/* TikTok Pixel */}
      {process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID && (
        <Script
          id="tiktok-pixel-promotion"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function (w, d, t) {
                w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
                var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
                ;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};

                ttq.load('${process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID}');
                ttq.page();
              }(window, document, 'ttq');
            `,
          }}
        />
      )}

      <div className="min-h-screen bg-white">
        {/* Countdown Timer */}
        {config.countdown.enabled && (
          <CountdownTimer
            targetDate={config.countdown.target_date}
            title={config.countdown.title}
          />
        )}

        {/* Main Promotion Banner */}
        {config.promotion.enabled && (
          <PromotionBanner
            title1={config.promotion.title_1}
            title2={config.promotion.title_2}
            giftEmoji={config.promotion.gift_emoji}
            ctaText={config.promotion.cta_text}
            onCtaClick={scrollToCheckout}
            whatsappLink={whatsappLink}
            callLink={callLink}
          />
        )}

        {/* YouTube Video Section */}
        {config.youtube.enabled && (
          <YouTubeSection
            videoId={config.youtube.video_id}
            title={config.youtube.title}
            ctaText={config.youtube.cta_text}
            onCtaClick={scrollToCheckout}
          />
        )}

        {/* Winners Gallery */}
        {config.winners_gallery.enabled && (
          <WinnersGallery
            title={config.winners_gallery.title}
            subtitle={config.winners_gallery.subtitle}
            winners={config.winners_gallery.winners}
            ctaText={config.winners_gallery.cta_text}
            onCtaClick={scrollToCheckout}
          />
        )}

        {/* Promotional Section */}
        {config.promotional_section.enabled && (
          <PromotionalSection
            imagePath={config.promotional_section.image_path}
            title={config.promotional_section.title}
            description={config.promotional_section.description}
            ctaText={config.promotional_section.cta_text}
            onCtaClick={scrollToCheckout}
          />
        )}

        {/* Image Carousel (Customer Reviews) */}
        {config.image_carousel.enabled && (
          <ImageCarousel
            title={config.image_carousel.title}
            subtitle={config.image_carousel.subtitle}
            images={config.image_carousel.images}
          />
        )}

        {/* Investment Section */}
        {config.investment_section.enabled && (
          <InvestmentSection
            title={config.investment_section.title}
            description={config.investment_section.description}
            ctaText={config.investment_section.cta_text}
            onCtaClick={scrollToCheckout}
          />
        )}

        {/* Checkout Section */}
        {config.checkout_section.enabled && (
          <div ref={checkoutRef}>
            <PromotionCheckout
              products={product_list}
              orderInstructions={promotion_page.checkout_section_order_instructions}
              deliveryCharge={promotion_page.checkout_section_delivery_charge}
              deliveryText={promotion_page.checkout_section_delivery_text}
              promotionSlug={typeof slug === "string" ? slug : ""}
              promotionalBannerTitle={
                promotion_page.checkout_section_promotional_banner_title
              }
              promotionalBannerSubtitle={
                promotion_page.checkout_section_promotional_banner_subtitle
              }
              isFreeDelivery={hasFreeDelivery(promotion_page.is_free_delevery)}
              quantityPriceRules={promotion_page.quantity_price_rules || []}
              whatsappPromptText={promotion_page.whatsapp_prompt_text}
            />
          </div>
        )}

        {popupVisible && (
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
            onClick={() => setPopupVisible(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="promotion-popup-title"
              className="relative w-full max-w-[420px] rounded-2xl bg-white p-6 text-center text-slate-950 shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPopupVisible(false)}
                aria-label="Close popup"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl leading-none text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
              >
                &times;
              </button>
              <h2 id="promotion-popup-title" className="mb-3 text-[22px] font-bold text-slate-950">
                বিশেষ অফার
              </h2>
              <p className="whitespace-pre-line text-base leading-7 text-slate-700">
                {promotion_page.popup_text}
              </p>
              <button
                type="button"
                onClick={handlePopupOrder}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-red-600 to-pink-600 px-5 py-3.5 text-base font-bold text-white shadow-[0_8px_22px_rgba(220,38,38,0.35)] transition hover:-translate-y-0.5 hover:from-red-700 hover:to-pink-700"
              >
                অর্ডার করুন
              </button>
            </div>
          </div>
        )}

        {/* Floating Order Button */}
        <button
          onClick={scrollToCheckout}
          className="fixed bottom-6 right-6 bg-gradient-to-r from-red-600 to-pink-600 text-white px-4 py-2.5 rounded-full shadow-2xl hover:from-red-700 hover:to-pink-700 transition-all transform hover:scale-110 z-50 font-semibold text-sm flex items-center gap-2"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          অর্ডার করুন
        </button>

        {/* Footer Note */}
        {/* <div className="bg-gray-900 text-white text-center py-8 px-4">
          <p className="text-lg mb-2">
            📞 যেকোনো সমস্যার জন্য আমাদের সাথে যোগাযোগ করুন
          </p>
          <p className="text-2xl font-bold">০১৮২২৪৩৭০৩৮</p>
        </div> */}
      </div>
    </>
  );
}
