import Image from "next/image";
import {
  getProductImageUrl,
  shouldUnoptimizeImage,
} from "../../config/api";
import { PromotionConfig } from "../../types/promotion";

type OfferContentSectionsProps = {
  config: PromotionConfig;
  detailLines: string[];
  carouselIndex: number;
  setCarouselIndex: (index: number) => void;
  stockCount: number;
  luckyDrawCount: number;
  onPrimaryAction: () => void;
};

function formatBanglaNumber(value: number) {
  return new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 }).format(value);
}

export default function OfferContentSections({
  config,
  detailLines,
  carouselIndex,
  setCarouselIndex,
  stockCount,
  luckyDrawCount,
  onPrimaryAction,
}: OfferContentSectionsProps) {
  const stockPercentage = Math.max(4, Math.min(100, (stockCount / 300) * 100));

  return (
    <>
      {config.promotional_section.enabled && (
        <section className="bg-[linear-gradient(135deg,#5b21b6,#7c3aed,#9333ea)] px-4 py-8 text-white">
          <div className="mx-auto grid max-w-[800px] grid-cols-1 items-center gap-6 sm:grid-cols-2">
            <div>
              <div className="relative overflow-hidden rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                <div className="relative aspect-[4/5] bg-white/95">
                  <Image
                    src={getProductImageUrl(config.promotional_section.image_path)}
                    alt={config.promotional_section.title}
                    fill
                    unoptimized={shouldUnoptimizeImage(config.promotional_section.image_path)}
                    className="object-contain"
                    sizes="(max-width: 640px) 100vw, 50vw"
                  />
                </div>
              </div>
            </div>
            <div>
              <h2 className="text-[clamp(20px,5vw,28px)] font-bold text-white">
                {config.promotional_section.title}
              </h2>
              <ul className="mt-4 space-y-1">
                {detailLines.map((line, index) => (
                  <li
                    key={`${line}-${index}`}
                    className="flex items-start gap-2 text-[13px] leading-[1.6] text-white"
                  >
                    <span className="shrink-0 font-bold text-amber-300">✓</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={onPrimaryAction}
                className="mt-4 inline-block rounded-full bg-white px-6 py-3 text-sm font-bold text-violet-800"
              >
                {config.promotional_section.cta_text}
              </button>
            </div>
          </div>
        </section>
      )}

      {config.image_carousel.enabled && config.image_carousel.images.length > 0 && (
        <section className="relative overflow-hidden border-t-4 border-amber-400 bg-[linear-gradient(160deg,_#0f0826_0%,_#1e0a4e_30%,_#3b0f8c_60%,_#6d28d9_100%)] px-4 pb-10 pt-0">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,_rgba(245,158,11,0.18)_0%,_transparent_55%),radial-gradient(ellipse_at_10%_80%,_rgba(109,40,217,0.35)_0%,_transparent_50%)]" />
          <div className="pointer-events-none absolute left-1/2 top-[18px] hidden -translate-x-1/2 whitespace-nowrap text-[40px] tracking-[20px] text-amber-300/20 sm:block">
            ★ ★ ★ ★ ★
          </div>

          <div className="relative z-10 mx-auto max-w-6xl">
            <div className="px-5 pt-[22px] text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(90deg,#f59e0b,#fbbf24)] px-[18px] py-[5px] text-[11px] font-extrabold uppercase tracking-[2px] text-[#1c0a00] shadow-[0_4px_16px_rgba(245,158,11,0.5)]">
                🏆 Grand Prize Giveaway
              </div>
              <h2 className="mt-3 text-[clamp(22px,6vw,34px)] font-bold leading-[1.25] text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.4)]">
                {config.image_carousel.title}
              </h2>
              <p className="mx-auto mt-2 max-w-[340px] text-[13px] leading-[1.65] text-white/80">
                {config.image_carousel.subtitle}
              </p>
            </div>

            <div className="relative mx-auto mt-0 max-w-[420px]">
              <div className="relative overflow-hidden rounded-[20px] bg-black/20 shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_0_1px_rgba(245,158,11,0.25)]">
                <div className="relative aspect-[4/3]">
                  <Image
                    src={config.image_carousel.images[carouselIndex]}
                    alt={`Carousel ${carouselIndex + 1}`}
                    fill
                    unoptimized={shouldUnoptimizeImage(
                      config.image_carousel.images[carouselIndex]
                    )}
                    className="rounded-[20px] object-cover"
                    sizes="(max-width: 640px) 100vw, 420px"
                  />
                  <div className="absolute inset-x-0 bottom-0 rounded-b-[20px] bg-[linear-gradient(transparent,rgba(0,0,0,0.75))] px-[18px] pb-[14px] pt-[30px] text-[13px] font-semibold text-white">
                    {config.image_carousel.title}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setCarouselIndex(
                    (carouselIndex - 1 + config.image_carousel.images.length) %
                      config.image_carousel.images.length
                  )
                }
                className="absolute left-[-10px] top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-white/30 bg-white/10 text-lg text-white backdrop-blur-[6px] transition hover:scale-105 hover:bg-amber-400/40 sm:left-[-18px]"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() =>
                  setCarouselIndex(
                    (carouselIndex + 1) % config.image_carousel.images.length
                  )
                }
                className="absolute right-[-10px] top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-white/30 bg-white/10 text-lg text-white backdrop-blur-[6px] transition hover:scale-105 hover:bg-amber-400/40 sm:right-[-18px]"
              >
                ›
              </button>

              <div className="mt-4 flex justify-center gap-2">
                {config.image_carousel.images.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setCarouselIndex(index)}
                    className={`h-2 w-2 rounded-full transition ${
                      index === carouselIndex
                        ? "scale-125 bg-amber-400"
                        : "bg-white/30"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="relative z-10 mt-6 flex items-stretch justify-center gap-3 px-5">
              {[
                { icon: "🏍", title: "Grand Prize", desc: "E-Bike সম্পূর্ণ বিনামূল্যে" },
                { icon: "🎫", title: "প্রতি অর্ডারে", desc: "১টি Lucky Draw কুপন" },
                { icon: "📅", title: "Draw Date", desc: "ঘোষণা শীঘ্রই আসছে" },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex-1 rounded-[14px] border border-white/20 bg-white/10 px-2.5 py-3 text-center backdrop-blur-[4px]"
                >
                  <div className="mb-1 text-2xl">{item.icon}</div>
                  <div className="mb-0.5 text-[11px] font-bold uppercase tracking-[0.5px] text-amber-300">
                    {item.title}
                  </div>
                  <div className="text-[10px] leading-[1.4] text-white/70">{item.desc}</div>
                </div>
              ))}
            </div>

            <div className="relative z-10 px-5 pt-[22px] text-center">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(90deg,#f59e0b,#fbbf24)] px-8 py-3.5 text-[15px] font-extrabold text-[#1c0a00] shadow-[0_6px_24px_rgba(245,158,11,0.5)] transition hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-[0_10px_32px_rgba(245,158,11,0.65)]"
              >
                🛒 অর্ডার করুন ও জিতুন
              </button>
              <p className="mt-2.5 text-[11px] text-white/60">
                যেকোনো পণ্য কিনলেই Lucky Draw-এ নাম যাবে — কোনো অতিরিক্ত শর্ত নেই
              </p>
            </div>

            <div className="relative z-10 mx-auto mt-6 max-w-3xl text-center">
              <p className="text-base font-semibold leading-relaxed text-white">
                দেখে চেক করে রিসিভ করুন — পছন্দ না হলে রিটার্ন করতে পারবেন
              </p>
              <p className="mt-3 text-lg font-black leading-relaxed text-amber-300">
                ⏰ দেরি না করে এখনই অর্ডার করুন — স্টক সীমিত!
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 w-full border-y-2 border-t-amber-500 border-b-amber-500/80 bg-[#fff3cd] px-4 py-2.5 text-[13px] font-semibold text-amber-800">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2 text-center">
              <span>⚠️ স্টক বাকি মাত্র</span>
              <span className="inline-block rounded-full bg-red-600 px-2.5 py-0.5 text-[15px] font-extrabold text-white">
                {formatBanglaNumber(stockCount)}
              </span>
              <span>পিস!</span>
              <span className="inline-block h-2 w-[120px] overflow-hidden rounded-[10px] bg-gray-200 align-middle">
                <span
                  className="block h-full rounded-[10px] bg-[linear-gradient(90deg,#f59e0b,#dc2626)] animate-pulse"
                  style={{ width: `${stockPercentage}%` }}
                />
              </span>
            </div>
          </div>

          <div className="relative z-10 w-full border-t-2 border-amber-400 bg-[linear-gradient(90deg,#1e0a4e,#4c1d95)] px-5 py-3 text-[13px] text-white">
            <div className="mx-auto max-w-4xl text-center">
              🎯 এখন পর্যন্ত <strong className="text-[20px] font-bold text-amber-300">{formatBanglaNumber(luckyDrawCount)}</strong> জন Lucky Draw-এ অংশ নিয়েছে — আপনিও সুযোগ নিন!
            </div>
          </div>
        </section>
      )}
    </>
  );
}
