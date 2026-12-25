interface InvestmentSectionProps {
  title: string;
  description: string;
  ctaText: string;
  onCtaClick: () => void;
}

export default function InvestmentSection({
  title,
  description,
  ctaText,
  onCtaClick,
}: InvestmentSectionProps) {
  return (
    <div className="bg-gradient-to-r from-green-600 to-teal-600 text-white py-12 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-2xl md:text-4xl font-bold mb-6">{title}</h2>
        <p className="text-lg md:text-xl mb-8 leading-relaxed">{description}</p>
        <button
          onClick={onCtaClick}
          className="bg-white text-green-700 px-8 py-4 rounded-full text-lg font-bold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-lg"
        >
          {ctaText}
        </button>
      </div>
    </div>
  );
}

