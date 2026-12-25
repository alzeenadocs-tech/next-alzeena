import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import OfferCheckout from "../../components/offer/OfferCheckout";
import OfferBrandingLogo from "../../components/offer/OfferBrandingLogo";
import OfferContentSections from "../../components/offer/OfferContentSections";
import OfferCustomerReviews from "../../components/offer/OfferCustomerReviews";
import OfferGiveaway from "../../components/offer/OfferGiveaway";
import OfferHero from "../../components/offer/OfferHero";
import OfferProducts from "../../components/offer/OfferProducts";
import { OrderItem, ProductSelection } from "../../components/offer/types";
import { PageInfoContext } from "../../components/Layout";
import {
  BASE_URL,
  API_ENDPOINTS,
  getApiUrl,
} from "../../config/api";
import { ACTIVE_META_PIXEL, SELLER_ID, SLIDER_PAGE_ID } from "../../config/slider";
import { PromotionPageResponse, PromotionProduct } from "../../types/promotion";
import { getPromotionUnitPrice } from "../../utils/promotionPricing";
import QuantityRulePopup from "../../components/promotion/QuantityRulePopup";
import {
  buildGtmItemFromProduct,
  pushBeginCheckoutEvent,
  pushOrderPurchaseEvent,
  pushViewItemEvent,
} from "../../utils/gtm";
import { getEffectiveUTMParams, storeUTMParams } from "../../utils/utmTracking";
import { normalizePhoneNumber } from "../../utils/phone";

declare global {
  interface Window {
    fbq: any;
    ttq: any;
  }
}

const SHIPPING_OPTIONS = [
  { label: "Inside Dhaka", value: "inside", charge: 70 },
  { label: "Sub area Dhaka", value: "sub", charge: 120 },
  { label: "Outside Dhaka", value: "outside", charge: 150 },
];

const REVIEW_SEED = [
  {
    name: "Tanvir Ahmed",
    location: "Chattogram",
    text: "Quality is better than expected and the fit is clean. Delivery was fast and the order process was simple.",
  },
  {
    name: "Sadia Islam",
    location: "Sylhet",
    text: "Fabric and finishing look premium in this price range. I would order again for gifting as well.",
  },
  {
    name: "Arif Hasan",
    location: "Rajshahi",
    text: "The product matched the photos and size selection was accurate. Checkout was smooth on mobile.",
  },
];

const STOCK_START_COUNT = 300;
const STOCK_CYCLE_MS = 48 * 60 * 60 * 1000;
const STOCK_STEP_MS = 10 * 60 * 1000;
const LUCKY_DRAW_START_COUNT = 200;

type LiveNotification = {
  title: string;
  product: string;
  time: string;
};

type OrderNotificationItem = {
  id: number;
  user_name?: string | null;
  address?: string | null;
  product_name?: string | null;
};

type OrderNotificationResponse = {
  status?: number;
  data?: OrderNotificationItem[];
};

function getRequestUrl(endpoint: string) {
  if (endpoint.startsWith("http://") || endpoint.startsWith("https://")) {
    return endpoint;
  }
  return getApiUrl(endpoint);
}

function getShippingOptions(isFree: boolean) {
  if (isFree) {
    return [{ label: "Free Delivery", value: "free", charge: 0 }, ...SHIPPING_OPTIONS];
  }
  return SHIPPING_OPTIONS;
}

function normalizePhone(phone: string) {
  return normalizePhoneNumber(phone);
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-BD").format(value);
}

function getOfferCycleSteps() {
  const cycleElapsed = Date.now() % STOCK_CYCLE_MS;
  return Math.floor(cycleElapsed / STOCK_STEP_MS);
}

function getOfferStockCount(cycleSteps: number) {
  return STOCK_START_COUNT - cycleSteps;
}

function getLuckyDrawCount(cycleSteps: number) {
  return LUCKY_DRAW_START_COUNT + cycleSteps;
}

function mapOrderNotification(item: OrderNotificationItem): LiveNotification | null {
  const name = item.user_name?.trim();
  const address = item.address?.trim();
  const productName = item.product_name?.trim();

  if (!name || !productName) {
    return null;
  }

  return {
    title: address ? `${address} থেকে ${name}` : name,
    product: `${productName} অর্ডার করেছে`,
    time: "এইমাত্র",
  };
}

