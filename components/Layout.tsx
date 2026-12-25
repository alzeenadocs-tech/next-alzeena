import Link from "next/link";
import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useRef, useState, createContext, useContext } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../store/store";
import CartDrawer from "./CartDrawer";
import FloatingSidebar from "./FloatingSidebar";
import { SLIDER_PAGE_ID } from "../config/slider";
import { BASE_URL, getApiUrl, getProductImageUrl } from "../config/api";
import { convertBanglaToEnglishDigits } from "../utils/phone";
import type { ReactNode } from "react";
import { openCart } from "../store/cartSlice";

interface MainCategory {
  id: number;
  product_category_name: string;
  slug: string;
  product_category_image?: string;
}

type SearchProduct = {
  id: number;
  slug?: string;
  product_name: string;
  product_image: string;
  sell_price?: number;
  discount_price?: number;
};

type PageInfo = {
  id: number;
  seller_id: number;
  seller_phone: string;
  seller_address: string;
  seller_logo: string | null;
  seller_website: string | null;
  seller_gmail: string | null;
  seller_fb: string | null;
  fb_pixel_id: string | null;
  tiktok_pixel_id: string | null;
  seller_note: string | null;
  created_at: string;
  deleted_at: string | null;
  updated_at: string;
  is_page: number;
  favicon: string | null;
};

