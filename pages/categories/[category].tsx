import Link from "next/link";
import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import ProductCard from "../../components/ProductCard";
import SizeFilter from "../../components/SizeFilter";
import { BASE_URL, getApiUrl } from "../../config/api";
import { Product } from "../../types/product";

// Sub Category interface
interface SubCategory {
  id: number;
  product_sub_category_name: string;
  product_sub_category_image?: string;
  slug?: string;
}

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

type Meta = {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
};

type CategoryProductsPageProps = {
  initialCategorySlug: string;
  initialProducts: Product[];
  initialMeta: Meta;
  initialCategoryName: string;
  initialSubCategories: SubCategory[];
  initialError: string | null;
};

export const getServerSideProps: GetServerSideProps<CategoryProductsPageProps> = async (ctx) => {
  const categoryParam = ctx.params?.category;
  const categorySlug = typeof categoryParam === "string" ? categoryParam : null;

  if (!categorySlug) {
    return { notFound: true };
  }

  // Allow CDN/edge caching if deployed behind one (e.g. Vercel/Cloudflare)
  ctx.res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

  const productsUrl = `${BASE_URL}/public/api/category/product/list/fast/${encodeURIComponent(categorySlug)}?page=1`;
  const subcatsUrl = `${BASE_URL}/public/api/category/subCategoriesList/${encodeURIComponent(categorySlug)}`;

  let initialProducts: Product[] = [];
  let initialMeta: Meta = {
    current_page: 1,
    per_page: 24,
    total: 0,
    last_page: 0,
    from: null,
    to: null,
  };
  let initialCategoryName =
    categorySlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") || "Category";
  let initialSubCategories: SubCategory[] = [];
  let initialError: string | null = null;

  try {
    const [productsRes, subcatsRes] = await Promise.all([
      fetch(productsUrl, { headers: { Accept: "application/json" } }),
      fetch(subcatsUrl, { headers: { Accept: "application/json" } }),
    ]);

    if (!productsRes.ok) {
      initialError = "Failed to load products";
    } else {
      const data = await productsRes.json();

      // Handle different response structures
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
      }

      if (data?.category_name) {
        initialCategoryName = data.category_name;
      } else if (data?.product_category_name) {
        initialCategoryName = data.product_category_name;
      }
    }

    if (subcatsRes.ok) {
      const subcatsData = await subcatsRes.json();
      const arr = Array.isArray(subcatsData) ? subcatsData : (subcatsData?.data || []);
      initialSubCategories = Array.isArray(arr) ? arr : [];
    }
  } catch {
    initialError = "Failed to load products";
  }

  return {
    props: {
      initialCategorySlug: categorySlug,
      initialProducts,
      initialMeta,
      initialCategoryName,
      initialSubCategories,
      initialError,
    },
  };
};

