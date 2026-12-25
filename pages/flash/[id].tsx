import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard from "../../components/ProductCard";
import { BASE_URL, getApiUrl } from "../../config/api";
import type { Product } from "../../types/product";

type Meta = {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
};

type FlashInfo = {
  id: number;
  flash_name: string;
  start_date?: string;
  end_date: string;
  status?: number;
  flash_details?: string;
  flash_image?: string;
};

type FlashProductApi = {
  id: number;
  mapping_id?: number;
  flash_id?: number;
  slug?: string;
  product_name: string;
  product_code?: string;
  discount_price?: number;
  sell_price: number;
  flash_sell_price?: number;
  product_image: string;
  product_category_name?: string;
  product_sub_category_name?: string;
  details?: Array<{
    id: number;
    product_id?: number;
    product_size_id: number;
    pro_qty?: number;
    shop_pro_qty?: number;
    shop_3_pro_qty?: number;
    size: { id: number; size_name: string };
  }>;
};

type FlashProductView = Product & { _flashMappingId?: number };

type FlashPageProps = {
  initialFlashId: string;
  initialFlash: FlashInfo | null;
  initialProducts: FlashProductView[];
  initialMeta: Meta;
  initialError: string | null;
};

function toNumber(value: any, fallback: number = 0) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function mapFlashItemToProduct(item: FlashProductApi): FlashProductView {
  const original = toNumber(item.sell_price, 0);
  const flashPrice = toNumber(item.flash_sell_price, 0);
  const apiDiscount = toNumber(item.discount_price, 0);

  // ProductCard expects:
  // - sell_price = original price
  // - discount_price = discounted/current price (if any)
  const discount_price =
    flashPrice > 0 && original > flashPrice ? flashPrice : apiDiscount > 0 ? apiDiscount : undefined;

  // IMPORTANT: Next.js getServerSideProps cannot serialize `undefined`.
  // So we only include optional fields when they have a value.
  const product: FlashProductView = {
    id: toNumber(item.id),
    product_name: item.product_name,
    product_image: item.product_image,
    sell_price: original,
    details: Array.isArray(item.details)
      ? item.details.map((d) => ({
          id: toNumber(d.id),
          size: {
            id: toNumber(d.size?.id),
            size_name: String(d.size?.size_name ?? ""),
          },
          product_size_id: toNumber(d.product_size_id),
        }))
      : [],
    description: "",
  };

  if (typeof item.slug === "string" && item.slug) {
    product.slug = item.slug;
  }
  if (typeof item.mapping_id === "number") {
    product._flashMappingId = item.mapping_id;
  }
  if (typeof discount_price === "number" && Number.isFinite(discount_price) && discount_price > 0) {
    product.discount_price = discount_price;
  }

  return product;
}

