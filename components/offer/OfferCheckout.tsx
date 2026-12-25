import Image from "next/image";
import {
  getProductImageUrl,
  shouldUnoptimizeImage,
} from "../../config/api";
import { PromotionPage } from "../../types/promotion";
import { getPromotionUnitPrice } from "../../utils/promotionPricing";
import { OfferReview, OrderItem } from "./types";

type OfferCheckoutProps = {
  promotionPage: PromotionPage;
  customer: {
    name: string;
    phone: string;
    address: string;
  };
  shipping: string;
  shippingOptions: Array<{
    label: string;
    value: string;
    charge: number;
  }>;
  submitError: string;
  submitting: boolean;
  orderItems: OrderItem[];
  subtotal: number;
  shippingCharge: number;
  total: number;
  reviews: OfferReview[];
  formatMoney: (value: number) => string;
  onCustomerChange: (
    field: "name" | "phone" | "address",
    value: string
  ) => void;
  onShippingChange: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
  totalQuantity: number;
};

export default function OfferCheckout({
  promotionPage,
  customer,
  shipping,
  shippingOptions,
  submitError,
  submitting,
  orderItems,
  subtotal,
  shippingCharge,
  total,
  formatMoney,
  onCustomerChange,
  onShippingChange,
  onSubmit,
  totalQuantity,
}: OfferCheckoutProps) {
  const staticReviews = [
    {
      avatar: "র",
      avatarClass: "bg-[linear-gradient(135deg,#7c3aed,#9333ea)]",
      name: "রাফি হাসান",
      location: "ঢাকা",
      text: "কোয়ালিটি অসাধারণ! ছবিতে যেমন দেখেছিলাম হুবহু সেরকমই পেয়েছি। ফ্যাব্রিক অনেক সফট আর fitting একদম perfect। আবার অর্ডার করব ইনশাআল্লাহ।",
      product: "APL15 Black Dropped Shoulder · Size M",
    },
    {
      avatar: "ত",
      avatarClass: "bg-[linear-gradient(135deg,#059669,#10b981)]",
      name: "তানভীর আহমেদ",
      location: "চট্টগ্রাম",
      text: "দাম অনুযায়ী কোয়ালিটি অবিশ্বাস্য। ডেলিভারি মাত্র ২ দিনে পেয়েছি। Lucky Draw-এর কুপনও পেয়েছি — এখন আঙ্গুল ক্রস করে আছি 😄",
      product: "APL15 Maroon Dropped Shoulder · Size L",
    },
    {
      avatar: "স",
      avatarClass: "bg-[linear-gradient(135deg,#dc2626,#f97316)]",
      name: "সাদিয়া ইসলাম",
      location: "সিলেট",
      text: "আমার ভাইয়ের জন্য কিনেছিলাম গিফট হিসেবে। সে খুবই খুশি! পোশাকটা অনেক স্মার্ট দেখতে। পরিবারের বাকিদের জন্যও নেব।",
      product: "APL15 Olive Dropped Shoulder · Size XL",
    },
  ];

  return (
    <section id="order-section" className="bg-slate-50 px-4 pb-8 pt-0 text-slate-950">
      <div className="mx-auto max-w-[600px] rounded-2xl bg-white px-5 py-6 shadow-[0_4px_24px_rgba(0,0,0,0.08)]">
        <div className="mb-5 flex items-center gap-3 rounded-[14px] border-2 border-violet-700 bg-white p-4">
          <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-violet-100 text-[26px]">
            🏍
          </div>
          <div>
            <strong className="block text-sm font-bold text-violet-900">
              {promotionPage.checkout_section_promotional_banner_title}
            </strong>
            <span className="text-xs leading-5 text-slate-600">
             {promotionPage.checkout_section_promotional_banner_subtitle}
            </span>
          </div>
        </div>

        <h2 className="text-[22px] font-bold text-slate-900">অর্ডার করুন</h2>
        <p className="mb-5 mt-1 text-[13px] text-slate-600">
          {promotionPage.checkout_section_order_instructions ||
            "নাম, ঠিকানা ও মোবাইল নম্বর দিয়ে অর্ডার নিশ্চিত করুন"}
        </p>

        <form onSubmit={onSubmit}>
          {submitError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {submitError}
            </div>
          )}

          <div className="mb-4">
            <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
              ডেলিভারি এলাকা *
            </label>
            <select
              value={shipping}
              onChange={(event) => onShippingChange(event.target.value)}
              className="w-full rounded-[10px] border-[1.5px] border-slate-200 bg-white px-[14px] py-3 text-sm text-slate-900 outline-none transition focus:border-violet-700"
            >
              {shippingOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                  {option.charge > 0 ? ` - ৳${option.charge}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="my-5 rounded-xl border-[1.5px] border-slate-200 bg-slate-50 p-4">
            {orderItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500">
                No product selected yet.
              </div>
            ) : (
              <div className="mb-4 space-y-3">
                {orderItems.map((item) => {
                  const imageSrc = getProductImageUrl(item.product.product_image);
                  const price = getPromotionUnitPrice(
                    item.product,
                    totalQuantity,
                    promotionPage.quantity_price_rules || []
                  );
                  const previousPrice = getPromotionUnitPrice(item.product, 0, []);
                  const hasRulePrice = price !== previousPrice;

                  return (
                    <div
                      key={`${item.product.id}-${item.size}`}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white">
                        <Image
                          src={imageSrc}
                          alt={item.product.product_name}
                          fill
                          unoptimized={shouldUnoptimizeImage(imageSrc)}
                          className="object-contain"
                          sizes="56px"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-900">
                          {item.product.product_name}
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          Size {item.size} x {item.quantity}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        {hasRulePrice && (
                          <div className="text-xs text-slate-400 line-through">
                            ৳{formatMoney(previousPrice * item.quantity)}
                          </div>
                        )}
                        <div className="text-sm font-bold text-violet-800">
                          ৳{formatMoney(price * item.quantity)}
                        </div>
                        {hasRulePrice && (
                          <div className="mt-0.5 text-[11px] font-semibold text-emerald-600">
                            ৳{formatMoney(previousPrice)} → ৳{formatMoney(price)} / piece
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-between text-sm text-slate-700">
              <span>সাবটোটাল:</span>
              <span>৳{formatMoney(subtotal)}</span>
            </div>
            <div className="mt-2 flex justify-between text-sm text-slate-700">
              <span>ডেলিভারি চার্জ:</span>
              <span>৳{formatMoney(shippingCharge)}</span>
            </div>
            <div className="mt-3 flex justify-between border-t-[1.5px] border-slate-200 pt-3 text-[17px] font-bold text-slate-900">
              <span>মোট:</span>
              <span className="text-violet-700">৳{formatMoney(total)}</span>
            </div>
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
              নাম *
            </label>
            <input
              type="text"
              value={customer.name}
              onChange={(event) => onCustomerChange("name", event.target.value)}
              className="w-full rounded-[10px] border-[1.5px] border-slate-200 bg-white px-[14px] py-3 text-sm text-slate-900 outline-none transition focus:border-violet-700"
              placeholder="আপনার নাম লিখুন"
            />
          </div>

          <div className="mb-4">
            <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
              মোবাইল নম্বর *
            </label>
            <input
              type="tel"
              value={customer.phone}
              onChange={(event) => onCustomerChange("phone", event.target.value)}
              className="w-full rounded-[10px] border-[1.5px] border-slate-200 bg-white px-[14px] py-3 text-sm text-slate-900 outline-none transition focus:border-violet-700"
              placeholder="মোবাইল নম্বর দিন"
            />
          </div>

          <div className="mb-5">
            <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
              সম্পূর্ণ ঠিকানা *
            </label>
            <textarea
              rows={3}
              value={customer.address}
              onChange={(event) => onCustomerChange("address", event.target.value)}
              className="w-full rounded-[10px] border-[1.5px] border-slate-200 bg-white px-[14px] py-3 text-sm text-slate-900 outline-none transition focus:border-violet-700"
              placeholder="বাসা/রোড নম্বর, এলাকা, জেলা"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[linear-gradient(90deg,#dc2626,#e11d48)] px-4 py-4 text-[17px] font-bold text-white shadow-[0_4px_16px_rgba(220,38,38,0.4)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(220,38,38,0.5)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Processing..." : "🛒 অর্ডার সম্পন্ন করুন"}
          </button>
        </form>
      </div>

      <div className="hidden border-t border-slate-200 bg-slate-50 px-4 py-7">
        <div className="mx-auto max-w-[600px]">
          <h3 className="text-center text-[18px] font-bold text-slate-900">
            ⭐ কাস্টমার রিভিউ
          </h3>
          <div className="mb-[18px] text-center">
            <div className="text-[22px] tracking-[2px] text-amber-500">★★★★★</div>
            <div className="mt-0.5 text-xs text-slate-500">৪.৯/৫ · ১২৮+ রিভিউ</div>
          </div>
          <div className="mx-auto flex max-w-[600px] flex-col gap-3">
            {staticReviews.map((review) => (
              <div
                key={`${review.name}-${review.location}`}
                className="rounded-xl border border-slate-200 bg-white px-4 py-[14px] shadow-[0_1px_6px_rgba(0,0,0,0.07)]"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-[10px]">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-bold text-white ${review.avatarClass}`}
                    >
                      {review.avatar}
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-slate-900">{review.name}</div>
                      <div className="text-[11px] text-slate-500">📍 {review.location}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[13px] text-amber-500">★★★★★</div>
                    <span className="rounded-[10px] bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      ✅ যাচাইকৃত ক্রেতা
                    </span>
                  </div>
                </div>
                <p className="text-[13px] leading-[1.6] text-slate-700">{review.text}</p>
                <div className="mt-1.5 text-[11px] font-semibold text-violet-700">{review.product}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
