import Image from "next/image";
import {
  getProductImageUrl,
  shouldUnoptimizeImage,
} from "../../config/api";
import { PromotionProduct, QuantityPriceRule } from "../../types/promotion";
import { getPromotionUnitPrice } from "../../utils/promotionPricing";
import { ProductSelection } from "./types";

type OfferProductsProps = {
  products: PromotionProduct[];
  pageName: string;
  selections: ProductSelection[];
  formatMoney: (value: number) => string;
  getAvailableDetails: (product: PromotionProduct) => PromotionProduct["details"];
  onSelectionUpdate: (productId: number, update: Partial<ProductSelection>) => void;
  totalSelectedQuantity: number;
  quantityPriceRules: QuantityPriceRule[];
};

const hasFreeDelivery = (value: unknown) =>
  value === true || value === 1 || value === "1" || value === "true";

export default function OfferProducts({
  products,
  pageName,
  selections,
  formatMoney,
  getAvailableDetails,
  onSelectionUpdate,
  totalSelectedQuantity,
  quantityPriceRules,
}: OfferProductsProps) {
  return (
    <section id="product-section" className="bg-slate-50 px-4 py-16 text-slate-950">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <div className="text-xs font-semibold uppercase tracking-[0.35em] text-violet-700">
            পণ্য নির্বাচন করুন
          </div>
          <h2 className="mt-3 text-3xl font-black">{pageName}</h2>
          <p className="mt-3 text-sm text-slate-600">
            পছন্দের রং ও সাইজ বেছে নিন
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {products.map((product) => {
            const selection = selections.find((item) => item.productId === product.id);
            const availableDetails = getAvailableDetails(product);
            const imageSrc = getProductImageUrl(product.product_image);
            const catalogPrice = getPromotionUnitPrice(product, 0, []);
            const price = selection?.isSelected
              ? getPromotionUnitPrice(product, totalSelectedQuantity, quantityPriceRules)
              : catalogPrice;
            const hasRuleDiscount = selection?.isSelected && price < catalogPrice;

            return (
              <div
                key={product.id}
                className={`rounded-[1.75rem] border-2 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.08)] transition ${
                  selection?.isSelected
                    ? "border-violet-600 ring-4 ring-violet-100"
                    : "border-transparent"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onSelectionUpdate(product.id, {
                      isSelected: !selection?.isSelected,
                    })
                  }
                  className="relative block w-full text-left"
                >
                  <div className="absolute left-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-300 bg-white text-sm font-bold">
                    {selection?.isSelected ? "✓" : ""}
                  </div>
                  <div className="relative aspect-square overflow-hidden rounded-[1.25rem] bg-slate-100">
                    <Image
                      src={imageSrc}
                      alt={product.product_name}
                      fill
                      unoptimized={shouldUnoptimizeImage(imageSrc)}
                      className="object-contain"
                      sizes="(max-width: 1280px) 50vw, 25vw"
                    />
                  </div>
                </button>

                <div className="mt-4">
                  <h3 className="min-h-[48px] text-sm font-bold text-slate-900">
                    {product.product_name}
                  </h3>
                  {hasFreeDelivery(product.is_free_delivery) && (
                    <p className="mt-0.5 text-[8px] font-semibold leading-3 text-red-600">
                      * এই প্রোডাক্ট অর্ডারে ফ্রি ডেলিভারি পাচ্ছেন *
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xl font-black text-violet-700">
                      ৳{formatMoney(price)}
                    </span>
                    {(hasRuleDiscount || product.discount_price > 0) && (
                      <span className="text-xs text-slate-400 line-through">
                        ৳{formatMoney(hasRuleDiscount ? catalogPrice : product.sell_price)}
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                      Size
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableDetails.map((detail) => (
                        <button
                          key={detail.id}
                          type="button"
                          onClick={() =>
                            onSelectionUpdate(product.id, {
                              selectedSize: detail.size.size_name,
                              isSelected: true,
                            })
                          }
                          className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                            selection?.selectedSize === detail.size.size_name
                              ? "border-violet-700 bg-violet-700 text-white"
                              : "border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          {detail.size.size_name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                      Quantity
                    </span>
                    <div className="flex items-center overflow-hidden rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectionUpdate(product.id, {
                            quantity: Math.max(1, (selection?.quantity || 1) - 1),
                            isSelected: true,
                          })
                        }
                        className="px-3 py-2 text-lg"
                      >
                        -
                      </button>
                      <span className="min-w-[42px] text-center text-sm font-bold">
                        {selection?.quantity || 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectionUpdate(product.id, {
                            quantity: (selection?.quantity || 1) + 1,
                            isSelected: true,
                          })
                        }
                        className="px-3 py-2 text-lg"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
