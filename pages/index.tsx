import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import ProductCard from "../components/ProductCard";
import {
  BASE_URL,
  STORE_URL,
  getCategoryImageUrl,
  getApiUrl,
  getMainCategoryImageUrl,
  SLIDER_IMAGE_BASE_URL,
  shouldUnoptimizeImage,
} from "../config/api";
import { SLIDER_PAGE_ID } from "../config/slider";
import { Product } from "../types/product";

const SLIDER_API_URL = `${BASE_URL}/public/api/sliders/${SLIDER_PAGE_ID}`;
const BANEER_API_URL = `${BASE_URL}/public/api/banner/${SLIDER_PAGE_ID}`;
const CATEGORY_API_URL = `${BASE_URL}/public/api/categories/${SLIDER_PAGE_ID}`;
const ALL_CATEGORIES_API_URL = `${BASE_URL}/public/api/categoriesList`;
const FLASH_SELL_API_URL = `${BASE_URL}/public/api/flash/list/active`;

// Main Categories - Define interface for API fetched main category data (from categoriesList API)
interface MainCategory {
  id: number;
  product_category_name: string;
  slug: string;
  product_category_image: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  status?: number;
}

// Sub Categories - Define interface for API fetched sub category data
interface ApiCategory {
  id: number;
  product_sub_category_name: string;
  product_sub_category_image: string;
  slug?: string;
}

