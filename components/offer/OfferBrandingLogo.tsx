import Image from "next/image";
import {
  getProductImageUrl,
  shouldUnoptimizeImage,
} from "../../config/api";

type OfferBrandingLogoProps = {
  logoPath?: string | null;
  title?: string;
};

export default function OfferBrandingLogo({
  logoPath,
  title = "Offer branding",
}: OfferBrandingLogoProps) {
  const imageSrc = getProductImageUrl(logoPath || undefined);
  const hasLogo = Boolean(logoPath?.trim());

  if (!hasLogo) return null;

  return (
    <section className="bg-[#12091f]">
      <div className="mx-auto h-[clamp(260px,58vw,560px)] max-w-4xl">
        <div className="relative h-full overflow-hidden rounded-2xl border border-amber-300/25 bg-white shadow-[0_18px_50px_rgba(0,0,0,0.35)]">
          <div className="relative h-full">
            <Image
              src={imageSrc}
              alt={title}
              fill
              unoptimized={shouldUnoptimizeImage(imageSrc)}
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 896px"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
