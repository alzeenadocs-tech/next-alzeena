// Public store origin for store-hosted assets (configured in .env).
export const STORE_URL = (process.env.NEXT_PUBLIC_STORE_URL || "").trim().replace(/\/+$/, "");

export const BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");
export const LOCAL_BASE_URL = "http://localhost:8000";
export const IMAGE_BASE_URL = `${BASE_URL}/adminimage/backend/images/`;
export const SLIDER_IMAGE_BASE_URL = `${BASE_URL}/adminimage/backend/sliders/`;
export const PRODUCT_IMAGE_BASE_URL = `${BASE_URL}/adminimage/backend/product/`;
export const SUBCATEGORY_IMAGE_BASE_URL = `${BASE_URL}/adminimage/backend/subCategory/`;
export const CATEGORY_IMAGE_BASE_URL = `${BASE_URL}/adminimage/backend/category/`;
export const DEFAULT_IMAGE_THUMBNAIL = "/images/placeholder.svg";

function normalizeRemoteImageUrl(path?: string) {
  if (!path) return DEFAULT_IMAGE_THUMBNAIL;
  const trimmed = path.trim();
  if (!trimmed) return DEFAULT_IMAGE_THUMBNAIL;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (trimmed.includes("amazonaws.com/")) {
    return `https://${trimmed.replace(/^\/+/, "")}`;
  }
  return DEFAULT_IMAGE_THUMBNAIL;
}

export function getImageUrl(path?: string) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${IMAGE_BASE_URL}${path}`;
}
export function getProductImageUrl(path?: string) {
  return normalizeRemoteImageUrl(path);
}
export function getCategoryImageUrl(path?: string) {
  return normalizeRemoteImageUrl(path);
}
export function getMainCategoryImageUrl(path?: string) {
  return normalizeRemoteImageUrl(path);
}

export function shouldUnoptimizeImage(url?: string) {
  if (!url) return false;
  return url.toLowerCase().includes("x-amz-");
}

// Helper function to get full API URL
export const getApiUrl = (endpoint: string) => `${BASE_URL}${endpoint}`;

// API endpoints
export const API_ENDPOINTS = {
  PRODUCTS: "/public/api/seller/products",
  SELLER_ORDERS: "/public/api/seller/order/request",
  RESELLER_ORDERS: "/public/api/reseller/order/request",
  PAGE_ORDERS: "/public/api/page/order/request",
  INCOMPLETE_ORDER_SNAPSHOT:"/public/api/page/order/incomplete/snapshot",
  CATEGORIES: "/public/api/categoriesList",
  SLIDERS: "/public/api/seller/sliders",
  // Add more endpoints as needed
};