function slugify(str: string): string {
  return str.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

// Interface for sliders (assuming based on typical API response)
interface Slider {
  id: number;
  page_id: number;
  img_url: string;
  status: number;
  order_by: number;
  created_at: string;
  updated_at: string;
  image_title: string;
  btn_link: string;
}

interface Banner {
  id: number;
  img_url: string;
  image_title?: string;
  btn_link?: string;
}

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

type FlashHomeItem = {
  flash: FlashInfo;
  products: FlashProductApi[];
};

function toNumber(value: any, fallback: number = 0) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function mapFlashItemToProduct(item: FlashProductApi): Product {
  const original = toNumber(item.sell_price, 0);
  const flashPrice = toNumber(item.flash_sell_price, 0);
  const apiDiscount = toNumber(item.discount_price, 0);
  const discount_price =
    flashPrice > 0 && original > flashPrice ? flashPrice : apiDiscount > 0 ? apiDiscount : undefined;

  // IMPORTANT: avoid `undefined` on SSR/serialization; here it's client state,
  // but keeping it consistent prevents future SSR issues if moved.
  const product: Product = {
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

  if (typeof item.slug === "string" && item.slug) product.slug = item.slug;
  if (typeof discount_price === "number" && Number.isFinite(discount_price) && discount_price > 0) {
    product.discount_price = discount_price;
  }

  return product;
}

function parseDateTimeLocal(value: string): Date | null {
  if (!value) return null;
  // Expected: "YYYY-MM-DD HH:mm:ss"
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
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

function FlashCountdownBoxes({
  endDate,
}: {
  endDate: string;
}) {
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
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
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

  if (timeLeft.expired) {
    return (
      <div className="bg-white/15 rounded-xl px-3 py-1.5 font-bold text-white text-sm">
        Expired
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl px-3 py-2 shadow-lg ring-2 ring-red-200/70">
      <div className="flex items-center justify-center gap-1.5 md:gap-2.5">
        <span className="text-[10px] md:text-[11px] font-black tracking-widest text-white/90 whitespace-nowrap">
          ENDS IN
        </span>
        {[
          { label: "দিন", v: timeLeft.days },
          { label: "ঘন্টা", v: timeLeft.hours },
          { label: "মিনিট", v: timeLeft.minutes },
          { label: "সেকেন্ড", v: timeLeft.seconds },
        ].map((b) => (
          <div
            key={b.label}
            className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg px-1.5 py-1 min-w-[52px] md:min-w-[56px] text-center"
          >
            <div className="text-base md:text-lg font-black leading-none">{b.v}</div>
            <div className="text-[8px] md:text-[9px] mt-0.5 text-white/90 font-bold">
              {b.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  const [sliders, setSliders] = useState<Slider[]>([]);
  const [promoBanner, setPromoBanner] = useState<Banner | null>(null);
  const [categoriesList, setCategoriesList] = useState<ApiCategory[]>([]);
  const [allCategories, setAllCategories] = useState<MainCategory[]>([]);
  const [flashSell, setFlashSell] = useState<FlashHomeItem[]>([]);
  // Store subcategories for each category by slug
  const [categorySubCategories, setCategorySubCategories] = useState<Record<string, ApiCategory[]>>({});
  const [loadingSubCategories, setLoadingSubCategories] = useState<Record<string, boolean>>({});
  const [loadingSliders, setLoadingSliders] = useState(true);
  const [loadingPromoBanner, setLoadingPromoBanner] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingAllCategories, setLoadingAllCategories] = useState(true);
  const [loadingFlashSell, setLoadingFlashSell] = useState(true);
  const [errorSliders, setErrorSliders] = useState<string | null>(null);
  const [errorPromoBanner, setErrorPromoBanner] = useState<string | null>(null);
  const [errorCategories, setErrorCategories] = useState<string | null>(null);
  const [errorAllCategories, setErrorAllCategories] = useState<string | null>(null);
  const [errorFlashSell, setErrorFlashSell] = useState<string | null>(null);

  useEffect(() => {
    // Fetch sliders
    const fetchSliders = async () => {
      try {
        const res = await fetch(SLIDER_API_URL);
        if (!res.ok) throw new Error("Failed to fetch sliders");
        const data = await res.json();
        // Update to handle direct array response
        setSliders(Array.isArray(data) ? data : []);
      } catch (err: any) {
        console.error("Slider fetch error:", err);
        setErrorSliders(err.message);
      } finally {
        setLoadingSliders(false);
      }
    };

    // Fetch sub categories
    const fetchCategories = async () => {
      try {
        const res = await fetch(CATEGORY_API_URL);
        if (!res.ok) throw new Error("Failed to fetch categories");
        const data = await res.json();
        // Update to handle direct array response
        setCategoriesList(Array.isArray(data) ? data : []);
      } catch (err: any) {
        console.error("Categories fetch error:", err);
        setErrorCategories(err.message);
      } finally {
        setLoadingCategories(false);
      }
    };

    // Fetch single promo banner
    const fetchPromoBanner = async () => {
      try {
        const res = await fetch(BANEER_API_URL);
        if (!res.ok) throw new Error("Failed to fetch promo banner");
        const data = await res.json();
        setPromoBanner(data && typeof data === "object" ? data : null);
      } catch (err: any) {
        console.error("Promo banner fetch error:", err);
        setErrorPromoBanner(err.message);
      } finally {
        setLoadingPromoBanner(false);
      }
    };

    // Fetch subcategories for a specific category by slug
    const fetchSubCategoriesForCategory = async (slug: string) => {
      try {
        setLoadingSubCategories((prev) => ({ ...prev, [slug]: true }));
        const res = await fetch(`${BASE_URL}/public/api/category/subCategoriesList/${slug}`);
        if (!res.ok) throw new Error(`Failed to fetch subcategories for ${slug}`);
        const data = await res.json();
        // Handle both array and object with data property
        const subCategories = Array.isArray(data) ? data : (data.data || []);
        setCategorySubCategories((prev) => ({
          ...prev,
          [slug]: Array.isArray(subCategories) ? subCategories : [],
        }));
      } catch (err: any) {
        console.error(`Subcategories fetch error for ${slug}:`, err);
        setCategorySubCategories((prev) => ({
          ...prev,
          [slug]: [],
        }));
      } finally {
        setLoadingSubCategories((prev) => ({ ...prev, [slug]: false }));
      }
    };

    // Fetch all main categories
    const fetchAllCategories = async () => {
      try {
        const res = await fetch(ALL_CATEGORIES_API_URL);
        if (!res.ok) throw new Error("Failed to fetch all categories");
        const data = await res.json();
        // Handle both array and object with data property
        const categories = Array.isArray(data) ? data : (data.data || []);
        setAllCategories(Array.isArray(categories) ? categories : []);
        
        // After fetching categories, fetch subcategories for each
        if (Array.isArray(categories) && categories.length > 0) {
          categories.forEach((category: MainCategory) => {
            if (category.slug) {
              fetchSubCategoriesForCategory(category.slug);
            }
          });
        }
      } catch (err: any) {
        console.error("All categories fetch error:", err);
        setErrorAllCategories(err.message);
      } finally {
        setLoadingAllCategories(false);
      }
    };

    // Fetch Flash Sell sections
    const fetchFlashSell = async () => {
      try {
        setLoadingFlashSell(true);
        setErrorFlashSell(null);

        // Use active flash list endpoint
        const fetchJson = async (url: string) => {
          const res = await fetch(url, { headers: { Accept: "application/json" } });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        };

        const data: any = await fetchJson(FLASH_SELL_API_URL);

        const arr = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        const normalized: FlashHomeItem[] = (arr as any[])
          .map((it) => ({
            flash: it?.flash,
            products: Array.isArray(it?.products) ? it.products : [],
          }))
          .filter((it) => it.flash && it.flash.id && it.flash.flash_name);

        // Only active if data is not null/empty (your requirement)
        setFlashSell(normalized);
      } catch (err: any) {
        console.error("Flash Sell fetch error:", err);
        setFlashSell([]);
        setErrorFlashSell(err?.message || "Failed to load flash sell");
      } finally {
        setLoadingFlashSell(false);
      }
    };

    fetchSliders();
    fetchPromoBanner();
    fetchCategories();
    fetchAllCategories();
    fetchFlashSell();
  }, []);

  return (
    <main className="max-w-7xl mx-auto px-4 py-6">
      {/* SECTION 1: HERO AREA - Slider + Promo Banner */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Left: Slider (2 columns on desktop) */}
        <div className="md:col-span-2 relative h-[300px] md:h-[450px] rounded-2xl overflow-hidden shadow-lg">
          {loadingSliders ? (
            <div className="h-full w-full bg-gray-200 animate-pulse flex items-center justify-center text-gray-500">
              Loading Slider...
            </div>
          ) : errorSliders ? (
            <div className="h-full w-full bg-red-50 flex items-center justify-center text-red-600">
              Error loading slider: {errorSliders}
            </div>
          ) : sliders.length > 0 ? (
            <Swiper
              modules={[Navigation, Pagination, Autoplay]}
              spaceBetween={0}
              slidesPerView={1}
              navigation
              pagination={{ clickable: true }}
              autoplay={{
                delay: 3000,
                disableOnInteraction: false,
              }}
              loop={true}
              className="w-full h-full"
            >
              {sliders.map((slider) => (
                <SwiperSlide key={slider.id}>
                  <div className="relative h-full w-full">
                    <img
                      src={slider.img_url}
                      alt={slider.image_title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent flex items-center p-10">
                      <div className="text-white">
                        <h2 className="text-4xl font-bold mb-4">
                          {slider.image_title}
                        </h2>
                        {slider.btn_link && (
                          <Link
                            href={slider.btn_link}
                            className="inline-block bg-white text-black px-8 py-3 rounded-full font-bold hover:bg-red-600 hover:text-white transition"
                          >
                            Shop Now
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className="h-full w-full bg-gray-100 flex items-center justify-center text-gray-500">
              No slider images available.
            </div>
          )}
        </div>

        {/* Right: Promo Banner (1 column on desktop) */}
        <div className="h-[300px] md:h-[450px] rounded-2xl overflow-hidden shadow-lg group cursor-pointer border border-gray-100">
          {loadingPromoBanner ? (
            <div className="h-full w-full bg-gray-200 animate-pulse flex items-center justify-center text-gray-500">
              Loading Banner...
            </div>
          ) : promoBanner?.img_url ? (
            promoBanner.btn_link ? (
              <Link href={promoBanner.btn_link} className="block h-full w-full">
                <img
                  src={promoBanner.img_url}
                  alt={promoBanner.image_title || "Special Promo"}
                  className="w-full h-full object-cover"
                />
              </Link>
            ) : (
              <img
                src={promoBanner.img_url}
                alt={promoBanner.image_title || "Special Promo"}
                className="w-full h-full object-cover"
              />
            )
          ) : (
            <>
              {errorPromoBanner ? (
                <div className="h-full w-full bg-red-50 flex items-center justify-center text-red-600 text-center px-3">
                  Error loading banner: {errorPromoBanner}
                </div>
              ) : (
                <img
                  src={`${STORE_URL}/adminimage/backend/sliders/1767959870.jpeg`}
                  alt="Special Promo"
                  className="w-full h-full object-cover"
                />
              )}
            </>
          )}
        </div>
      </section>

      {/* SECTION 1.5: FLASH SELL (Only show when API returns data) */}
      {!loadingFlashSell && !errorFlashSell && flashSell.length > 0 && (
        <section className="mt-16">
          <div className="flex justify-between items-end mb-8">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <span className="w-2 h-8 bg-red-600 rounded-full"></span> Flash Sell
            </h2>
          </div>

          <div className="space-y-14">
            {flashSell.map((block) => {
              const flash = block.flash;
              const products = (block.products || []).slice(0, 6).map(mapFlashItemToProduct);
              if (!flash || products.length === 0) return null;

              return (
                <div key={flash.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 bg-gradient-to-r from-red-50 to-white">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center">
                      {/* Left: Title */}
                      <div className="min-w-0 md:flex-1">
                        <div className="text-lg md:text-xl font-black text-gray-900 truncate">
                          {flash.flash_name}
                        </div>
                      </div>

                      {/* Middle: Big countdown */}
                      {flash.end_date ? (
                        <div className="md:flex-none md:px-6 flex justify-center">
                          <FlashCountdownBoxes endDate={flash.end_date} />
                        </div>
                      ) : null}

                      {/* Right: CTA */}
                      <div className="md:flex-1 flex md:justify-end">
                        <Link
                          href={`/flash/${flash.id}`}
                          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-red-600 text-white font-black text-sm md:text-base hover:bg-red-700 transition w-max shadow-sm"
                        >
                          Show More
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
                      {products.map((p) => (
                        <ProductCard key={p.id} product={p} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 2: OUR CATEGORIES (All Main Categories) */}
      <section className="mt-16">
        <div className="flex justify-between items-end mb-8">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <span className="w-2 h-8 bg-red-600 rounded-full"></span> Our Categories
          </h2>
        </div>

        {loadingAllCategories ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[...Array(4)].map((_, index) => (
              <div
                key={index}
                className="relative overflow-hidden aspect-square rounded-2xl bg-gray-100 mb-3 border-2 border-transparent animate-pulse"
              ></div>
            ))}
          </div>
        ) : errorAllCategories ? (
          <div className="text-center text-red-600">
            Error loading categories: {errorAllCategories}
          </div>
        ) : allCategories.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {allCategories.map((category) => (
              <Link
                href={`/categories/${category.slug}`}
                key={category.id}
                className="group cursor-pointer text-center"
              >
                <div className="relative overflow-hidden aspect-square rounded-2xl bg-gray-100 mb-3 border-2 border-transparent group-hover:border-red-600 transition-all duration-300">
                  {(() => {
                    const imageSrc = getMainCategoryImageUrl(
                      category.product_category_image
                    );
                    return (
                      <Image
                        src={imageSrc}
                        unoptimized={shouldUnoptimizeImage(imageSrc)}
                        alt={category.product_category_name}
                        fill
                        className="object-cover group-hover:scale-110 transition duration-500"
                        sizes="(max-width: 768px) 50vw, 25vw"
                      />
                    );
                  })()}
                  <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition"></div>
                </div>
                <span className="font-bold text-gray-800 group-hover:text-red-600 transition">
                  {category.product_category_name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500">No categories available.</div>
        )}
      </section>

      {/* SECTION 2.5: SUB CATEGORIES FOR EACH MAIN CATEGORY */}
      {allCategories.length > 0 && (
        <>
          {allCategories.map((category) => {
            const subCategories = categorySubCategories[category.slug] || [];
            const isLoading = loadingSubCategories[category.slug] || false;

            // Only show section if there are subcategories or still loading
            if (!isLoading && subCategories.length === 0) {
              return null;
            }

            return (
              <section key={category.slug} className="mt-16">
                <div className="flex justify-between items-end mb-8">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <span className="w-2 h-8 bg-red-600 rounded-full"></span>
                    {category.product_category_name} - Sub Categories
                  </h2>
                </div>

                {isLoading ? (
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-6 md:gap-8">
                    {[...Array(6)].map((_, index) => (
                      <div
                        key={index}
                        className="relative overflow-hidden aspect-square rounded-2xl bg-gray-100 mb-3 border-2 border-transparent animate-pulse"
                      ></div>
                    ))}
                  </div>
                ) : subCategories.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-6 md:gap-8">
                    {subCategories.map((subCategory) => (
                      <Link
                        href={`/subcategories/${subCategory.slug ?? slugify(subCategory.product_sub_category_name)}`}
                        key={subCategory.id}
                        className="group cursor-pointer text-center"
                      >
                        <div className="relative overflow-hidden aspect-square rounded-2xl bg-gray-100 mb-3 border-2 border-transparent group-hover:border-red-600 transition-all duration-300">
                          {(() => {
                            const imageSrc = getCategoryImageUrl(
                              subCategory.product_sub_category_image
                            );
                            return (
                              <Image
                                src={imageSrc}
                                unoptimized={shouldUnoptimizeImage(imageSrc)}
                                alt={subCategory.product_sub_category_name}
                                fill
                                className="object-cover group-hover:scale-110 transition duration-500"
                                sizes="(max-width: 768px) 50vw, 25vw"
                              />
                            );
                          })()}
                          <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition"></div>
                        </div>
                        <span className="font-bold text-gray-800 group-hover:text-red-600 transition">
                          {subCategory.product_sub_category_name}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </>
      )}
    </main>
  );
}
