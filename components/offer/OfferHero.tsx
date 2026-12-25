import Image from "next/image";
import {
  getProductImageUrl,
  shouldUnoptimizeImage,
} from "../../config/api";
import { PromotionConfig, PromotionProduct } from "../../types/promotion";

type OfferHeroProps = {
  config: PromotionConfig;
  countdown: {
    hours: string;
    minutes: string;
    seconds: string;
    expired: boolean;
  };
  products: PromotionProduct[];
  whatsappLink: string;
  callLink: string;
  formatMoney: (value: number) => string;
  onPrimaryAction: () => void;
};

export default function OfferHero({
  config,
  countdown,
  products,
  whatsappLink,
  callLink,
  formatMoney,
  onPrimaryAction,
}: OfferHeroProps) {
  return (
    <>
      <div className="sticky top-0 z-40 border-b border-amber-400/30 bg-gradient-to-r from-slate-950 via-violet-950 to-slate-950 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <span className="text-lg">{config.header.icon || "Offer"}</span>
              <span>{config.header.title}</span>
            </div>
            <div className="text-xs text-white/75">{config.header.sub_title}</div>
          </div>
          <button
            onClick={onPrimaryAction}
            className="rounded-full bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 transition hover:scale-[1.02]"
          >
            {config.header.button_text || "Order Now"}
          </button>
        </div>
      </div>

      {config.countdown.enabled && !countdown.expired && (
        <section className="border-b border-red-400/20 bg-red-600/95 px-4 py-2.5 text-center">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-red-100">
            {config.countdown.title}
          </p>
          <div className="flex justify-center gap-3">
            {[
              { label: "Hours", value: countdown.hours },
              { label: "Minutes", value: countdown.minutes },
              { label: "Seconds", value: countdown.seconds },
            ].map((item) => (
              <div
                key={item.label}
                className="min-w-[72px] rounded-xl bg-black/20 px-3 py-2"
              >
                <div className="text-2xl font-black leading-none text-white">{item.value}</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.2em] text-red-100/80">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="relative w-full overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.18),_transparent_30%),linear-gradient(135deg,_#0f0c29_0%,_#302b63_45%,_#1e1b4b_100%)] px-4 py-16">
        <div className="mx-auto flex w-full max-w-6xl justify-center">
          <div className="flex max-w-3xl flex-col items-center text-center">
            <div className="inline-flex rounded-full border border-amber-300/40 bg-amber-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-amber-200">
              {config.header.sub_title}
            </div>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight sm:text-5xl">
              {config.promotion.title_1}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-white/75">{config.promotion.title_2}</p>
            <div className="mt-6 inline-flex rounded-2xl bg-amber-400 px-5 py-3 text-lg font-bold text-slate-950 shadow-[0_20px_60px_rgba(245,158,11,0.3)]">
              {config.promotion.gift_emoji}
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <button
                onClick={onPrimaryAction}
                className="rounded-full bg-red-600 px-7 py-4 font-bold text-white shadow-[0_16px_40px_rgba(220,38,38,0.35)] transition hover:-translate-y-0.5"
              >
                {config.promotion.cta_text}
              </button>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2.5 rounded-full border border-emerald-300/50 bg-gradient-to-r from-emerald-500 to-green-600 px-7 py-4 font-bold text-white shadow-[0_14px_35px_rgba(16,185,129,0.35)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:from-emerald-400 hover:to-green-500 focus:outline-none focus:ring-4 focus:ring-emerald-300/40"
              >
                <svg className="h-5 w-5 transition-transform group-hover:rotate-6 group-hover:scale-110" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                <span>WhatsApp</span>
              </a>
              <a
                href={callLink}
                className="group inline-flex items-center gap-2.5 rounded-full border border-sky-300/50 bg-gradient-to-r from-sky-500 to-blue-600 px-7 py-4 font-bold text-white shadow-[0_14px_35px_rgba(14,165,233,0.35)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:from-sky-400 hover:to-blue-500 focus:outline-none focus:ring-4 focus:ring-sky-300/40"
              >
                <svg className="h-5 w-5 transition-transform group-hover:-rotate-12 group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.362-.271.527-.734.417-1.173L6.963 3.102A1.125 1.125 0 005.872 2.25H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                </svg>
                <span>Call Now</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
