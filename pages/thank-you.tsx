import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useContext, useEffect, useRef, useState } from "react";
import { PageInfoContext } from "../components/Layout";
import { getProductImageUrl, shouldUnoptimizeImage } from "../config/api";
import {
  buildGtmItemFromProduct,
  pushOrderPurchaseEvent,
  resolveProductPrice,
} from "../utils/gtm";
import { convertBanglaToEnglishDigits } from "../utils/phone";

interface OrderItem {
  product: {
    id: number;
    product_name: string;
    product_image: string;
    sell_price: number;
    discount_price?: number;
    flash_sell_price?: number;
    product_code?: string;
    slug?: string;
    product_category_id?: number;
    product_sub_category_id?: number;
    category_name?: string;
    product_category_name?: string;
    sub_category_name?: string;
    product_sub_category_name?: string;
    brand_name?: string;
    product_brand?: string;
  };
  quantity: number;
  size: string;
}

interface OrderDetails {
  items: OrderItem[];
  customer: {
    id?: number | string | null;
    name: string;
    phone: string;
    address: string;
    email?: string;
  };
  shipping: {
    area: string;
    charge: number;
  };
  tax?: number;
  discount?: number;
  coupon?: string;
  total: number;
  orderNumber: string;
  utm_source?: string | null;
  utm_campaign?: string | null;
}

const FACEBOOK_PAGE_URL = "https://www.facebook.com/alzeenamenz";

const CONFETTI_COLORS = [
  "#f59e0b",
  "#6d28d9",
  "#10b981",
  "#ec4899",
  "#3b82f6",
  "#ffffff",
];

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-BD").format(value);
}

