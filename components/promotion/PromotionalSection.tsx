
interface PromotionalSectionProps {
  imagePath: string;
  title: string;
  description: string;
  ctaText: string;
  onCtaClick: () => void;
}

export default function PromotionalSection({
  imagePath,
  title,
  description,
  ctaText,
  onCtaClick,
}: PromotionalSectionProps) {
  return (
    <div className="bg-gradient-to-r from-purple-600 to-pink-600 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="order-2 md:order-1">
            <h2 className="text-2xl md:text-4xl font-bold mb-6 text-white">
              {title}
            </h2>
            <div className="text-white text-lg mb-8 whitespace-pre-line">
              {description}
            </div>
            <button
              onClick={onCtaClick}
              className="bg-white text-purple-700 px-8 py-4 rounded-full text-lg font-bold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-lg"
            >
              {ctaText}
            </button>
          </div>
          <div className="order-1 md:order-2">
            <img
              src={imagePath}
              alt="Promotion"
              className="w-full rounded-lg shadow-2xl"
            />
          </div>
        </div>
      </div>
    </div>
  );
}


