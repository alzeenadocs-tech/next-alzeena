import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import ProductCard from "../../components/ProductCard";
import SizeSelectModal from "../../components/SizeSelectModal";
import { BASE_URL } from "../../config/api";
import { addToCart } from "../../store/cartSlice";
import { Product } from "../../types/product";

interface ApiResponse {
  data: any[];
  message: string;
  status: number;
}

interface ProductDetail {
  id: number;
  size: {
    id: number;
    size_name: string;
  };
  product_size_id: number;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [buyNow, setBuyNow] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const dispatch = useDispatch();
  const router = useRouter();

  // Get unique sizes from all products
  const availableSizes = Array.from(
    new Set(
      products.flatMap((product) =>
        product.details.map((detail) => detail.size.size_name)
      )
    )
  ).sort();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          `${BASE_URL}/public/api/all/product?limit=200`
        );
        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }
        const responseData: ApiResponse = await response.json();

        if (!responseData.data || !Array.isArray(responseData.data)) {
          throw new Error("Invalid data format received from API");
        }

        const transformedProducts: Product[] = responseData.data.map(
          (product: any) => ({
            id: product.id,
            product_name: product.product_name,
            product_image: product.product_image,
            sell_price: product.sell_price,
            discount_price: product.discount_price,
            slug: product.slug,
            description: product.description || "",
            specs: product.specs || {},
            careInstructions: product.care_instructions || [],
            details: Array.isArray(product.details)
              ? product.details.map((detail: ProductDetail) => ({
                  id: detail.id,
                  size: {
                    id: detail.size.id,
                    size_name: detail.size.size_name,
                  },
                  product_size_id: detail.product_size_id,
                }))
              : [],
            sizeChart: product.size_chart || {},
          })
        );

        setProducts(transformedProducts);
        setFilteredProducts(transformedProducts);
      } catch (err) {
        console.error("Error fetching products:", err);
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Filter products when size selection changes
  useEffect(() => {
    if (selectedSize) {
      const filtered = products.filter((product) =>
        product.details.some((detail) => detail.size.size_name === selectedSize)
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts(products);
    }
  }, [selectedSize, products]);

  const handleAddToCart = (
    product: Product,
    size: string,
    quantity: number
  ) => {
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
          size_id: detail.product_size_id,
          product_details_id: detail.id,
        },
        size,
        quantity,
        size_id: detail.product_size_id,
        product_details_id: detail.id,
      })
    );

    setModalProduct(null);

    if (buyNow) {
      router.push("/checkout");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-600 text-center">
          <h2 className="text-2xl font-bold mb-2">Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">All Products</h1>

      {/* Size Filter */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-3">Choose by your size</h2>
        <div className="flex flex-wrap gap-2">
          <button
            className={`px-4 py-1 rounded border font-medium transition-colors ${
              !selectedSize
                ? "bg-brand-green text-white border-brand-green"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
            }`}
            onClick={() => setSelectedSize(null)}
          >
            All Sizes
          </button>
          {availableSizes.map((size) => (
            <button
              key={size}
              className={`px-4 py-1 rounded border font-medium transition-colors ${
                selectedSize === size
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
              }`}
              onClick={() => setSelectedSize(size)}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {filteredProducts.map((product) => (
          <ProductCard
            key={`product-${product.id}-${product.product_name}`}
            product={product}
          />
        ))}
      </div>

      {modalProduct && (
        <SizeSelectModal
          product={modalProduct}
          open={!!modalProduct}
          onClose={() => setModalProduct(null)}
          onConfirm={(size: string, quantity: number) =>
            handleAddToCart(modalProduct, size, quantity)
          }
        />
      )}
    </div>
  );
}