export default function ThankYouPage() {
  const router = useRouter();
  const pageInfo = useContext(PageInfoContext);
  const purchaseEventFired = useRef(false);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  useEffect(() => {
    if (purchaseEventFired.current) {
      return;
    }

    const orderPlaced = sessionStorage.getItem("orderPlaced");
    const orderData = sessionStorage.getItem("orderData");

    if (!orderPlaced || !orderData) {
      router.push("/");
      return;
    }

    try {
      const parsedOrderData = JSON.parse(orderData);
      setOrderDetails(parsedOrderData);

      purchaseEventFired.current = true;

      sessionStorage.removeItem("orderPlaced");
      sessionStorage.removeItem("orderData");

      if (
        parsedOrderData.orderNumber &&
        parsedOrderData.items &&
        parsedOrderData.items.length > 0
      ) {
        try {
          const gtmItems = parsedOrderData.items.map(
            (item: OrderItem, index: number) => {
              const price = resolveProductPrice(item.product);
              return buildGtmItemFromProduct(item.product, {
                price,
                quantity: item.quantity,
                variant: item.size,
                index,
              });
            }
          );
          pushOrderPurchaseEvent("purchase", {
            orderId: String(parsedOrderData.orderNumber),
            value: parsedOrderData.total,
            tax: parsedOrderData.tax ?? 0,
            shipping: parsedOrderData.shipping?.charge ?? 0,
            discount: parsedOrderData.discount ?? 0,
            coupon: parsedOrderData.coupon ?? "",
            items: gtmItems,
            customer: {
              id: parsedOrderData.customer?.id ?? null,
              name: parsedOrderData.customer?.name || "",
              phone: parsedOrderData.customer?.phone || "",
              address: parsedOrderData.customer?.address || "",
              email: parsedOrderData.customer?.email || "",
              city: parsedOrderData.shipping?.area || "",
            },
            extra: {
              utm_source: parsedOrderData.utm_source || null,
              utm_campaign: parsedOrderData.utm_campaign || null,
            },
          });
        } catch (error) {
          console.error("GTM purchase error:", error);
        }
      }

      localStorage.removeItem("cart_items");
      sessionStorage.removeItem("cart_items");
    } catch (error) {
      console.error("Error parsing order data:", error);
    }
  }, [router]);

  if (!orderDetails) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f0ff]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-violet-200 border-t-violet-700" />
      </div>
    );
  }

  const subtotal = orderDetails.items.reduce((sum, item) => {
    const price =
      item.product.discount_price && item.product.discount_price > 0
        ? item.product.discount_price
        : item.product.sell_price;
    return sum + price * item.quantity;
  }, 0);

  const today = new Date().toLocaleDateString("en-BD");
  const whatsappMessage = encodeURIComponent(
    `Order confirmation\nOrder: #${orderDetails.orderNumber}\nName: ${orderDetails.customer.name}\nPhone: ${orderDetails.customer.phone}\nAddress: ${orderDetails.customer.address}\nDelivery: ${orderDetails.shipping.area} (${orderDetails.shipping.charge})\nTotal: ${orderDetails.total}`
  );
  const whatsappNumber =
    convertBanglaToEnglishDigits(pageInfo?.seller_phone?.split("/")[0] || "")
      .replace(/\D/g, "") || "8801822437038";
  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  return (
    <>
      <Head>
        <title>Thank You </title>
      </Head>

      <div className="min-h-screen overflow-x-hidden bg-[#f3f0ff] text-slate-900">
        <section className="relative overflow-hidden bg-[linear-gradient(135deg,#065f46_0%,#059669_50%,#10b981_100%)] px-5 pb-7 pt-9 text-center text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,0.12)_0%,transparent_60%)]" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 28 }).map((_, index) => (
              <span
                key={index}
                className="confetti-dot absolute opacity-70"
                style={{
                  left: `${(index * 37) % 100}%`,
                  width: `${4 + (index % 7)}px`,
                  height: `${4 + (index % 7)}px`,
                  background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
                  borderRadius: index % 2 ? "50%" : "2px",
                  animationDuration: `${2 + (index % 4)}s`,
                  animationDelay: `${(index % 8) * 0.2}s`,
                }}
              />
            ))}
          </div>

          <div className="relative z-10 mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/40 bg-white/15 text-4xl shadow-lg">
            ✓
          </div>
          <h1 className="relative z-10 text-[clamp(22px,5.5vw,30px)] font-bold">
            ধন্যবাদ! অর্ডার সফল হয়েছে
          </h1>
          <div className="relative z-10 mt-3 inline-flex rounded-full border border-white/40 bg-white/20 px-4 py-1.5 text-xs font-bold tracking-wide">
            Order ID #{orderDetails.orderNumber}
          </div>
        </section>

        <section className="no-print border-b-[3px] border-amber-500 bg-[linear-gradient(160deg,#0f0826_0%,#2d1065_50%,#4c1d95_100%)] px-4 py-6 text-center">
          <div className="text-[11px] uppercase tracking-wide text-white/60">
            Your Lucky Draw coupon will be sent with the product
          </div>
          <div className="mt-4 inline-flex rounded-full border border-amber-400/40 bg-amber-500/15 px-5 py-3 text-sm font-bold text-amber-400">
            Product receive করলে coupon card পাবেন
          </div>
        </section>

        <section className="no-print relative overflow-hidden border-b-[3px] border-[#1877f2] bg-[linear-gradient(160deg,#0a1628_0%,#0d2137_50%,#1a3a5c_100%)] px-4 py-6 text-center">
          <div className="pointer-events-none absolute -right-5 top-1/2 -translate-y-1/2 font-sans text-[180px] font-black leading-none text-[#1877f2]/5">
            f
          </div>
          <div className="relative mx-auto mb-4 flex max-w-[400px] items-center gap-3 rounded-[14px] border border-[#1877f2]/30 bg-[#1877f2]/10 px-4 py-3 text-left">
            <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_4px_12px_rgba(24,119,242,0.3)]">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-bold leading-snug text-white">
                Lucky Draw result পেতে Facebook page follow করুন
              </div>
              <div className="mt-1 text-[11px] leading-snug text-white/65">
                Draw result Facebook page-এ দেওয়া হবে।
              </div>
            </div>
          </div>
          <a
            href={FACEBOOK_PAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="relative inline-flex rounded-full bg-[#1877f2] px-7 py-3.5 text-sm font-bold text-white shadow-[0_6px_24px_rgba(24,119,242,0.45)] transition hover:-translate-y-0.5 hover:bg-[#1565c0]"
          >
            Facebook Page Follow করুন
          </a>
        </section>

        <main className="w-full px-4 py-5 sm:px-6 lg:px-10">
          <section className="no-print relative mb-4 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1e0a4e,#6d28d9)] px-5 py-4 text-center text-white">
            <div className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 text-7xl opacity-[0.06]">
              ★
            </div>
            <h3 className="text-[15px] font-bold">
              Coupon card product-এর সাথে পাঠানো হবে
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-white/80">
              Lucky Draw result announcement-এর সময় card number লাগবে। Alzeena page follow করে রাখুন।
            </p>
          </section>

          <section className="mb-4 rounded-2xl bg-white p-5 shadow-[0_2px_16px_rgba(109,40,217,0.08)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-bold text-slate-900">Order Invoice</h2>
                <p className="mt-1 text-[13px] text-slate-600">
                  Order #{orderDetails.orderNumber}
                </p>
              </div>
              <div className="text-right text-xs leading-relaxed text-slate-600">
                <p>Date: {today}</p>
                <span className="inline-flex rounded-[10px] bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-600">
                  Pending
                </span>
              </div>
            </div>
          </section>

          <section className="mb-4 rounded-2xl bg-white p-5 shadow-[0_2px_16px_rgba(109,40,217,0.08)]">
            <h3 className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-[15px] font-bold text-slate-900">
              Customer Information
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Personal
                </h4>
                <p className="text-[13px] leading-7 text-slate-800">{orderDetails.customer.name}</p>
                <p className="text-[13px] leading-7 text-slate-800">{orderDetails.customer.phone}</p>
                <p className="text-[13px] leading-7 text-slate-800">{orderDetails.customer.address}</p>
              </div>
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Delivery
                </h4>
                <p className="text-[13px] leading-7 text-slate-800">
                  Area: {orderDetails.shipping.area}
                </p>
                <p className="text-[13px] leading-7 text-slate-800">
                  Charge: ৳{formatMoney(orderDetails.shipping.charge)}
                </p>
                <p className="mt-1 text-xs font-semibold text-green-600">
                  Delivery within 48 hours
                </p>
              </div>
            </div>
          </section>

          <section className="mb-4 rounded-2xl bg-white p-5 shadow-[0_2px_16px_rgba(109,40,217,0.08)]">
            <h3 className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-[15px] font-bold text-slate-900">
              Order Items
            </h3>
            <div className="space-y-2.5">
              {orderDetails.items.map((item, index) => {
                const imageSrc = getProductImageUrl(item.product.product_image);
                const price =
                  item.product.discount_price && item.product.discount_price > 0
                    ? item.product.discount_price
                    : item.product.sell_price;
                const lineTotal = price * item.quantity;
                const oldTotal = item.product.sell_price * item.quantity;

                return (
                  <div
                    key={`${item.product.id}-${item.size}-${index}`}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5"
                  >
                    <div className="relative h-[70px] w-[70px] shrink-0 overflow-hidden rounded-[10px] border border-slate-200 bg-white">
                      <Image
                        src={imageSrc}
                        unoptimized={shouldUnoptimizeImage(imageSrc)}
                        alt={item.product.product_name}
                        fill
                        className="object-contain"
                        sizes="70px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-[13px] font-bold text-slate-900">
                        {item.product.product_name}
                      </h4>
                      <p className="mt-1 text-xs leading-5 text-slate-600">Size: {item.size}</p>
                      <p className="text-xs leading-5 text-slate-600">
                        Quantity: {item.quantity}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-base font-bold text-violet-700">
                        ৳{formatMoney(lineTotal)}
                      </div>
                      {item.product.discount_price &&
                        item.product.discount_price > 0 && (
                          <span className="block text-[11px] text-slate-400 line-through">
                            ৳{formatMoney(oldTotal)}
                          </span>
                        )}
                      <span className="block text-[10px] text-slate-500">
                        ৳{formatMoney(price)} each
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3.5">
              <div className="mb-2 flex justify-between text-[13px] text-slate-600">
                <span>Subtotal</span>
                <span>৳{formatMoney(subtotal)}</span>
              </div>
              <div className="mb-2 flex justify-between text-[13px] text-slate-600">
                <span>Delivery Charge</span>
                <span>৳{formatMoney(orderDetails.shipping.charge)}</span>
              </div>
              <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-lg font-bold text-violet-700">
                <span>Total</span>
                <span>৳{formatMoney(orderDetails.total)}</span>
              </div>
            </div>
          </section>

          <div className="no-print mb-4 flex flex-col gap-2.5">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center rounded-xl bg-green-600 px-5 py-4 text-[15px] font-bold text-white shadow-[0_4px_14px_rgba(22,163,74,0.3)] transition hover:-translate-y-0.5"
            >
              WhatsApp-এ order share করুন
            </a>
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-xl bg-[linear-gradient(90deg,#6d28d9,#9333ea)] px-5 py-4 text-[15px] font-bold text-white shadow-[0_4px_14px_rgba(109,40,217,0.3)] transition hover:-translate-y-0.5"
            >
              কেনাকাটা চালিয়ে যান
            </button>
            <Link
              href="/"
              className="rounded-xl bg-slate-100 px-5 py-4 text-center text-[15px] font-bold text-slate-700 transition hover:bg-slate-200"
            >
              হোমপেজে ফিরে যান
            </Link>
          </div>
        </main>
      </div>

      <style jsx global>{`
        @keyframes thankConfettiFall {
          0% {
            transform: translateY(-20px) rotate(0deg);
            opacity: 0.8;
          }
          100% {
            transform: translateY(420px) rotate(360deg);
            opacity: 0;
          }
        }

        .confetti-dot {
          animation-name: thankConfettiFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }

        @media print {
          .no-print {
            display: none !important;
          }

          body {
            background: #ffffff !important;
          }
        }
      `}</style>
    </>
  );
}
