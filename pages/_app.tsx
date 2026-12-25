import type { AppProps } from "next/app";
import Head from "next/head";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import { Provider, useDispatch } from "react-redux";
import Clarity from "../components/Clarity";
import Layout, { PageInfoContext } from "../components/Layout";
import MetaPixel from "../components/MetaPixel";
import TikTokPixel from "../components/TikTokPixel";
import GTM from "../components/GTM";
import { setCartItems } from "../store/cartSlice";
import { store } from "../store/store";
import { storeUTMParams } from "../utils/utmTracking";
import { SLIDER_PAGE_ID, FB_DOMAIN_VERIFICATION } from "../config/slider";
import { BASE_URL } from "../config/api";
import "../styles/globals.css";

function CartRehydrator() {
  const dispatch = useDispatch();
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("cart_items");
      if (stored) {
        dispatch(setCartItems(JSON.parse(stored)));
      }
    }
  }, [dispatch]);
  return null;
}

function UTMTracker() {
  useEffect(() => {
    // Store UTM parameters on every page load
    storeUTMParams();
  }, []);
  return null;
}

function RouteChangeLoader() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleStart = (url: string) => {
      // avoid flashing when re-navigating to same path
      if (url !== router.asPath) setLoading(true);
    };
    const handleDone = () => setLoading(false);

    router.events.on("routeChangeStart", handleStart);
    router.events.on("routeChangeComplete", handleDone);
    router.events.on("routeChangeError", handleDone);

    return () => {
      router.events.off("routeChangeStart", handleStart);
      router.events.off("routeChangeComplete", handleDone);
      router.events.off("routeChangeError", handleDone);
    };
  }, [router]);

  if (!loading) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999]">
      <div className="h-1 bg-transparent overflow-hidden">
        <div className="h-full w-1/2 bg-red-600 route-loading-bar" />
      </div>
    </div>
  );
}

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  
  // Standalone landing pages render without the main site chrome.
  const isPromotionPage =
    router.pathname.startsWith('/promotion/') ||
    router.pathname.startsWith('/offer/');

  // Provide PageInfo for promotion pages (since they don't use Layout)
  function PromotionPageInfoProvider({ children }: { children: ReactNode }) {
    const [pageInfo, setPageInfo] = useState<any>(null);
    useEffect(() => {
      async function fetchPageInfo() {
        try {
          const res = await fetch(`${BASE_URL}/public/api/page/details/${SLIDER_PAGE_ID}`);
          const data = await res.json();
          setPageInfo(data);
        } catch (e) {
          setPageInfo(null);
        }
      }
      fetchPageInfo();
    }, []);
    return (
      <PageInfoContext.Provider value={pageInfo}>
        {pageInfo?.favicon ? (
          <Head>
            <link rel="icon" href={pageInfo.favicon} />
          </Head>
        ) : null}
        {children}
      </PageInfoContext.Provider>
    );
  }

  return (
    <Provider store={store}>
      <Head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet" />
        {FB_DOMAIN_VERIFICATION && (
          <meta
            name="facebook-domain-verification"
            content={FB_DOMAIN_VERIFICATION}
          />
        )}
        {/* 
          QUICK FIX: To disable Meta Pixel immediately without rebuild, uncomment the meta tag below.
          This will disable the pixel at runtime even if build-time value was true.
          For permanent fix, set NEXT_PUBLIC_ACTIVE_META_PIXEL=false in .env and rebuild.
        */}
        {/* 
        <meta name="disable-meta-pixel" content="true" />
        */}
      </Head>
      <RouteChangeLoader />
      <CartRehydrator />
      <UTMTracker />
      <MetaPixel />
      <TikTokPixel />
      <GTM />
      <Clarity />
      {isPromotionPage ? (
        // Promotion pages are standalone without main layout but need PageInfo
        <PromotionPageInfoProvider>
          <Component {...pageProps} />
        </PromotionPageInfoProvider>
      ) : (
        // Regular pages use the main layout
        <Layout>
          <Component {...pageProps} />
        </Layout>
      )}
    </Provider>
  );
}