export default function CategoryProductsPage({
  initialCategorySlug,
  initialProducts,
  initialMeta,
  initialCategoryName,
  initialSubCategories,
  initialError,
}: CategoryProductsPageProps) {
  const router = useRouter();
  const { category } = router.query;
  const categorySlug = Array.isArray(category) ? category[0] : category;

  const [categoryProducts, setCategoryProducts] = useState<Product[]>(initialProducts);
  const [categoryName, setCategoryName] = useState<string>(initialCategoryName);
  const [subCategories, setSubCategories] = useState<SubCategory[]>(initialSubCategories);
  const [loading, setLoading] = useState(false);
  const [loadingSubCategories, setLoadingSubCategories] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(initialMeta.current_page ?? 1);
  const [lastPage, setLastPage] = useState(initialMeta.last_page ?? 1);
  const [hasMore, setHasMore] = useState(
    (initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1)
  );
  const observerTarget = useRef<HTMLDivElement>(null);

  // Fetch products with pagination
  const fetchCategoryProducts = useCallback(async (page: number = 1, append: boolean = false) => {
    if (!categorySlug) return;

    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const res = await fetch(
        getApiUrl(`/public/api/category/product/list/fast/${categorySlug}?page=${page}`)
      );
      if (!res.ok) {
        throw new Error("Failed to fetch products");
      }
      const data = await res.json();
      
      // Handle different response structures
      let products: Product[] = [];
      if (Array.isArray(data)) {
        products = data;
      } else if (Array.isArray(data.data)) {
        products = data.data;
      } else if (Array.isArray(data.products)) {
        products = data.products;
      } else if (Array.isArray(data.product_list)) {
        products = data.product_list;
      }

      // Handle pagination metadata
      if (data.meta) {
        setCurrentPage(data.meta.current_page);
        setLastPage(data.meta.last_page);
        setHasMore(data.meta.current_page < data.meta.last_page);
      }

      // Set category name if available in response (only on first load)
      if (!append) {
        if (data.category_name) {
          setCategoryName(data.category_name);
        } else if (data.product_category_name) {
          setCategoryName(data.product_category_name);
        } else {
          // Fallback: capitalize slug
          setCategoryName(
            categorySlug
              .split("-")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ")
          );
        }
      }

      if (append) {
        setCategoryProducts((prev) => [...prev, ...products]);
      } else {
        setCategoryProducts(products);
      }
    } catch (err) {
      console.error("Error fetching category products:", err);
      if (!append) {
        setError("Failed to load products");
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [categorySlug]);

  // Sync state from SSR props (important for client-side navigation)
  useEffect(() => {
    setCategoryProducts(initialProducts);
    setCategoryName(initialCategoryName);
    setSubCategories(initialSubCategories);
    setError(initialError);
    setLoading(false);
    setLoadingSubCategories(false);
    setCurrentPage(initialMeta.current_page ?? 1);
    setLastPage(initialMeta.last_page ?? 1);
    setHasMore((initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1));
  }, [initialCategorySlug]);

  // Initial load (fallback only if SSR didn't provide anything)
  useEffect(() => {
    if (!categorySlug) {
      return;
    }
    if (categorySlug === initialCategorySlug) return;
    fetchCategoryProducts(1, false);
  }, [categorySlug, fetchCategoryProducts]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = currentPage + 1;
          if (nextPage <= lastPage) {
            fetchCategoryProducts(nextPage, true);
          }
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loadingMore, loading, currentPage, lastPage, fetchCategoryProducts]);

  // Fetch subcategories (fallback only if SSR didn't provide anything)
  useEffect(() => {
    const fetchSubCategories = async () => {
      if (!categorySlug) return;
      if (categorySlug === initialCategorySlug && initialSubCategories.length > 0) return;

      try {
        setLoadingSubCategories(true);
        const res = await fetch(
          `${BASE_URL}/public/api/category/subCategoriesList/${categorySlug}`
        );
        if (!res.ok) {
          throw new Error("Failed to fetch subcategories");
        }
        const data = await res.json();
        const subCategories = Array.isArray(data) ? data : (data.data || []);
        setSubCategories(Array.isArray(subCategories) ? subCategories : []);
      } catch (err) {
        console.error("Error fetching subcategories:", err);
        setSubCategories([]);
      } finally {
        setLoadingSubCategories(false);
      }
    };

    fetchSubCategories();
  }, [categorySlug, initialCategorySlug, initialSubCategories.length]);

  // Get all unique sizes from category products (same as groups page)
  const allSizes = useMemo(() => {
    const set = new Set<string>();
    categoryProducts.forEach((p) => {
      if (p.details && Array.isArray(p.details)) {
        p.details.forEach((d) => {
          if (d?.size?.size_name) set.add(d.size.size_name);
        });
      }
    });
    return Array.from(set);
  }, [categoryProducts]);

  // Filter products by selected size (same as groups page)
  const filteredProducts = selectedSize
    ? categoryProducts.filter((p) =>
        p.details &&
        Array.isArray(p.details) &&
        p.details.some((d) => d?.size?.size_name === selectedSize)
      )
    : categoryProducts;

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
        <div className="w-full bg-white shadow-sm mb-6">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-gray-900">
              {categoryName || "Category"}
            </h1>
          </div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar - Subcategories only (same filter placement as groups in main area) */}
            <aside className="w-full lg:w-72 flex-shrink-0 order-2 lg:order-1">
              <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-lg border-2 border-red-100 p-6 sticky top-4">
                <div className="flex items-center gap-2 mb-6 pb-4 border-b-2 border-red-200">
                  <div className="w-1 h-8 bg-red-600 rounded-full"></div>
                  <h2 className="text-xl font-bold text-gray-900">Sub Categories</h2>
                </div>
                {loadingSubCategories ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, index) => (
                      <div
                        key={index}
                        className="h-12 bg-gradient-to-r from-gray-200 to-gray-100 rounded-lg animate-pulse"
                      />
                    ))}
                  </div>
                ) : subCategories.length > 0 ? (
                  <ul className="space-y-2">
                    {subCategories.map((subCategory) => (
                      <li key={subCategory.id}>
                        <Link
                          href={`/subcategories/${subCategory.slug ?? slugify(subCategory.product_sub_category_name)}`}
                          className="group flex items-center gap-3 px-4 py-3 text-gray-700 bg-white hover:bg-red-600 hover:text-white rounded-lg border border-gray-200 hover:border-red-600 transition-all duration-300 hover:shadow-md hover:scale-[1.02]"
                        >
                          <span className="flex-shrink-0 w-2 h-2 bg-red-600 rounded-full group-hover:bg-white transition-colors duration-300" />
                          <span className="font-medium text-sm group-hover:font-semibold transition-all duration-300">
                            {subCategory.product_sub_category_name}
                          </span>
                          <svg
                            className="ml-auto w-4 h-4 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all duration-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <p className="text-gray-500 text-sm">No subcategories available</p>
                  </div>
                )}
              </div>
            </aside>

            {/* Main Content - Filter + Products (same as groups page) */}
            <div className="flex-1 order-1 lg:order-2">
              {/* Size Filter - same as groups: mb-8 wrapper */}
              <div className="mb-8">
                {allSizes.length > 0 ? (
                  <SizeFilter
                    sizes={allSizes}
                    selectedSize={selectedSize}
                    onChange={setSelectedSize}
                  />
                ) : !loading ? (
                  <div className="text-sm text-gray-500 italic">
                    Size filter will appear when products with sizes are available.
                  </div>
                ) : null}
              </div>

              {/* Main Products Section - same as groups */}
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
                    No products found in this category.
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
                      <div className="text-center text-gray-500 py-8 mt-8">
                        All products loaded
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