function isPopupEnabled(value: unknown) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function hasFreeDelivery(value: unknown) {
  return value === true || value === 1 || value === "1" || value === "true";
}

function getAvailableDetails(product: PromotionProduct) {
  return product.is_pre_order
    ? product.details.filter((detail) => detail.active)
    : product.details.filter((detail) => detail.active && detail.pro_qty > 0);
}

function buildOrderItems(
  products: PromotionProduct[],
  selections: ProductSelection[]
): OrderItem[] {
  return selections
    .filter((selection) => selection.isSelected && selection.selectedSize)
    .map((selection) => {
      const product = products.find((item) => item.id === selection.productId);
      if (!product) return null;
      const detail = product.details.find(
        (item) => item.size.size_name === selection.selectedSize
      );
      if (!detail) return null;
      return {
        product,
        size: selection.selectedSize,
        size_id: detail.product_size_id,
        product_details_id: detail.id,
        quantity: Math.max(1, selection.quantity),
      };
    })
    .filter((item): item is OrderItem => Boolean(item));
}

function trackPurchase(value: number, contentIds: string[]) {
  if (ACTIVE_META_PIXEL && typeof window !== "undefined" && window.fbq) {
    window.fbq("track", "Purchase", {
      value,
      currency: "BDT",
      content_ids: contentIds,
    });
  }

  if (typeof window !== "undefined" && window.ttq) {
    window.ttq.track("Purchase", {
      value,
      currency: "BDT",
      content_ids: contentIds,
    });
  }
}

