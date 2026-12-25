import { useState } from "react";
import { useDispatch } from "react-redux";
import { addToCart, openCart } from "../store/cartSlice";
import { Product } from "../types/product";
import ProductCard from "./ProductCard";
import SizeSelectModal from "./SizeSelectModal";

interface RelatedProductsProps {
  products: Product[];
}

export default function RelatedProducts({ products }: RelatedProductsProps) {
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const dispatch = useDispatch();

  const handleAddToCart = (
    product: Product,
    size: string,
    quantity: number
  ) => {
    // Find the product detail for the selected size
    const detail = product.details.find((d) => d.size.size_name === size);
    if (detail) {
      dispatch(
        addToCart({
          product: {
            id: product.id,
            product_name: product.product_name,
            product_image: product.product_image,
            sell_price: product.sell_price,
            size_id: detail.size.id,
            product_details_id: detail.id,
          },
          size,
          quantity,
          size_id: detail.size.id,
          product_details_id: detail.id,
        })
      );
    }
  };

  return (
    <div className="py-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Related Products
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAddToCart={() => setModalProduct(product)}
          />
        ))}
      </div>

      {modalProduct && (
        <SizeSelectModal
          product={modalProduct}
          open={!!modalProduct}
          onClose={() => setModalProduct(null)}
          onConfirm={(size, quantity) => {
            handleAddToCart(modalProduct, size, quantity);
            dispatch(openCart());
            setModalProduct(null);
          }}
        />
      )}
    </div>
  );
}
