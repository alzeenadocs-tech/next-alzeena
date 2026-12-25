import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import Link from "next/link";
import ProductCard from "../../components/ProductCard";
import SizeFilter from "../../components/SizeFilter";
import { BASE_URL, getApiUrl } from "../../config/api";
import { Product } from "../../types/product";

// Sub Category interface (same shape as categories page)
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

type SubcategoryProductsPageProps = {
  initialSubcategorySlug: string;
  initialProducts: Product[];
  initialMeta: Meta;
  initialSubcategoryName: string;
  initialCategorySlug: string | null;
  initialSubCategories: SubCategory[];
  initialError: string | null;
};

function extractCategorySlugFromResponse(data: any): string | null {
  const direct =
    data?.category_slug ||
    data?.product_category_slug ||
    data?.category?.slug ||
    data?.category?.category_slug ||
    data?.product_category?.slug ||
    data?.product_category?.category_slug;
  return typeof direct === "string" && direct.length > 0 ? direct : null;
}

export const getServerSideProps: GetServerSideProps<SubcategoryProductsPageProps> = async (ctx) => {
  const slugParam = ctx.params?.slug;
  const subcategorySlug = typeof slugParam === "string" ? slugParam : null;

  if (!subcategorySlug) {
    return { notFound: true };
  }

  ctx.res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

  const productsUrl = `${BASE_URL}/public/api/subcategory/product/list/fast/${encodeURIComponent(subcategorySlug)}?page=1`;

  let initialProducts: Product[] = [];
  let initialMeta: Meta = {
    current_page: 1,
    per_page: 24,
    total: 0,
    last_page: 0,
    from: null,
    to: null,
  };
  let initialSubcategoryName =
    subcategorySlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") || "Subcategory";
  let initialCategorySlug: string | null = null;
  let initialSubCategories: SubCategory[] = [];
  let initialError: string | null = null;

  try {
    const res = await fetch(productsUrl, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      initialError = "Failed to load products";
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
      }

      if (data?.subcategory_name) {
        initialSubcategoryName = data.subcategory_name;
      } else if (data?.product_sub_category_name) {
        initialSubcategoryName = data.product_sub_category_name;
      }

      // Try to get parent category slug directly from API response if available
      initialCategorySlug = extractCategorySlugFromResponse(data);
    }
  } catch {
    initialError = "Failed to load products";
  }

  // Fetch subcategory list for sidebar (like categories page)
  // If category slug isn't present in the response, infer it by scanning categories -> subCategoriesList
  try {
    if (!initialError) {
      if (!initialCategorySlug) {
        const categoriesRes = await fetch(`${BASE_URL}/public/api/categoriesList`, {
          headers: { Accept: "application/json" },
        });
        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          const categoriesArr = Array.isArray(categoriesData)
            ? categoriesData
            : categoriesData?.data ?? [];

          for (const cat of categoriesArr as any[]) {
            const catSlug =
              (typeof cat?.slug === "string" && cat.slug) ||
              (typeof cat?.product_category_slug === "string" && cat.product_category_slug) ||
              (typeof cat?.product_category_name === "string" && slugify(cat.product_category_name)) ||
              null;
            if (!catSlug) continue;

            const subcatsRes = await fetch(
              `${BASE_URL}/public/api/category/subCategoriesList/${encodeURIComponent(catSlug)}`,
              { headers: { Accept: "application/json" } }
            );
            if (!subcatsRes.ok) continue;

            const subcatsData = await subcatsRes.json();
            const arr = Array.isArray(subcatsData) ? subcatsData : subcatsData?.data ?? [];
            const subcatsArr = Array.isArray(arr) ? (arr as any[]) : [];

            const match = subcatsArr.find((sc) => {
              const scSlug =
                (typeof sc?.slug === "string" && sc.slug) ||
                (typeof sc?.product_sub_category_name === "string" &&
                  slugify(sc.product_sub_category_name)) ||
                null;
              return scSlug === subcategorySlug;
            });

            if (match) {
              initialCategorySlug = catSlug;
              initialSubCategories = subcatsArr as SubCategory[];
              break;
            }
          }
        }
      } else {
        const subcatsRes = await fetch(
          `${BASE_URL}/public/api/category/subCategoriesList/${encodeURIComponent(initialCategorySlug)}`,
          { headers: { Accept: "application/json" } }
        );
        if (subcatsRes.ok) {
          const subcatsData = await subcatsRes.json();
          const arr = Array.isArray(subcatsData) ? subcatsData : subcatsData?.data ?? [];
          initialSubCategories = Array.isArray(arr) ? (arr as SubCategory[]) : [];
        }
      }
    }
  } catch {
    // no-op: sidebar is optional
  }

  return {
    props: {
      initialSubcategorySlug: subcategorySlug,
      initialProducts,
      initialMeta,
      initialSubcategoryName,
      initialCategorySlug,
      initialSubCategories,
      initialError,
    },
  };
};

