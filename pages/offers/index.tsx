import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ProductCard from "../../components/ProductCard";
import SizeFilter from "../../components/SizeFilter";
import { BASE_URL, getApiUrl } from "../../config/api";
import { Product } from "../../types/product";

type Meta = {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
};

type OffersPageProps = {
  initialProducts: Product[];
  initialMeta: Meta;
  initialError: string | null;
};

export const getServerSideProps: GetServerSideProps<OffersPageProps> = async (ctx) => {
  ctx.res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

  const url = `${BASE_URL}/public/api/all/offer/product/fast?page=1`;

  let initialProducts: Product[] = [];
  let initialMeta: Meta = {
    current_page: 1,
    per_page: 24,
    total: 0,
    last_page: 0,
    from: null,
    to: null,
  };
  let initialError: string | null = null;

  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      initialError = "Failed to load offers";
    } else {
      const data = await res.json();

      if (Array.isArray(data)) {
        initialProducts = data;
      } else if (Array.isArray(data.data)) {
        initialProducts = data.data;
      } else if (Array.isArray(data.products)) {
        initialProducts = data.products;
      } else if (Array.isArray(data.product_list)) {
        initialProducts = data.product_list;
      }

      if (data?.meta) {
        initialMeta = data.meta;
      } else if (typeof data?.current_page === "number" && typeof data?.last_page === "number") {
        // fallback meta shape
        initialMeta = {
          current_page: data.current_page,
          per_page: data.per_page ?? 24,
          total: data.total ?? 0,
          last_page: data.last_page,
          from: data.from ?? null,
          to: data.to ?? null,
        };
      }
    }
  } catch {
    initialError = "Failed to load offers";
  }

  return {
    props: {
      initialProducts,
      initialMeta,
      initialError,
    },
  };
};

export default function OffersPage({ initialProducts, initialMeta, initialError }: OffersPageProps) {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(initialMeta.current_page ?? 1);
  const [lastPage, setLastPage] = useState(initialMeta.last_page ?? 1);
  const [hasMore, setHasMore] = useState(
    (initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1)
  );
  const observerTarget = useRef<HTMLDivElement>(null);

  const fetchOfferProducts = useCallback(async (page: number = 1, append: boolean = false) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const res = await fetch(getApiUrl(`/public/api/all/offer/product/fast?page=${page}`), {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to fetch offers");
      const data = await res.json();

      let list: Product[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (Array.isArray(data.data)) {
        list = data.data;
      } else if (Array.isArray(data.products)) {
        list = data.products;
      } else if (Array.isArray(data.product_list)) {
        list = data.product_list;
      }

      if (data?.meta) {
        setCurrentPage(data.meta.current_page);
        setLastPage(data.meta.last_page);
        setHasMore(data.meta.current_page < data.meta.last_page);
      }

      if (append) setProducts((prev) => [...prev, ...list]);
      else setProducts(list);
    } catch (err) {
      console.error("Offer fetch error:", err);
      if (!append) setError("Failed to load offers");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Sync state from SSR props (important for client-side navigation)
  useEffect(() => {
    setProducts(initialProducts);
    setError(initialError);
    setLoading(false);
    setLoadingMore(false);
    setCurrentPage(initialMeta.current_page ?? 1);
    setLastPage(initialMeta.last_page ?? 1);
    setHasMore((initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1));
  }, [initialProducts, initialMeta.current_page, initialMeta.last_page, initialError]);

  // Infinite scroll observer (same pattern as categories page)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = currentPage + 1;
          if (nextPage <= lastPage) {
            fetchOfferProducts(nextPage, true);
          }
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) observer.observe(currentTarget);

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [hasMore, loadingMore, loading, currentPage, lastPage, fetchOfferProducts]);

  // Get all unique sizes from loaded products
  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.details && Array.isArray(p.details)) {
        p.details.forEach((d) => {
          if (d?.size?.size_name) set.add(d.size.size_name);
        });
      }
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = selectedSize
    ? products.filter(
        (p) =>
          p.details &&
          Array.isArray(p.details) &&
          p.details.some((d) => d?.size?.size_name === selectedSize)
      )
    : products;

  if (error) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">{error}</div>
          <button
            type="button"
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
            <h1 className="text-2xl font-bold text-gray-900">Offers</h1>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          {/* Size Filter */}
          <div className="mb-8">
            {allSizes.length > 0 ? (
              <SizeFilter sizes={allSizes} selectedSize={selectedSize} onChange={setSelectedSize} />
            ) : !loading ? (
              <div className="text-sm text-gray-500 italic">
                Size filter will appear when products with sizes are available.
              </div>
            ) : null}
          </div>

          {/* Products */}
          <div className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Products</h2>
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="bg-white rounded-lg shadow-sm overflow-hidden">
                    <div className="aspect-square bg-gray-200 animate-pulse" />
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
                      <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
                      <div className="h-8 bg-gray-200 rounded w-full animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center text-gray-500 py-16 bg-white rounded-lg shadow-sm">
                No products found in offers.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Infinite scroll trigger */}
                {hasMore && (
                  <div ref={observerTarget} className="mt-8">
                    {loadingMore && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                        {[...Array(5)].map((_, i) => (
                          <div key={i} className="bg-white rounded-lg shadow-sm overflow-hidden">
                            <div className="aspect-square bg-gray-200 animate-pulse" />
                            <div className="p-4 space-y-3">
                              <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
                              <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
                              <div className="h-8 bg-gray-200 rounded w-full animate-pulse" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {!hasMore && filteredProducts.length > 0 && (
                  <div className="text-center text-gray-500 py-8 mt-8">All products loaded</div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
