import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { addToCart } from "../store/cartSlice";
import { Product } from "../types/product";

interface ProductDetailsProps {
  product: Product;
}

export default function ProductDetails({ product }: ProductDetailsProps) {
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedDetail, setSelectedDetail] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const dispatch = useDispatch();
  const router = useRouter();

  const sellPrice = Number(product.sell_price);
  const discountPrice = Number(product.discount_price);
  const flashSellPrice = Number(product.flash_sell_price);
  const currentPrice = flashSellPrice > 0 ? flashSellPrice : discountPrice > 0 ? discountPrice : sellPrice;
  const hasDiscount = sellPrice > currentPrice;

  // Get available sizes:
  // - Pre-order: show all active sizes (ignore pro_qty)
  // - Regular: show active + in stock sizes
  const isPreOrder = !!product.is_pre_order;
  const availableSizes = product.details.filter((detail: any) => {
    const isActive = detail.active === 1 || detail.active === true || detail.active === undefined;
    if (!isActive) return false;
    if (isPreOrder) return true;
    return Number(detail.pro_qty ?? 0) > 0;
  });

  useEffect(() => {
    if (availableSizes.length > 0) {
      const firstDetail = availableSizes[0];
      setSelectedSize(firstDetail.size.size_name);
      setSelectedDetail(firstDetail);
    }
  }, [isPreOrder, product.details, availableSizes.length]);

  const handleSizeSelect = (detail: any) => {
    setSelectedSize(detail.size.size_name);
    setSelectedDetail(detail);
  };

  const updateQty = (val: number) => {
    const newQty = quantity + val;
    if (newQty >= 1 && newQty <= 10) {
      setQuantity(newQty);
    }
  };

  const handleAddToCart = () => {
    if (selectedDetail) {
      dispatch(
        addToCart({
          product: {
            id: product.id,
            product_name: product.product_name,
            product_image: product.product_image,
            sell_price: product.sell_price,
            discount_price: hasDiscount ? currentPrice : product.discount_price,
            size_id: selectedDetail.size.id,
            product_details_id: selectedDetail.id,
            product_code: product.product_code,
            slug: product.slug,
            product_category_id: product.product_category_id,
            product_sub_category_id: product.product_sub_category_id,
            category_name: product.category_name || product.product_category_name,
            sub_category_name:
              product.sub_category_name || product.product_sub_category_name,
            brand_name: product.brand_name || product.product_brand,
          },
          size: selectedSize,
          quantity,
          size_id: selectedDetail.size.id,
          product_details_id: selectedDetail.id,
        })
      );
    }
  };

  const handleOrderNow = () => {
    if (selectedDetail) {
      handleAddToCart();
      router.push("/checkout");
    }
  };

  return (
    <div className="flex flex-col">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.product_name}</h1>
      <p className="text-gray-500 mb-6">SKU: {product.product_code || product.slug}</p>

      {/* Price */}
      <div className="flex items-center gap-4 mb-8">
        <span className="text-4xl font-black text-red-600">
          ৳{currentPrice}
        </span>
        {hasDiscount && (
          <span className="text-xl text-gray-400 line-through">৳{sellPrice}</span>
        )}
      </div>

      {/* Size Selection */}
      <div className="mb-6">
        <h4 className="font-bold mb-4">Select Size</h4>
        <div className="flex gap-4">
          {availableSizes.map((detail: any) => (
            <button
              key={detail.size.size_name}
              onClick={() => handleSizeSelect(detail)}
              className={`size-btn w-12 h-12 border-2 rounded-xl font-bold transition ${
                selectedSize === detail.size.size_name
                  ? "border-red-600 text-red-600"
                  : "border-gray-300 hover:border-red-600"
              }`}
            >
              {detail.size.size_name}
            </button>
          ))}
        </div>
      </div>

      {/* Quantity */}
      <div className="mb-8">
        <h4 className="font-bold mb-4">Quantity</h4>
        <div className="flex items-center bg-gray-100 w-max rounded-2xl p-1">
          <button
            onClick={() => updateQty(-1)}
            className="w-10 h-10 flex items-center justify-center font-bold hover:bg-gray-200 rounded-lg transition"
          >
            -
          </button>
          <input
            type="text"
            id="qty"
            value={quantity}
            readOnly
            className="w-12 bg-transparent text-center font-bold border-none outline-none"
          />
          <button
            onClick={() => updateQty(1)}
            className="w-10 h-10 flex items-center justify-center font-bold hover:bg-gray-200 rounded-lg transition"
          >
            +
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 mt-8">
        <button
          onClick={handleAddToCart}
          disabled={!selectedSize}
          className="flex-1 bg-black text-white py-4 rounded-2xl font-bold hover:bg-gray-800 transition-all active:scale-95 uppercase tracking-wider text-sm md:text-base"
        >
          ADD TO CART
        </button>
        <Link href="/checkout" className="flex-1">
          <button
            onClick={handleOrderNow}
            disabled={!selectedSize}
            className="w-full h-full bg-red-600 text-white py-4 rounded-2xl font-bold hover:bg-red-700 transition-all active:scale-95 uppercase tracking-wider text-sm md:text-base shadow-lg shadow-red-200"
          >
            ORDER NOW
          </button>
        </Link>
      </div>
    </div>
  );
}