export default function SubcategoryProductsPage({
  initialSubcategorySlug,
  initialProducts,
  initialMeta,
  initialSubcategoryName,
  initialCategorySlug,
  initialSubCategories,
  initialError,
}: SubcategoryProductsPageProps) {
  const router = useRouter();
  const { slug } = router.query;
  const subcategorySlug = Array.isArray(slug) ? slug[0] : slug;

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [subcategoryName, setSubcategoryName] = useState<string>(initialSubcategoryName);
  const [loading, setLoading] = useState(false);
  const [subCategories, setSubCategories] = useState<SubCategory[]>(initialSubCategories);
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
  const fetchSubcategoryProducts = useCallback(async (page: number = 1, append: boolean = false) => {
    if (!subcategorySlug) return;

    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const res = await fetch(
        getApiUrl(`/public/api/subcategory/product/list/fast/${subcategorySlug}?page=${page}`)
      );
      if (!res.ok) {
        throw new Error("Failed to fetch products");
      }
      const data = await res.json();

      let productList: Product[] = [];
      if (Array.isArray(data)) {
        productList = data;
      } else if (Array.isArray(data.data)) {
        productList = data.data;
      } else if (Array.isArray(data.products)) {
        productList = data.products;
      } else if (Array.isArray(data.product_list)) {
        productList = data.product_list;
      }

      // Handle pagination metadata
      if (data.meta) {
        setCurrentPage(data.meta.current_page);
        setLastPage(data.meta.last_page);
        setHasMore(data.meta.current_page < data.meta.last_page);
      }

      // Set subcategory name (only on first load)
      if (!append) {
        if (data.subcategory_name) {
          setSubcategoryName(data.subcategory_name);
        } else if (data.product_sub_category_name) {
          setSubcategoryName(data.product_sub_category_name);
        } else {
          setSubcategoryName(
            (subcategorySlug as string)
              .split("-")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ")
          );
        }
      }

      if (append) {
        setProducts((prev) => [...prev, ...productList]);
      } else {
        setProducts(productList);
      }
    } catch (err) {
      console.error("Error fetching subcategory products:", err);
      if (!append) {
        setError("Failed to load products");
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [subcategorySlug]);

  // Sync state from SSR props (important for client-side navigation)
  useEffect(() => {
    setProducts(initialProducts);
    setSubcategoryName(initialSubcategoryName);
    setSubCategories(initialSubCategories);
    setError(initialError);
    setLoading(false);
    setLoadingSubCategories(false);
    setCurrentPage(initialMeta.current_page ?? 1);
    setLastPage(initialMeta.last_page ?? 1);
    setHasMore((initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1));
  }, [initialSubcategorySlug]);

  // Initial load (fallback only if SSR didn't provide anything)
  useEffect(() => {
    if (!subcategorySlug) {
      return;
    }
    if (subcategorySlug === initialSubcategorySlug) return;
    fetchSubcategoryProducts(1, false);
  }, [subcategorySlug, fetchSubcategoryProducts]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = currentPage + 1;
          if (nextPage <= lastPage) {
            fetchSubcategoryProducts(nextPage, true);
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
  }, [hasMore, loadingMore, loading, currentPage, lastPage, fetchSubcategoryProducts]);

  // Sidebar subcategories (client fallback if SSR couldn't infer)
  useEffect(() => {
    const fetchSidebarSubCategories = async () => {
      if (!subcategorySlug) return;
      if (initialSubCategories.length > 0) return;

      try {
        setLoadingSubCategories(true);

        // Try to infer by scanning categories (same logic as SSR)
        const categoriesRes = await fetch(`${BASE_URL}/public/api/categoriesList`, {
          headers: { Accept: "application/json" },
        });
        if (!categoriesRes.ok) {
          setSubCategories([]);
          return;
        }

        const categoriesData = await categoriesRes.json();
        const categoriesArr = Array.isArray(categoriesData) ? categoriesData : categoriesData?.data ?? [];

        for (const cat of categoriesArr as any[]) {
          const catSlug =
            (typeof cat?.slug === "string" && cat.slug) ||
            (typeof cat?.product_category_slug === "string" && cat.product_category_slug) ||
            (typeof cat?.product_category_name === "string" && slugify(cat.product_category_name)) ||
            null;
          if (!catSlug) continue;

          const subcatsRes = await fetch(`${BASE_URL}/public/api/category/subCategoriesList/${encodeURIComponent(catSlug)}`, {
            headers: { Accept: "application/json" },
          });
          if (!subcatsRes.ok) continue;

          const subcatsData = await subcatsRes.json();
          const arr = Array.isArray(subcatsData) ? subcatsData : subcatsData?.data ?? [];
          const subcatsArr = Array.isArray(arr) ? (arr as any[]) : [];

          const match = subcatsArr.find((sc) => {
            const scSlug =
              (typeof sc?.slug === "string" && sc.slug) ||
              (typeof sc?.product_sub_category_name === "string" && slugify(sc.product_sub_category_name)) ||
              null;
            return scSlug === subcategorySlug;
          });

          if (match) {
            setSubCategories(subcatsArr as SubCategory[]);
            break;
          }
        }
      } catch {
        setSubCategories([]);
      } finally {
        setLoadingSubCategories(false);
      }
    };

    fetchSidebarSubCategories();
  }, [subcategorySlug, initialCategorySlug, initialSubCategories.length]);

  // Get all unique sizes from products (same as groups page)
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

  // Filter products by selected size (same as groups page)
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
        {/* Header - same as groups */}
        <div className="w-full bg-white shadow-sm mb-6">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-gray-900 capitalize">
              {subcategoryName || "Subcategory"}
            </h1>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar - Subcategories list (same as categories page) */}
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
                    {subCategories.map((subCategory) => {
                      const targetSlug =
                        subCategory.slug ?? slugify(subCategory.product_sub_category_name);
                      const isActive = targetSlug === subcategorySlug;
                      return (
                        <li key={subCategory.id}>
                          <Link
                            href={`/subcategories/${targetSlug}`}
                            className={[
                              "group flex items-center gap-3 px-4 py-3 rounded-lg border transition-all duration-300 hover:shadow-md hover:scale-[1.02]",
                              isActive
                                ? "bg-red-600 text-white border-red-600"
                                : "text-gray-700 bg-white hover:bg-red-600 hover:text-white border-gray-200 hover:border-red-600",
                            ].join(" ")}
                            aria-current={isActive ? "page" : undefined}
                          >
                            <span
                              className={[
                                "flex-shrink-0 w-2 h-2 rounded-full transition-colors duration-300",
                                isActive ? "bg-white" : "bg-red-600 group-hover:bg-white",
                              ].join(" ")}
                            />
                            <span className="font-medium text-sm group-hover:font-semibold transition-all duration-300">
                              {subCategory.product_sub_category_name}
                            </span>
                            <svg
                              className={[
                                "ml-auto w-4 h-4 transition-all duration-300",
                                isActive
                                  ? "text-white"
                                  : "text-gray-400 group-hover:text-white group-hover:translate-x-1",
                              ].join(" ")}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-500 text-sm">No subcategories available</p>
                  </div>
                )}
              </div>
            </aside>

            {/* Main Content */}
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
                    No products found in this subcategory.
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