export default function OfferPage() {
  const router = useRouter();
  const pageInfo = useContext(PageInfoContext);
  const { slug } = router.query;

  const [data, setData] = useState<PromotionPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selections, setSelections] = useState<ProductSelection[]>([]);
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [shipping, setShipping] = useState("outside");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [countdown, setCountdown] = useState({
    hours: "00",
    minutes: "00",
    seconds: "00",
    expired: false,
  });
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [liveIndex, setLiveIndex] = useState(0);
  const [liveVisible, setLiveVisible] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<LiveNotification[]>([]);
  const [popupVisible, setPopupVisible] = useState(false);
  const [stockCount, setStockCount] = useState(STOCK_START_COUNT);
  const [luckyDrawCount, setLuckyDrawCount] = useState(LUCKY_DRAW_START_COUNT);
  const lastSnapshotKeyRef = useRef("");
  const lastPaidShippingRef = useRef("outside");
  const lastViewedOfferSlugRef = useRef<string | null>(null);

  useEffect(() => {
    storeUTMParams();
  }, []);

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;

    async function fetchOffer() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(
          `${BASE_URL}/public/api/promotion/page/product/${slug}`
        );
        if (!response.ok) {
          throw new Error("Failed to fetch offer data");
        }
        const result: PromotionPageResponse = await response.json();
        if (cancelled) return;
        setData(result);

        const initialSelections = result.product_list.map((product, index) => {
          const available = getAvailableDetails(product);
          return {
            productId: product.id,
            isSelected: index === 0,
            selectedSize: available[0]?.size.size_name || "",
            quantity: 1,
          };
        });
        setSelections(initialSelections);
        const firstSelectedProduct = result.product_list[0];
        setShipping(
          hasFreeDelivery(result.promotion_page.is_free_delevery) ||
            hasFreeDelivery(firstSelectedProduct?.is_free_delivery)
            ? "free"
            : "outside"
        );
      } catch (fetchError: any) {
        if (!cancelled) {
          setError(fetchError.message || "Failed to load offer");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchOffer();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    const firstProduct = data?.product_list?.[0];
    const currentSlug = typeof slug === "string" ? slug : "";
    if (!firstProduct || !currentSlug) return;
    if (lastViewedOfferSlugRef.current === currentSlug) return;
    lastViewedOfferSlugRef.current = currentSlug;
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
  }, [data, slug]);

  useEffect(() => {
    let cancelled = false;

    async function fetchLiveNotifications() {
      try {
        const response = await fetch(`${BASE_URL}/public/api/order/notification`);
        if (!response.ok) {
          throw new Error("Failed to fetch order notifications");
        }

        const result: OrderNotificationResponse = await response.json();
        if (cancelled) return;

        const notifications = (result.data || [])
          .map(mapOrderNotification)
          .filter((item): item is LiveNotification => Boolean(item));

        setLiveNotifications(notifications);
        setLiveIndex(0);
        setLiveVisible(false);
      } catch {
        if (!cancelled) {
          setLiveNotifications([]);
          setLiveVisible(false);
        }
      }
    }

    fetchLiveNotifications();

    return () => {
      cancelled = true;
    };
  }, []);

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

  useEffect(() => {
    if (!data?.promotion_page.config.countdown.enabled) return;

    const target = new Date(
      data.promotion_page.config.countdown.target_date.replace(" ", "T")
    ).getTime();

    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setCountdown({
          hours: "00",
          minutes: "00",
          seconds: "00",
          expired: true,
        });
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setCountdown({
        hours: String(hours).padStart(2, "0"),
        minutes: String(minutes).padStart(2, "0"),
        seconds: String(seconds).padStart(2, "0"),
        expired: false,
      });
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [data]);

  useEffect(() => {
    if (!data?.promotion_page.config.image_carousel.images?.length) return;
    const interval = window.setInterval(() => {
      setCarouselIndex((current) => {
        const total = data.promotion_page.config.image_carousel.images.length;
        return total ? (current + 1) % total : 0;
      });
    }, 2500);
    return () => window.clearInterval(interval);
  }, [data]);

  useEffect(() => {
    const updateOfferCounts = () => {
      const cycleSteps = getOfferCycleSteps();
      setStockCount(getOfferStockCount(cycleSteps));
      setLuckyDrawCount(getLuckyDrawCount(cycleSteps));
    };

    updateOfferCounts();
    const interval = window.setInterval(updateOfferCounts, 60 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let showTimer: number | undefined;
    let hideTimer: number | undefined;

    if (liveNotifications.length === 0) {
      setLiveVisible(false);
      return;
    }

    const showNotification = () => {
      setLiveVisible(true);
      hideTimer = window.setTimeout(() => {
        setLiveVisible(false);
        setLiveIndex((current) => (current + 1) % liveNotifications.length);
        showTimer = window.setTimeout(showNotification, 10000);
      }, 1500);
    };

    showTimer = window.setTimeout(showNotification, 10000);

    return () => {
      if (showTimer) window.clearTimeout(showTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [liveNotifications.length]);

  const products = data?.product_list || [];
  const promotionPage = data?.promotion_page;
  const config = promotionPage?.config;
  const orderItems = useMemo(
    () => buildOrderItems(products, selections),
    [products, selections]
  );
  const totalQuantity = orderItems.reduce((sum, item) => sum + item.quantity, 0);
  const quantityPriceRules = promotionPage?.quantity_price_rules || [];
  const subtotal = orderItems.reduce((sum, item) => {
    const price = getPromotionUnitPrice(item.product, totalQuantity, quantityPriceRules);
    return sum + price * item.quantity;
  }, 0);
  const hasSelectedFreeDelivery =
    hasFreeDelivery(promotionPage?.is_free_delevery) ||
    orderItems.some((item) => hasFreeDelivery(item.product.is_free_delivery));
  const shippingOptions = getShippingOptions(hasSelectedFreeDelivery);
  const shippingCharge = hasSelectedFreeDelivery
    ? 0
    : shippingOptions.find((option) => option.value === shipping)?.charge || 0;
  const total = subtotal + shippingCharge;

  const whatsappNumber =
    pageInfo?.seller_phone?.split("/")[0]?.replace(/\D/g, "") || "8801822437038";
  const whatsappPromptText = promotionPage?.whatsapp_prompt_text?.trim();
  const whatsappLink = whatsappPromptText
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappPromptText)}`
    : `https://wa.me/${whatsappNumber}`;
  const callLink = `tel:+${whatsappNumber}`;

  const hasResellerId = !!process.env.NEXT_PUBLIC_RESELLER_ID;
  const hasSellerId = SELLER_ID !== null;
  const orderEndpoint = hasResellerId
    ? API_ENDPOINTS.RESELLER_ORDERS
    : hasSellerId
    ? API_ENDPOINTS.SELLER_ORDERS
    : API_ENDPOINTS.PAGE_ORDERS;

  useEffect(() => {
    if (hasSelectedFreeDelivery) {
      if (shipping !== "free") {
        lastPaidShippingRef.current = shipping;
        setShipping("free");
      }
      return;
    }

    if (shipping === "free") {
      setShipping(lastPaidShippingRef.current);
    } else {
      lastPaidShippingRef.current = shipping;
    }
  }, [hasSelectedFreeDelivery, shipping]);

  useEffect(() => {
    const snapshotEndpoint = API_ENDPOINTS.INCOMPLETE_ORDER_SNAPSHOT;
    if (!snapshotEndpoint) return;

    const phoneDigits = normalizePhone(customer.phone);
    if (phoneDigits.length < 11) return;

    const customerName = customer.name.trim();
    const customerAddress = customer.address.trim();
    const snapshotStage = customerAddress
      ? "phone_address_complete"
      : "phone_complete";
    const offerSlug = typeof slug === "string" ? slug : "";
    const { utm_source: utmSource, utm_campaign: utmCampaign } =
      getEffectiveUTMParams();

    const orderDetails = orderItems.map((item) => {
      const price = getPromotionUnitPrice(item.product, totalQuantity, quantityPriceRules);

      return {
        options: {
          product_id: item.product.id,
          product_size: item.size,
          product_size_id: item.size_id,
          sub_total: price,
        },
        qty: item.quantity,
        subtotal: price * item.quantity,
      };
    });

    const snapshotKey = JSON.stringify({
      name: customerName,
      phone: phoneDigits,
      address: customerAddress,
      shippingCharge,
      snapshotStage,
      promotionSlug: offerSlug || null,
      products: orderDetails.map((item) => ({
        product_id: item.options.product_id,
        product_size_id: item.options.product_size_id,
        qty: item.qty,
      })),
    });

    if (lastSnapshotKeyRef.current === snapshotKey) return;

    const itemCount = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalSubtotal = orderDetails.reduce((sum, item) => sum + item.subtotal, 0);
    const snapshotData = {
      ...(hasResellerId
        ? { reseller_id: process.env.NEXT_PUBLIC_RESELLER_ID }
        : hasSellerId && SELLER_ID !== null
        ? { seller_id: SELLER_ID }
        : {}),
      order_additional: {
        name: customerName,
        phone: phoneDigits,
        address: customerAddress,
        delivery_charge_location: shippingCharge,
        page_id: SLIDER_PAGE_ID,
        delevary_company: 11,
        password: phoneDigits,
        utm_source: utmSource || null,
        utm_campaign: utmCampaign || null,
        promotion_slug: offerSlug || null,
        snapshot_type: "incomplete_order",
        snapshot_stage: snapshotStage,
      },
      count: itemCount,
      order_details: orderDetails,
      subtotal: totalSubtotal,
    };

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(getRequestUrl(snapshotEndpoint), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(snapshotData),
        });

        if (!response.ok) return;

        const result = await response.json().catch(() => null);
        if (!result || result.status === 200 || result.success === true) {
          lastSnapshotKeyRef.current = snapshotKey;
        }
      } catch (snapshotError) {
        console.error("Incomplete order snapshot error:", snapshotError);
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [
    customer.name,
    customer.phone,
    customer.address,
    shippingCharge,
    orderItems,
    hasResellerId,
    hasSellerId,
    slug,
  ]);

  const detailLines = useMemo(() => {
    if (!config?.promotional_section.description) return [];
    return config.promotional_section.description
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }, [config?.promotional_section.description]);

  const currentReview = REVIEW_SEED.map((review, index) => ({
    ...review,
    product: products[index % Math.max(products.length, 1)]?.product_name || "Selected product",
  }));

  const scrollToOrder = () => {
    document.getElementById("order-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const handlePopupOrder = () => {
    setPopupVisible(false);
    scrollToOrder();
  };

  const updateSelection = (productId: number, update: Partial<ProductSelection>) => {
    setSelections((current) =>
      current.map((selection) =>
        selection.productId === productId ? { ...selection, ...update } : selection
      )
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    if (orderItems.length === 0) {
      setSubmitError("কমপক্ষে একটি পণ্য সিলেক্ট করুন।");
      return;
    }

    if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) {
      setSubmitError("নাম, মোবাইল নাম্বার এবং ঠিকানা পূরণ করুন।");
      return;
    }

    const phoneDigits = normalizePhone(customer.phone);
    if (phoneDigits.length < 11) {
      setSubmitError("মোবাইল নাম্বার অন্তত ১১ ডিজিট হতে হবে।");
      return;
    }

    setSubmitError("");
    setSubmitting(true);

    try {
      const { utm_source: utmSource, utm_campaign: utmCampaign } =
        getEffectiveUTMParams();

      const gtmItems = orderItems.map((item, index) => {
        const price = getPromotionUnitPrice(item.product, totalQuantity, quantityPriceRules);
        return buildGtmItemFromProduct(item.product, {
          price,
          quantity: item.quantity,
          variant: item.size,
          index,
        });
      });

      pushBeginCheckoutEvent(gtmItems, subtotal);

      const payload = {
        ...(hasResellerId
          ? { reseller_id: process.env.NEXT_PUBLIC_RESELLER_ID }
          : hasSellerId && SELLER_ID !== null
          ? { seller_id: SELLER_ID }
          : {}),
        count: orderItems.reduce((sum, item) => sum + item.quantity, 0),
        order_details: orderItems.map((item) => {
          const price = getPromotionUnitPrice(item.product, totalQuantity, quantityPriceRules);
          return {
            options: {
              product_id: item.product.id,
              product_size: item.size,
              product_size_id: item.size_id,
              sub_total: price,
            },
            qty: item.quantity,
            subtotal: price * item.quantity,
          };
        }),
        order_additional: {
          name: customer.name,
          phone: phoneDigits,
          address: customer.address,
          delivery_charge_location: shippingCharge,
          page_id: SLIDER_PAGE_ID,
          delevary_company: 11,
          password: phoneDigits,
          utm_source: utmSource || null,
          utm_campaign: utmCampaign || null,
        },
        subtotal,
      };

      const response = await fetch(getRequestUrl(orderEndpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (result.status !== 200) {
        throw new Error(result.message || "Failed to place order");
      }

      const orderId =
        result.data?.order_id ||
        result.data?.order_code ||
        result.data?.id ||
        result.order_id ||
        (Array.isArray(result.data?.code) ? result.data.code[0] : result.data?.code) ||
        (Array.isArray(result.code) ? result.code[0] : result.code);

      if (!orderId) {
        throw new Error("Order placed but order ID was missing in the response.");
      }

      const customerId =
        result.data?.customer_id ||
        result.data?.user_id ||
        result.customer_id ||
        result.user_id ||
        null;
      const shippingAreaLabel =
        shippingOptions.find((option) => option.value === shipping)?.label || "";

      pushOrderPurchaseEvent("order_submitted", {
        orderId: String(orderId),
        value: total,
        tax: 0,
        shipping: shippingCharge,
        discount: 0,
        coupon: "",
        items: gtmItems,
        customer: {
          id: customerId,
          name: customer.name,
          phone: phoneDigits,
          address: customer.address,
          city: shippingAreaLabel,
        },
        extra: {
          utm_source: utmSource || null,
          utm_campaign: utmCampaign || null,
        },
      });

      trackPurchase(
        total,
        orderItems.map((item) => item.product.id.toString())
      );

      sessionStorage.setItem("orderPlaced", "true");
      sessionStorage.setItem(
        "orderData",
        JSON.stringify({
          items: orderItems.map((item) => ({
            product: {
              id: item.product.id,
              product_name: item.product.product_name,
              product_image: item.product.product_image,
              product_code: item.product.product_code,
              slug: item.product.slug,
              product_category_id: item.product.product_category_id,
              product_sub_category_id: item.product.product_sub_category_id,
              sell_price: getPromotionUnitPrice(item.product, 0, []),
              discount_price: getPromotionUnitPrice(item.product, totalQuantity, quantityPriceRules),
            },
            quantity: item.quantity,
            size: item.size,
          })),
          customer: {
            ...customer,
            id: customerId,
            phone: phoneDigits,
          },
          shipping: {
            area: shippingAreaLabel,
            charge: shippingCharge,
          },
          tax: 0,
          discount: 0,
          coupon: "",
          total,
          orderNumber: String(orderId),
          utm_source: utmSource || null,
          utm_campaign: utmCampaign || null,
        })
      );

      window.location.href = "/thank-you";
    } catch (submitErr: any) {
      setSubmitError(submitErr.message || "Order failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="mx-auto h-14 w-14 animate-spin rounded-full border-4 border-amber-300/30 border-t-amber-400" />
          <p className="mt-4 text-sm uppercase tracking-[0.3em] text-amber-200">
            Loading Offer
          </p>
        </div>
      </div>
    );
  }

  if (error || !data || !promotionPage || !config) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 text-white">
        <div className="max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
          <h1 className="text-2xl font-bold">Offer Not Available</h1>
          <p className="mt-3 text-sm text-white/70">
            {error || "The requested offer page could not be loaded."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full bg-amber-400 px-6 py-3 font-semibold text-slate-950"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{promotionPage.title}</title>
        <meta name="description" content={promotionPage.description} />
        <meta property="og:title" content={promotionPage.title} />
        <meta property="og:description" content={promotionPage.description} />
        <meta property="og:type" content="website" />
      </Head>

      <div className="min-h-screen bg-[#090611] text-white">
        <QuantityRulePopup rules={quantityPriceRules} totalQuantity={totalQuantity} />
        <OfferHero
          config={config}
          countdown={countdown}
          products={products}
          whatsappLink={whatsappLink}
          callLink={callLink}
          formatMoney={formatMoney}
          onPrimaryAction={scrollToOrder}
        />

        <OfferGiveaway />

        <OfferBrandingLogo
          logoPath={
            promotionPage.branding_logo_path || config.branding.logo_path
          }
          title={promotionPage.title}
        />

        <OfferCustomerReviews reviews={data.reviews} />

        <OfferContentSections
          config={config}
          detailLines={detailLines}
          carouselIndex={carouselIndex}
          setCarouselIndex={setCarouselIndex}
          stockCount={stockCount}
          luckyDrawCount={luckyDrawCount}
          onPrimaryAction={scrollToOrder}
        />

        <OfferProducts
          products={products}
          pageName={promotionPage.name}
          selections={selections}
          formatMoney={formatMoney}
          getAvailableDetails={getAvailableDetails}
          onSelectionUpdate={updateSelection}
          totalSelectedQuantity={totalQuantity}
          quantityPriceRules={quantityPriceRules}
        />



        <OfferCheckout
          promotionPage={promotionPage}
          customer={customer}
          shipping={shipping}
          shippingOptions={shippingOptions}
          submitError={submitError}
          submitting={submitting}
          orderItems={orderItems}
          subtotal={subtotal}
          shippingCharge={shippingCharge}
          total={total}
          totalQuantity={totalQuantity}
          reviews={currentReview}
          formatMoney={formatMoney}
          onCustomerChange={(field, value) =>
            setCustomer((current) => ({ ...current, [field]: value }))
          }
          onShippingChange={setShipping}
          onSubmit={handleSubmit}
        />

        {popupVisible && (
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
            onClick={() => setPopupVisible(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="offer-popup-title"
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
              <h2 id="offer-popup-title" className="mb-3 text-[22px] font-bold text-slate-950">
                বিশেষ অফার
              </h2>
              <p className="whitespace-pre-line text-base leading-7 text-slate-700">
                {promotionPage.popup_text}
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

        {liveNotifications[liveIndex] && (
          <div
            className={`fixed bottom-[140px] left-3 z-[950] flex max-w-[240px] items-center gap-[10px] rounded-xl border-l-4 border-green-600 bg-white px-[14px] py-[10px] shadow-[0_4px_20px_rgba(0,0,0,0.18)] transition-transform duration-[400ms] ${
              liveVisible ? "translate-x-0" : "-translate-x-[280px]"
            }`}
          >
            <div className="shrink-0 text-[22px]">🛍️</div>
            <div>
              <strong className="block text-xs font-bold text-slate-900">
                {liveNotifications[liveIndex].title}
              </strong>
              <span className="text-[11px] text-slate-600">
                {liveNotifications[liveIndex].product}
              </span>
              <div className="text-[10px] font-semibold text-green-600">
                {liveNotifications[liveIndex].time}
              </div>
            </div>
          </div>
        )}

        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-6 left-6 z-50 flex items-center justify-center gap-2 rounded-full bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl transition-all hover:scale-110 hover:bg-green-700"
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
          WhatsApp
        </a>

        <button
          onClick={scrollToOrder}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-red-600 to-pink-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl transition-all hover:scale-110 hover:from-red-700 hover:to-pink-700"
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
      </div>
    </>
  );
}