export const PageInfoContext = createContext<PageInfo | null>(null);

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const router = useRouter();
  const dispatch = useDispatch();
  const { items } = useSelector((state: RootState) => state.cart);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoLoading, setLogoLoading] = useState(true);
  const [mainCategories, setMainCategories] = useState<MainCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    async function fetchPageInfo() {
      try {
        const res = await fetch(`${BASE_URL}/public/api/page/details/${SLIDER_PAGE_ID}`);
        const data = await res.json();
        setPageInfo(data);
      } catch (e) {
        setPageInfo(null);
      } finally {
        setLoading(false);
      }
    }
    async function fetchMainCategories() {
      try {
        const res = await fetch(`${BASE_URL}/public/api/categoriesList`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.data ?? [];
        setMainCategories(Array.isArray(list) ? list : []);
      } catch (e) {
        setMainCategories([]);
      }
    }
    fetchPageInfo();
    fetchMainCategories();
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      const el = searchWrapRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  // Active search (debounced)
  useEffect(() => {
    const q = searchQuery.trim();

    // Reset quickly for small queries
    if (q.length < 2) {
      setSearching(false);
      setSearchResults([]);
      return;
    }

    setSearching(true);
    setSearchOpen(true);

    const t = window.setTimeout(async () => {
      // Abort previous request
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
      }
      const controller = new AbortController();
      searchAbortRef.current = controller;

      async function fetchJson(url: string) {
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }

      try {
        // Prefer /api prefix (matches rest of this codebase), fallback to bare path
        let data: any;
        try {
          data = await fetchJson(getApiUrl(`/public/api/search/product/${encodeURIComponent(q)}`));
        } catch {
          data = await fetchJson(getApiUrl(`/public/api/search/product/${encodeURIComponent(q)}`));
        }

        const arr =
          (Array.isArray(data) && data) ||
          (Array.isArray(data?.data) && data.data) ||
          (Array.isArray(data?.products) && data.products) ||
          (Array.isArray(data?.product_list) && data.product_list) ||
          [];

        const normalized: SearchProduct[] = (arr as any[])
          .map((p) => ({
            id: Number(p?.id),
            slug: typeof p?.slug === "string" ? p.slug : undefined,
            product_name:
              (typeof p?.product_name === "string" && p.product_name) ||
              (typeof p?.name === "string" && p.name) ||
              "",
            product_image:
              (typeof p?.product_image === "string" && p.product_image) ||
              (typeof p?.image === "string" && p.image) ||
              "",
            sell_price: typeof p?.sell_price === "number" ? p.sell_price : Number(p?.sell_price),
            discount_price:
              typeof p?.discount_price === "number" ? p.discount_price : Number(p?.discount_price),
          }))
          .filter((p) => Number.isFinite(p.id) && p.product_name);

        setSearchResults(normalized.slice(0, 8));
      } catch (err: any) {
        // Ignore abort errors; otherwise clear results
        if (err?.name !== "AbortError") {
          setSearchResults([]);
        }
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => window.clearTimeout(t);
  }, [searchQuery]);

  // Seller logo comes directly from API (S3 URL)
  const logoSrc = pageInfo?.seller_logo || "";
  const phone = pageInfo?.seller_phone || "01822437038";
  const email = pageInfo?.seller_gmail || "rongoutfit@gmail.com";
  const address = pageInfo?.seller_address || "";
  const website = pageInfo?.seller_website || "";
  const note = pageInfo?.seller_note || "";
  const whatsappNumber =
    convertBanglaToEnglishDigits(pageInfo?.seller_phone?.split("/")[0] || "")
      .replace(/\D/g, "") || "8801822437038";
  const whatsappLink = `https://wa.me/${whatsappNumber}`;
  const facebookLink = pageInfo?.seller_fb || "#";
  const brandName = (website ? website.replace(/^https?:\/\//, "").replace(/^www\./, "") : "").trim() || "";

  const toggleSidebar = (open: boolean) => {
    setMobileMenuOpen(open);
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  };

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    router.push(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <PageInfoContext.Provider value={pageInfo}>
      {pageInfo?.favicon ? (
        <Head>
          <link rel="icon" href={pageInfo.favicon} />
        </Head>
      ) : null}
      <div className="min-h-screen flex flex-col bg-gray-50" style={{ fontFamily: "'Inter', sans-serif" }}>
        {/* Header */}
        <header className="bg-white z-50 shadow-sm lg:sticky lg:top-0">
          {/* Top Header */}
          <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-3">
              {/* Hamburger Menu Icon (Mobile Only) */}
              <button
                onClick={() => toggleSidebar(true)}
                className="lg:hidden text-2xl text-gray-800 p-1"
                aria-label="Open menu"
              >
                <i className="fa-solid fa-bars-staggered"></i>
              </button>

              {/* Left: Logo */}
              <Link href="/" className="flex-shrink-0 cursor-pointer">
                {logoSrc ? (
                  <>
                    {logoLoading && (
                      <div className="h-7 md:h-12 w-24 bg-gray-200 animate-pulse rounded"></div>
                    )}
                    <img
                      src={logoSrc}
                      alt="Logo"
                      className={`h-7 md:h-12 w-auto object-contain ${logoLoading ? "hidden" : "block"}`}
                      onLoad={() => setLogoLoading(false)}
                      onError={() => setLogoLoading(false)}
                    />
                  </>
                ) : (
                  <span className="text-lg md:text-xl font-black text-gray-900">...</span>
                )}
              </Link>
            </div>

            {/* Middle: Main Categories (DESKTOP ONLY) - Dynamic */}
            <nav className="hidden lg:flex items-center space-x-8 text-[13px] font-black uppercase tracking-wider text-gray-800">
              {mainCategories.length > 0 ? (
                mainCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="hover:text-red-600 transition-colors duration-300"
                  >
                    {cat.product_category_name}
                  </Link>
                ))
              ) : (
                <Link href="/categories" className="hover:text-red-600 transition-colors duration-300">
                  Categories
                </Link>
              )}
            </nav>

            {/* Right: Icons & Links */}
            <div className="flex items-center space-x-2 md:space-x-5 text-gray-700">
              {/* Offer (Hidden on Mobile) */}
              <Link
                href="/offers"
                className="hidden md:flex items-center gap-2 text-sm font-bold hover:text-red-600 transition"
              >
                <i className="fa-solid fa-tags"></i>
                <span className="hidden xl:inline">Offer</span>
              </Link>

              {/* Cart Icon */}
              <button
                type="button"
                onClick={() => dispatch(openCart())}
                className="relative cursor-pointer group"
                aria-label="Open cart"
              >
                <div className="p-2 rounded-full group-hover:bg-gray-100 transition">
                  <i className="fa-solid fa-cart-shopping text-xl"></i>
                </div>
                {itemCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-600 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold border-2 border-white shadow-sm">
                    {itemCount}
                  </span>
                )}
              </button>

              {/* Account Icon (Desktop Only) */}
              <div className="hidden md:block relative">
                <button
                  onClick={() => setAccountOpen((v) => !v)}
                  className="p-2 rounded-full hover:bg-gray-100 cursor-pointer transition"
                  aria-label="Account menu"
                >
                  <i className="fa-regular fa-user text-xl"></i>
                </button>
                {accountOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border rounded shadow-lg py-2 z-50">
                    <Link
                      href="/account/login"
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-50"
                      onClick={() => setAccountOpen(false)}
                    >
                      Login
                    </Link>
                    <Link
                      href="/account/register"
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-50"
                      onClick={() => setAccountOpen(false)}
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 📱 MOBILE SIDEBAR MENU */}
          {/* Backdrop Overlay */}
          <div
            onClick={() => toggleSidebar(false)}
            className={`fixed inset-0 bg-black/50 z-[60] transition-opacity duration-300 ${
              mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
          ></div>

          {/* Sidebar Container */}
          <div
            className={`fixed top-0 left-0 h-full w-[300px] bg-white z-[70] transform transition-transform duration-300 ease-in-out shadow-2xl flex flex-col ${
              mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {/* Sidebar Header (Logo & Close) */}
            <div className="p-5 border-b flex justify-between items-center">
              {logoSrc ? (
                <img src={logoSrc} alt="Logo" className="h-8" />
              ) : (
                <span className="text-lg font-black text-gray-900">...</span>
              )}
              <button
                onClick={() => toggleSidebar(false)}
                className="text-2xl text-gray-500 hover:text-red-600"
                aria-label="Close menu"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* Sidebar Body (Navigation) */}
            <div className="flex-1 overflow-y-auto p-6">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">
                Categories
              </h4>
              <nav className="space-y-5">
                {mainCategories.length > 0 ? (
                  mainCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      className="flex items-center justify-between font-bold text-gray-800 hover:text-red-600 transition"
                      onClick={() => toggleSidebar(false)}
                    >
                      {cat.product_category_name} <i className="fa-solid fa-chevron-right text-[10px]"></i>
                    </Link>
                  ))
                ) : (
                  <Link
                    href="/categories"
                    className="flex items-center justify-between font-bold text-gray-800 hover:text-red-600 transition"
                    onClick={() => toggleSidebar(false)}
                  >
                    Categories <i className="fa-solid fa-chevron-right text-[10px]"></i>
                  </Link>
                )}
                <hr className="border-gray-100" />
                <Link
                  href="/offers"
                  className="flex items-center gap-3 font-bold text-gray-800"
                  onClick={() => toggleSidebar(false)}
                >
                  <i className="fa-solid fa-tags text-red-600"></i> Offer
                </Link>
              </nav>
            </div>

            {/* Sidebar Footer (Auth Buttons) */}
            <div className="p-6 border-t bg-gray-50 space-y-3">
              <Link
                href="/account/login"
                className="block w-full bg-black text-white py-3 rounded-xl font-bold hover:bg-gray-800 transition text-center"
                onClick={() => toggleSidebar(false)}
              >
                LOGIN
              </Link>
              <Link
                href="/account/register"
                className="block w-full border-2 border-black text-black py-3 rounded-xl font-bold hover:bg-black hover:text-white transition text-center"
                onClick={() => toggleSidebar(false)}
              >
                REGISTER
              </Link>
            </div>
          </div>

          {/* Bottom Header (Search & Category Dropdown) */}
          <div className="border-t border-gray-100 bg-gray-50/50">
            <div className="max-w-7xl mx-auto px-4 py-2 flex flex-col md:flex-row gap-2 md:gap-3">
              {/* Category Dropdown (Mobile: Order 2, Desktop: Order 1) */}
              <div className="relative order-2 md:order-1">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      router.push(`/categories/${e.target.value}`);
                    }
                  }}
                  className="w-full md:w-64 appearance-none bg-white border border-gray-200 rounded-lg px-10 py-2.5 md:py-2 text-sm font-bold focus:ring-2 focus:ring-red-500 cursor-pointer shadow-sm"
                >
                  <option value="">All Categories</option>
                  {mainCategories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.product_category_name}
                    </option>
                  ))}
                </select>
                {/* Category Icon (Left) */}
                <i className="fa-solid fa-bars absolute left-4 top-3.5 md:top-3 text-xs text-red-600 pointer-events-none"></i>
                {/* Dropdown Arrow (Right) */}
                <i className="fa-solid fa-chevron-down absolute right-4 top-3.5 md:top-3 text-[10px] text-gray-400 pointer-events-none"></i>
              </div>

              {/* Search Bar (Mobile: Order 1, Desktop: Order 2) */}
              <div ref={searchWrapRef} className="relative flex-1 order-1 md:order-2">
                <input
                  type="text"
                  placeholder="Search for products (e.g. Black Hoodie)..."
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 md:py-2 text-sm focus:outline-none focus:border-red-500 transition shadow-sm pr-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchResults.length > 0) setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submitSearch(searchQuery);
                    } else if (e.key === "Escape") {
                      setSearchOpen(false);
                    }
                  }}
                />
                <button
                  onClick={() => {
                    submitSearch(searchQuery);
                  }}
                  className="absolute right-3 top-2.5 md:top-2 text-gray-400 hover:text-red-600"
                  aria-label="Search"
                >
                  <i className="fa-solid fa-magnifying-glass"></i>
                </button>

                {/* Active search dropdown */}
                {searchOpen && (searching || searchResults.length > 0) && (
                  <div className="absolute top-full mt-2 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden z-[80]">
                    {searching && (
                      <div className="px-4 py-3 text-sm text-gray-500 flex items-center gap-2">
                        <span className="inline-block w-4 h-4 border-2 border-gray-300 border-t-red-600 rounded-full animate-spin" />
                        Searching…
                      </div>
                    )}

                    {!searching && searchResults.length > 0 && (
                      <ul className="max-h-80 overflow-auto">
                        {searchResults.map((p) => (
                          <li key={`${p.id}-${p.slug ?? ""}`}>
                            <button
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                router.push(`/products/${p.slug ?? p.id}`);
                              }}
                              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left"
                            >
                              <div className="w-12 h-12 rounded-lg border bg-white overflow-hidden flex items-center justify-center flex-shrink-0">
                                {p.product_image ? (
                                  <img
                                    src={getProductImageUrl(p.product_image)}
                                    alt={p.product_name}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gray-100" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-gray-900 truncate">
                                  {p.product_name}
                                </div>
                                {Number.isFinite(p.sell_price) && (
                                  <div className="text-xs text-gray-500 mt-0.5">
                                    ৳{Number(p.sell_price).toLocaleString()}
                                  </div>
                                )}
                              </div>
                              <i className="fa-solid fa-arrow-right text-gray-300 flex-shrink-0" />
                            </button>
                          </li>
                        ))}
                        <li className="border-t">
                          <button
                            type="button"
                            onClick={() => submitSearch(searchQuery)}
                            className="w-full px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 text-left"
                          >
                            View all results for “{searchQuery.trim()}”
                          </button>
                        </li>
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-grow w-full">
          <div className="w-full max-w-[1920px] mx-auto">
            <div className="max-w-[1440px] mx-auto">{children}</div>
          </div>
        </main>
        {router.pathname !== "/checkout" && <CartDrawer />}
        <FloatingSidebar />

        {/* Footer */}
        <footer className="bg-gray-900 text-white mt-20 pt-16 pb-8">
          <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12">
            <div>
              <h4 className="text-2xl font-black mb-6">{brandName}</h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                
              </p>
              <div className="mt-5 space-y-2 text-sm text-gray-300">
                {phone ? (
                  <a href={`tel:${phone}`} className="flex items-center gap-2 hover:text-white transition">
                    <i className="fa-solid fa-phone text-red-500"></i>
                    <span>{phone}</span>
                  </a>
                ) : null}
                {email ? (
                  <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-white transition">
                    <i className="fa-solid fa-envelope text-red-500"></i>
                    <span className="break-all">{email}</span>
                  </a>
                ) : null}
                {address ? (
                  <div className="flex items-start gap-2">
                    <i className="fa-solid fa-location-dot text-red-500 mt-0.5"></i>
                    <span className="text-gray-400">{address}</span>
                  </div>
                ) : null}
                {website ? (
                  <a
                    href={website.startsWith("http") ? website : `https://${website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 hover:text-white transition"
                  >
                    <i className="fa-solid fa-globe text-red-500"></i>
                    <span className="break-all">{website}</span>
                  </a>
                ) : null}
              </div>
            </div>
            <div>
              <h4 className="font-bold mb-6 uppercase tracking-wider">Quick Links</h4>
              <ul className="text-gray-400 space-y-3 text-sm">
                <li>
                  <Link href="/products" className="hover:text-red-500 transition">
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link href="/offers" className="hover:text-red-500 transition">
                    Offers
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-red-500 transition">
                    About Us
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 uppercase tracking-wider">Customer Care</h4>
              <ul className="text-gray-400 space-y-3 text-sm">
                <li>
                  <Link href="/shipping" className="hover:text-red-500 transition">
                    Shipping Policy
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="hover:text-red-500 transition">
                    Return & Refund
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-red-500 transition">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 uppercase tracking-wider">Follow Us</h4>
              <div className="flex gap-4 text-xl">
                <a
                  href={facebookLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-500 cursor-pointer transition"
                >
                  <i className="fa-brands fa-facebook"></i>
                </a>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-green-500 cursor-pointer transition"
                >
                  <i className="fa-brands fa-whatsapp"></i>
                </a>
              </div>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 border-t border-white mt-12 pt-8 text-center text-white text-xs">
            Developed & © {new Date().getFullYear()}{" "}
            <a
              href="https://www.facebook.com/shakib.zaman.me"
              target="_blank"
              rel="noopener noreferrer"
            >
              Shakib Uz Zaman
            </a>
          </div>
        </footer>
      </div>
    </PageInfoContext.Provider>
  );
}