function parseDateTimeLocal(value: string): Date | null {
  if (!value) return null;
  // Expected: "YYYY-MM-DD HH:mm:ss"
  const m = value.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (m) {
    const [, y, mo, d, h, mi, s] = m;
    return new Date(
      Number(y),
      Number(mo) - 1,
      Number(d),
      Number(h),
      Number(mi),
      Number(s ?? 0)
    );
  }
  const dt = new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function FlashCountdown({ endDate, title }: { endDate: string; title: string }) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false,
  });

  useEffect(() => {
    const target = parseDateTimeLocal(endDate);
    if (!target) return;

    const tick = () => {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft((prev) => ({ ...prev, expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 }));
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: false,
      });
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endDate]);

  return (
    <div className="bg-gradient-to-r from-red-600 to-red-700 text-white py-5 px-4">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-lg md:text-2xl font-black">{title}</h1>
          <p className="text-white/90 text-sm mt-1">Limited time flash deal</p>
        </div>

        {timeLeft.expired ? (
          <div className="bg-white/15 rounded-xl px-4 py-2 font-bold">Expired</div>
        ) : (
          <div className="flex gap-2">
            {[
              { label: "দিন", v: timeLeft.days },
              { label: "ঘন্টা", v: timeLeft.hours },
              { label: "মিনিট", v: timeLeft.minutes },
              { label: "সেকেন্ড", v: timeLeft.seconds },
            ].map((b) => (
              <div
                key={b.label}
                className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-2 min-w-[64px] text-center"
              >
                <div className="text-xl font-black leading-none">{b.v}</div>
                <div className="text-[11px] mt-1 text-white/90">{b.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps<FlashPageProps> = async (ctx) => {
  const idParam = ctx.params?.id;
  const flashId = typeof idParam === "string" ? idParam : null;
  if (!flashId) return { notFound: true };

  ctx.res.setHeader("Cache-Control", "public, s-maxage=120, stale-while-revalidate=300");

  const url = `${BASE_URL}/public/api/flash/fast/${encodeURIComponent(flashId)}?page=1`;

  let initialFlash: FlashInfo | null = null;
  let initialProducts: FlashProductView[] = [];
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
      initialError = "Failed to load flash products";
    } else {
      const data = await res.json();
      initialFlash = data?.flash ?? null;

      const arr =
        (Array.isArray(data) && data) ||
        (Array.isArray(data?.data) && data.data) ||
        (Array.isArray(data?.products) && data.products) ||
        (Array.isArray(data?.product_list) && data.product_list) ||
        [];
      initialProducts = Array.isArray(arr)
        ? (arr as FlashProductApi[]).map(mapFlashItemToProduct)
        : [];

      if (data?.meta) initialMeta = data.meta;
    }
  } catch {
    initialError = "Failed to load flash products";
  }

  return {
    props: {
      initialFlashId: flashId,
      initialFlash,
      initialProducts,
      initialMeta,
      initialError,
    },
  };
};

export default function FlashPage({
  initialFlashId,
  initialFlash,
  initialProducts,
  initialMeta,
  initialError,
}: FlashPageProps) {
  const router = useRouter();
  const { id } = router.query;
  const flashId = Array.isArray(id) ? id[0] : id;

  const [flash, setFlash] = useState<FlashInfo | null>(initialFlash);
  const [products, setProducts] = useState<FlashProductView[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [currentPage, setCurrentPage] = useState(initialMeta.current_page ?? 1);
  const [lastPage, setLastPage] = useState(initialMeta.last_page ?? 1);
  const [hasMore, setHasMore] = useState(
    (initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1)
  );
  const [totalCount, setTotalCount] = useState(initialMeta.total ?? 0);
  const observerTarget = useRef<HTMLDivElement>(null);

  const fetchFlashProducts = useCallback(
    async (page: number = 1, append: boolean = false) => {
      if (!flashId) return;
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);

        const res = await fetch(
          getApiUrl(`/public/api/flash/fast/${encodeURIComponent(String(flashId))}?page=${page}`),
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok) throw new Error("Failed to fetch flash products");
        const data = await res.json();

        const newFlash: FlashInfo | null = data?.flash ?? null;
        if (newFlash && !append) setFlash(newFlash);

        const arr =
          (Array.isArray(data) && data) ||
          (Array.isArray(data?.data) && data.data) ||
          (Array.isArray(data?.products) && data.products) ||
          (Array.isArray(data?.product_list) && data.product_list) ||
          [];
        const list = Array.isArray(arr)
          ? (arr as FlashProductApi[]).map(mapFlashItemToProduct)
          : [];

        if (data?.meta) {
          setCurrentPage(data.meta.current_page);
          setLastPage(data.meta.last_page);
          setHasMore(data.meta.current_page < data.meta.last_page);
          if (typeof data.meta.total === "number") setTotalCount(data.meta.total);
        }

        if (append) setProducts((prev) => [...prev, ...list]);
        else setProducts(list);
      } catch (err) {
        console.error("Flash fetch error:", err);
        if (!append) setError("Failed to load flash products");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [flashId]
  );

  // Sync on SSR prop changes
  useEffect(() => {
    setFlash(initialFlash);
    setProducts(initialProducts);
    setError(initialError);
    setLoading(false);
    setLoadingMore(false);
    setCurrentPage(initialMeta.current_page ?? 1);
    setLastPage(initialMeta.last_page ?? 1);
    setHasMore((initialMeta.current_page ?? 1) < (initialMeta.last_page ?? 1));
    setTotalCount(initialMeta.total ?? 0);
  }, [initialFlashId]);

  // Initial load (client fallback)
  useEffect(() => {
    if (!flashId) return;
    if (String(flashId) === String(initialFlashId)) return;
    fetchFlashProducts(1, false);
  }, [flashId, initialFlashId, fetchFlashProducts]);

  // Infinite scroll observer (same pattern as categories)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          const nextPage = currentPage + 1;
          if (nextPage <= lastPage) {
            fetchFlashProducts(nextPage, true);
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
  }, [hasMore, loadingMore, loading, currentPage, lastPage, fetchFlashProducts]);

  const title = flash?.flash_name ?? "Flash Sale";
  const endDate = flash?.end_date ?? "";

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
      {endDate ? <FlashCountdown endDate={endDate} title={title} /> : null}

      <div className="w-full max-w-[1920px] mx-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {flash?.flash_details ? (
            <div className="mb-6 bg-white rounded-xl border border-gray-200 p-4">
              <div className="text-sm text-gray-600">{flash.flash_details}</div>
            </div>
          ) : null}

          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Products</h2>
            <div className="text-sm text-gray-500">
              {totalCount ? `${totalCount.toLocaleString()} items` : ""}
            </div>
          </div>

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
          ) : products.length === 0 ? (
            <div className="text-center text-gray-500 py-16 bg-white rounded-lg shadow-sm">
              No products found in this flash.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {products.map((p) => (
                  <ProductCard
                    key={`${p.id}-${(p as any)._flashMappingId ?? ""}`}
                    product={p}
                  />
                ))}
              </div>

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

              {!hasMore && products.length > 0 && (
                <div className="text-center text-gray-500 py-8 mt-8">All products loaded</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

