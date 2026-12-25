import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { getProductImageUrl, shouldUnoptimizeImage } from "../config/api";
import { addToCart } from "../store/cartSlice";
import { Product } from "../types/product";
import SizeSelectModal from "./SizeSelectModal";

interface ProductCardProps {
  product: Product;
  showLink?: boolean;
  small?: boolean;
  onAddToCart?: () => void;
}

export default function ProductCard({
  product,
  showLink,
  small,
  onAddToCart,
}: ProductCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [buyNow, setBuyNow] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();

  const sellPrice = Number(product.sell_price);
  const discountPrice = Number(product.discount_price);
  const flashSellPrice = Number(product.flash_sell_price);
  const currentPrice = flashSellPrice > 0 ? flashSellPrice : discountPrice > 0 ? discountPrice : sellPrice;
  const hasDiscount = sellPrice > currentPrice;

  const handleSizeSelect = (size: string, quantity: number) => {
    // Find the product detail for the selected size
    const detail = product.details.find(
      (detail) => detail.size.size_name === size
    );

    if (!detail) {
      return;
    }

    dispatch(
      addToCart({
        product: {
          id: product.id,
          product_name: product.product_name,
          product_image: product.product_image,
          sell_price: product.sell_price,
          discount_price: hasDiscount ? currentPrice : product.discount_price,
          size_id: detail.product_size_id,
          product_details_id: detail.id,
          product_code: product.product_code,
          slug: product.slug,
          product_category_id: product.product_category_id,
          product_sub_category_id: product.product_sub_category_id,
          category_name: product.category_name || product.product_category_name,
          sub_category_name:
            product.sub_category_name || product.product_sub_category_name,
          brand_name: product.brand_name || product.product_brand,
        },
        size,
        quantity,
        size_id: detail.product_size_id,
        product_details_id: detail.id,
      })
    );

    // Close the modal after adding to cart
    setModalOpen(false);

    if (buyNow) {
      router.push("/checkout");
    }
  };

  const handleProductClick = (e: React.MouseEvent) => {
    // Prevent navigation if clicking on buttons
    if ((e.target as HTMLElement).closest("button")) {
      return;
    }
    router.push(`/products/${product.slug || product.id}`);
  };

  const cardContent = (
    <div
      className={`group relative bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all hover:shadow-md ${
        small ? "max-w-[200px]" : ""
      }`}
    >
      {/* Product Image Container */}
      <div className="relative overflow-hidden aspect-[3/4] cursor-pointer" onClick={handleProductClick}>
        {/* Badge (NEW, Sale, or Discount) */}
        {hasDiscount && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded">
            SALE
          </span>
        )}
        {!hasDiscount && (
          <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded">
            NEW
          </span>
        )}
        {/* Product Image */}
        {(() => {
          const imageSrc = getProductImageUrl(product.product_image);
          return (
            <Image
              src={imageSrc}
              unoptimized={shouldUnoptimizeImage(imageSrc)}
              alt={product.product_name}
              fill
              className="object-cover group-hover:scale-110 transition duration-500"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          );
        })()}
      </div>

      {/* Product Info */}
      <div className="p-4">
        <h3 className="text-sm font-semibold text-gray-800 truncate cursor-pointer" onClick={handleProductClick}>
          {product.product_name}
        </h3>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-red-600 font-bold">
            ৳{currentPrice}
          </span>
          {hasDiscount && (
            <span className="text-gray-400 text-xs line-through">
              ৳{sellPrice}
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setBuyNow(false);
              setModalOpen(true);
            }}
            className="w-full py-2 text-[11px] border border-black rounded-lg font-bold hover:bg-black hover:text-white transition uppercase"
          >
            Add to Cart
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setBuyNow(true);
              setModalOpen(true);
            }}
            className="w-full py-2 text-[11px] bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition uppercase"
          >
            Order Now
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {showLink ? (
        <Link href={`/products/${product.slug || product.id}`}>
          {cardContent}
        </Link>
      ) : (
        cardContent
      )}

      {/* Size Selection Modal */}
      {modalOpen && (
        <SizeSelectModal
          product={product}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onConfirm={handleSizeSelect}
        />
      )}
    </>
  );
}
