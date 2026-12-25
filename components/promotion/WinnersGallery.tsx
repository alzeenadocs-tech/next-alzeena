import { useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";

interface Winner {
  name: string;
  image: string;
}

interface WinnersGalleryProps {
  title: string;
  subtitle: string;
  winners: Winner[];
  ctaText: string;
  onCtaClick: () => void;
}

export default function WinnersGallery({
  title,
  subtitle,
  winners,
  ctaText,
  onCtaClick,
}: WinnersGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  return (
    <div className="bg-white py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl md:text-4xl font-bold text-center mb-4 text-gray-900">
          {title}
        </h2>
        <p className="text-lg md:text-xl text-center mb-8 text-gray-700">
          {subtitle}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 mb-8">
          {winners.map((winner, index) => (
            <div
              key={index}
              className="relative aspect-square rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow cursor-zoom-in"
              onClick={() => {
                setCurrentImageIndex(index);
                setLightboxOpen(true);
              }}
            >
              <img
                src={winner.image}
                alt={winner.name}
                className="object-contain w-full h-full"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
                <p className="text-white font-semibold text-center">{winner.name}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="text-center">
          <button
            onClick={onCtaClick}
            className="bg-green-600 text-white px-8 py-4 rounded-full text-lg font-bold hover:bg-green-700 transition-all transform hover:scale-105 shadow-lg"
          >
            {ctaText}
          </button>
        </div>

        {/* Lightbox for winner images */}
        {lightboxOpen && (
          <Lightbox
            open={lightboxOpen}
            close={() => setLightboxOpen(false)}
            slides={winners.map((winner) => ({
              src: winner.image,
              title: winner.name,
            }))}
            index={currentImageIndex}
            plugins={[Zoom]}
            on={{
              view: ({ index }) => setCurrentImageIndex(index),
            }}
          />
        )}
      </div>
    </div>
  );
}



