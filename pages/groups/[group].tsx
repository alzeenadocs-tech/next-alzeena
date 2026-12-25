import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import ProductCard from "../../components/ProductCard";
import SizeFilter from "../../components/SizeFilter";
import { getApiUrl } from "../../config/api";
import { Product } from "../../types/product";

// Skeleton loader component
const ProductSkeleton = () => (
  <div className="bg-white rounded-lg shadow-sm overflow-hidden">
    <div className="aspect-square bg-gray-200 animate-pulse"></div>
    <div className="p-4 space-y-3">
      <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
      <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
      <div className="h-8 bg-gray-200 rounded w-full animate-pulse"></div>
    </div>
  </div>
);

// Text-only product card for initial load
const TextOnlyProductCard = ({ product }: { product: Product }) => (
  <div className="bg-white rounded-lg shadow-sm overflow-hidden">
    <div className="aspect-square bg-gray-100 flex items-center justify-center">
      <div className="text-gray-400">Loading image...</div>
    </div>
    <div className="p-4">
      <h3 className="text-lg font-semibold mb-2">{product.product_name}</h3>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xl font-bold">
          ৳{Number(product.sell_price).toLocaleString()}
        </span>
        {product.discount_price && (
          <>
            <span className="text-sm text-gray-500 line-through">
              ৳{Number(product.discount_price).toLocaleString()}
            </span>
            <span className="text-sm text-green-600">
              {Math.round(
                ((Number(product.discount_price) - Number(product.sell_price)) /
                  Number(product.discount_price)) *
                  100
              )}
              % off
            </span>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <button className="flex-1 bg-gray-100 text-gray-600 px-3 py-2 rounded-md text-sm font-medium">
          Add to Cart
        </button>
        <button className="flex-1 bg-gray-100 text-gray-600 px-3 py-2 rounded-md text-sm font-medium">
          Buy Now
        </button>
      </div>
    </div>
  </div>
);

export default function CategoryProductsPage() {
  const router = useRouter();
  const { group } = router.query;
  const categoryKey = group;
  const displayName = group ? group : "";

  const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [groupCategory, setGroupCategory] = useState<{ note: string } | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Fetch products data
  useEffect(() => {
    const fetchCategoryProducts = async () => {
      if (!categoryKey) return;

      try {
        setLoading(true);
        const res = await fetch(
          getApiUrl(`/public/api/group/category/product/${categoryKey}`)
        );
        if (!res.ok) {
          throw new Error("Failed to fetch products");
        }
        const data = await res.json();
        const products = Array.isArray(data.product_list)
          ? data.product_list
          : [];
        const related = Array.isArray(data.related_collection)
          ? data.related_collection
          : [];

        setCategoryProducts(products);
        setRelatedProducts(related);
        setGroupCategory(data.group_category || null);
        setLoading(false);

        // Start loading images after text content is loaded
        setTimeout(() => {
          setImagesLoaded(true);
        }, 100);
      } catch (err) {
        setError("Failed to load products");
        setLoading(false);
      }
    };

    fetchCategoryProducts();
  }, [categoryKey]);

  // Get all unique sizes from category products
  const allSizes = useMemo(() => {
    const set = new Set<string>();
    categoryProducts.forEach((p) =>
      p.details.forEach((d) => set.add(d.size.size_name))
    );
    return Array.from(set);
  }, [categoryProducts]);

  // Filter products by selected size
  const filteredProducts = selectedSize
    ? categoryProducts.filter((p) =>
        p.details.some((d) => d.size.size_name === selectedSize)
      )
    : categoryProducts;

  if (error) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">{error}</div>
          <button
            onClick={() => router.reload()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen">
      <div className="w-full max-w-[1920px] mx-auto">
        {/* Header */}
        <div className="w-full bg-white shadow-sm mb-6">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-gray-900 capitalize">
              {displayName || "Category"}
            </h1>
            {groupCategory?.note && (
              <div className="mt-2 p-3 bg-white border-2 border-green-500 rounded-md">
                <p className="text-gray-700 text-sm">{groupCategory.note}</p>
              </div>
            )}
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          {/* Size Filter */}
          <div className="mb-8">
            <SizeFilter
              sizes={allSizes}
              selectedSize={selectedSize}
              onChange={setSelectedSize}
            />
          </div>

          {/* Main Products Section */}
          <div className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Products</h2>
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {[...Array(10)].map((_, i) => (
                  <ProductSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center text-gray-500 py-16 bg-white rounded-lg shadow-sm">
                No products found in this category.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {filteredProducts.map((product) =>
                  imagesLoaded ? (
                    <ProductCard key={product.id} product={product} />
                  ) : (
                    <TextOnlyProductCard key={product.id} product={product} />
                  )
                )}
              </div>
            )}
          </div>

          {/* Related Products Section */}
          {relatedProducts.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Related Products
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {relatedProducts.map((product) =>
                  imagesLoaded ? (
                    <ProductCard key={product.id} product={product} />
                  ) : (
                    <TextOnlyProductCard key={product.id} product={product} />
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
