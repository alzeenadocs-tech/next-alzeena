import Image from "next/image";
import { shouldUnoptimizeImage } from "../../config/api";
import { PromotionReview } from "../../types/promotion";

type OfferCustomerReviewsProps = {
  reviews?: PromotionReview[] | null;
};

function getInitial(name?: string | null) {
  const trimmed = name?.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "C";
}

function getStars(rating?: number | null) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  return "★".repeat(value) + "☆".repeat(5 - value);
}

export default function OfferCustomerReviews({
  reviews,
}: OfferCustomerReviewsProps) {
  const visibleReviews = (reviews || []).filter(
    (review) => review && (review.review?.trim() || review.name?.trim())
  );

  if (visibleReviews.length === 0) return null;

  const averageRating =
    visibleReviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) /
    visibleReviews.length;

  return (
    <section className="border-t border-slate-200 bg-slate-50 px-4 py-7">
      <div className="mx-auto max-w-[600px]">
        <h3 className="text-center text-[18px] font-bold text-slate-900">
          ⭐ কাস্টমার রিভিউ
        </h3>
        <div className="mb-[18px] text-center">
          <div className="text-[22px] tracking-[2px] text-amber-500">
            {getStars(Math.round(averageRating))}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {averageRating.toFixed(1)}/5 · {visibleReviews.length} reviews
          </div>
        </div>

        <div className="mx-auto flex max-w-[600px] flex-col gap-3">
          {visibleReviews.map((review) => (
            <div
              key={review.id}
              className="rounded-xl border border-slate-200 bg-white px-4 py-[14px] shadow-[0_1px_6px_rgba(0,0,0,0.07)]"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <div className="flex min-w-0 items-center gap-[10px]">
                      {review.user_image_url ? (
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-slate-100">
                          <Image
                            src={review.user_image_url}
                            alt={review.name || "Customer"}
                            fill
                            unoptimized={shouldUnoptimizeImage(review.user_image_url)}
                            className="object-cover"
                            sizes="36px"
                          />
                        </div>
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#7c3aed,#9333ea)] text-[15px] font-bold text-white">
                          {getInitial(review.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-bold text-slate-900">
                          {review.name || "Customer"}
                        </div>
                        {review.address && (
                          <div className="truncate text-[11px] text-slate-500">
                            {review.address}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <div className="text-[13px] text-amber-500">
                        {getStars(review.rating)}
                      </div>
                      <span className="rounded-[10px] bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        Verified buyer
                      </span>
                    </div>
                  </div>

                  {review.review && (
                    <p className="w-full break-words text-left text-[13px] leading-[1.6] text-slate-700">
                      {review.review}
                    </p>
                  )}

                  {review.product_name && (
                    <div className="mt-1.5 text-[11px] font-semibold text-violet-700">
                      {review.product_name}
                    </div>
                  )}
                </div>

                {review.review_image_url && (
                  <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:w-36">
                    <Image
                      src={review.review_image_url}
                      alt={`${review.name || "Customer"} review image`}
                      fill
                      unoptimized={shouldUnoptimizeImage(review.review_image_url)}
                      className="object-contain"
                      sizes="(max-width: 640px) 100vw, 144px"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
