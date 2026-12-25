import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  getImageUrl,
  getProductImageUrl,
  shouldUnoptimizeImage,
} from "../config/api";

interface ProductGalleryProps {
  mainImage: string;
  galleryImages: string[];
  productName: string;
}

function getFilename(path: string) {
  return path.split("/").pop();
}

export default function ProductGallery({
  mainImage,
  galleryImages,
  productName,
}: ProductGalleryProps) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Remove any gallery image whose filename matches the main image filename
  const mainImageFilename = getFilename(mainImage);
  const allImages = useMemo(() => {
    const filteredGalleryImages = galleryImages.filter(
      (img) => getFilename(img) !== mainImageFilename
    );
    return [mainImage, ...filteredGalleryImages].slice(0, 5); // Limit to 5 images (1 main + 4 thumbnails)
  }, [galleryImages, mainImage, mainImageFilename]);

  const getSrcForIndex = (idx: number) => {
    const img = allImages[idx] || allImages[0];
    // In this codebase, the main image comes from product image base URL,
    // while gallery images use the general image base URL.
    return idx === 0 ? getProductImageUrl(img) : getImageUrl(img);
  };

  const changeImg = (src: string) => {
    const index = allImages.findIndex((img) => 
      getFilename(img) === getFilename(src)
    );
    if (index !== -1) {
      setSelectedImage(index);
    }
  };

  const closeLightbox = () => setLightboxOpen(false);

  const goNext = () => {
    if (allImages.length <= 1) return;
    setSelectedImage((prev) => (prev + 1) % allImages.length);
  };

  const goPrev = () => {
    if (allImages.length <= 1) return;
    setSelectedImage((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  // Lightbox UX: lock scroll + keyboard controls
  useEffect(() => {
    if (!lightboxOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightboxOpen, allImages.length]);

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        className="relative rounded-3xl overflow-hidden bg-gray-100 w-full cursor-zoom-in"
        aria-label="Zoom product image"
      >
        <img
          id="main-img"
          src={getSrcForIndex(selectedImage)}
          alt={productName}
          className="w-full h-full object-contain bg-white"
          style={{ aspectRatio: "1/1" }}
        />
        <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
          Click to zoom
        </div>
      </button>

      {/* Thumbnail Grid (4 images) */}
      <div className="grid grid-cols-4 gap-4">
        {allImages.slice(0, 4).map((image, index) => (
          <div
            key={index}
            className={`relative rounded-xl cursor-pointer overflow-hidden ${
              selectedImage === index
                ? "border-2 border-red-600"
                : "border-2 border-transparent hover:border-gray-300"
            }`}
            style={{ aspectRatio: "1/1" }}
            onClick={() => {
              setSelectedImage(index);
              changeImg(image);
            }}
          >
            {(() => {
              const imageSrc =
                index === 0 ? getProductImageUrl(image) : getImageUrl(image);
              return (
                <Image
                  src={imageSrc}
                  unoptimized={shouldUnoptimizeImage(imageSrc)}
                  alt={`${productName} - Thumbnail ${index + 1}`}
                  fill
                  className="object-contain bg-white"
                  sizes="(max-width: 768px) 25vw, 20vw"
                />
              );
            })()}
          </div>
        ))}
        {/* Fill remaining slots if less than 4 images */}
        {allImages.length < 4 &&
          Array.from({ length: 4 - allImages.length }).map((_, index) => (
            <div
              key={`empty-${index}`}
              className="bg-gray-100 aspect-square rounded-xl"
            ></div>
          ))}
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label="Image zoom"
        >
          <div
            className="relative w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLightbox}
              className="absolute -top-12 right-0 text-white/90 hover:text-white text-3xl leading-none"
              aria-label="Close zoom"
            >
              ×
            </button>

            <div className="relative bg-black rounded-xl overflow-hidden">
              <img
                src={getSrcForIndex(selectedImage)}
                alt={`${productName} - Zoom`}
                className="w-full max-h-[80vh] object-contain bg-black"
              />

              {allImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/25 text-white rounded-full w-12 h-12 flex items-center justify-center backdrop-blur"
                    aria-label="Previous image"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/25 text-white rounded-full w-12 h-12 flex items-center justify-center backdrop-blur"
                    aria-label="Next image"
                  >
                    ›
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/15 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur">
                    {selectedImage + 1} / {allImages.length}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
