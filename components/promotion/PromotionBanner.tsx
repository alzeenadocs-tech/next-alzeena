interface PromotionBannerProps {
  title1: string;
  title2: string;
  giftEmoji: string;
  ctaText: string;
  onCtaClick: () => void;
  whatsappLink: string;
  callLink: string;
}

export default function PromotionBanner({
  title1,
  title2,
  giftEmoji,
  ctaText,
  onCtaClick,
  whatsappLink,
  callLink,
}: PromotionBannerProps) {
  return (
    <div className="bg-gradient-to-br from-blue-600 to-purple-700 text-white py-12 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-3xl md:text-5xl font-bold mb-4">{title1}</h1>
        <h2 className="text-xl md:text-3xl font-semibold mb-6">{title2}</h2>
        <p className="text-lg md:text-xl mb-8 bg-yellow-500 text-gray-900 p-4 rounded-lg inline-block">
          {giftEmoji}
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <button
            onClick={onCtaClick}
            className="bg-white text-blue-700 px-8 py-4 rounded-full text-lg font-bold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-lg"
          >
            {ctaText}
          </button>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-2.5 rounded-full border border-emerald-300/60 bg-gradient-to-r from-emerald-500 to-green-600 px-8 py-4 text-lg font-bold text-white shadow-[0_14px_35px_rgba(16,185,129,0.4)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:from-emerald-400 hover:to-green-500 focus:outline-none focus:ring-4 focus:ring-emerald-200/50"
          >
            <svg className="h-6 w-6 transition-transform group-hover:rotate-6 group-hover:scale-110" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            <span>WhatsApp</span>
          </a>
          <a
            href={callLink}
            className="group inline-flex items-center gap-2.5 rounded-full border border-sky-300/60 bg-gradient-to-r from-sky-500 to-blue-600 px-8 py-4 text-lg font-bold text-white shadow-[0_14px_35px_rgba(14,165,233,0.4)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:from-sky-400 hover:to-blue-500 focus:outline-none focus:ring-4 focus:ring-sky-200/50"
          >
            <svg className="h-6 w-6 transition-transform group-hover:-rotate-12 group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.362-.271.527-.734.417-1.173L6.963 3.102A1.125 1.125 0 005.872 2.25H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
            </svg>
            <span>Call Now</span>
          </a>
        </div>
      </div>
    </div>
  );
}

