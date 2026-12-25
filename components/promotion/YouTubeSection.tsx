interface YouTubeSectionProps {
  videoId: string;
  title: string;
  ctaText: string;
  onCtaClick: () => void;
}

export default function YouTubeSection({
  videoId,
  title,
  ctaText,
  onCtaClick,
}: YouTubeSectionProps) {
  return (
    <div className="bg-gray-50 py-8 md:py-12 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-2xl md:text-4xl font-bold text-center mb-6 md:mb-8 text-gray-900">
          {title}
        </h2>
        <div className="w-full mx-auto px-2 md:px-4">
          <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
            <iframe
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=1&showinfo=0&rel=0&modestbranding=1&iv_load_policy=3&fs=0&cc_load_policy=0&disablekb=1&playsinline=1`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute top-0 left-0 w-full h-full rounded-lg shadow-2xl"
              style={{ objectFit: 'contain' }}
            ></iframe>
          </div>
        </div>
        <div className="text-center mt-6 md:mt-8">
          <button
            onClick={onCtaClick}
            className="bg-red-600 text-white px-6 md:px-8 py-3 md:py-4 rounded-full text-base md:text-lg font-bold hover:bg-red-700 transition-all transform hover:scale-105 shadow-lg"
          >
            {ctaText}
          </button>
        </div>
      </div>
    </div>
  );
}

