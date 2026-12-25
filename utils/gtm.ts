import { convertBanglaToEnglishDigits } from "./phone";

declare global {
  interface Window {
    dataLayer: any[];
  }
}

export const GTM_CURRENCY = "BDT";

export interface GtmEcommerceItem {
  item_id: string;
  item_name: string;
  item_category: string;
  item_category2: string;
  item_category3: string;
  item_brand: string;
  item_variant: string;
  sku: string;
  price: number;
  quantity: number;
  index: number;
}

export interface GtmUserData {
  customer_id: number | string;
  billing_first_name: string;
  billing_last_name: string;
  billing_address: string;
  billing_postcode: string;
  billing_country: string;
  billing_state: string;
  billing_city: string;
  billing_email: string;
  billing_phone: string;
  shipping_first_name: string;
  shipping_last_name: string;
  shipping_address: string;
  shipping_postcode: string;
  shipping_country: string;
  shipping_state: string;
  shipping_city: string;
  email: string;
  first_name: string;
  last_name: string;
  new_customer: string;
}

function toCleanString(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  const str = String(value).trim();
  return str.length > 0 ? str : fallback;
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function resolveProductPrice(product: any): number {
  if (!product) return 0;
  const flashPrice = toFiniteNumber(product.flash_sell_price, 0);
  if (flashPrice > 0) return flashPrice;
  const discountPrice = toFiniteNumber(product.discount_price, 0);
  if (discountPrice > 0) return discountPrice;
  return toFiniteNumber(product.sell_price, 0);
}

export function pushGtmEvent(event: string, data?: Record<string, any>) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  if (data && "ecommerce" in data) {
    // Clear the previous ecommerce object per GTM GA4 specification
    window.dataLayer.push({ ecommerce: null });
  }
  window.dataLayer.push({ event, ...data });
}

export function gtmEcommerceItem(params: {
  id: number | string;
  name?: string;
  category?: string;
  category2?: string;
  category3?: string;
  brand?: string;
  variant?: string;
  sku?: string;
  price: number;
  quantity: number;
  index?: number;
}): GtmEcommerceItem {
  return {
    item_id: String(params.id),
    item_name: toCleanString(params.name, String(params.id)),
    item_category: toCleanString(params.category),
    item_category2: toCleanString(params.category2),
    item_category3: toCleanString(params.category3),
    item_brand: toCleanString(params.brand),
    item_variant: toCleanString(params.variant),
    sku: toCleanString(params.sku, String(params.id)),
    price: toFiniteNumber(params.price, 0),
    quantity: Math.max(1, toFiniteNumber(params.quantity, 1)),
    index: Math.max(0, toFiniteNumber(params.index, 0)),
  };
}

export function buildGtmItemFromProduct(
  product: any,
  options?: {
    price?: number;
    quantity?: number;
    variant?: string;
    index?: number;
    category?: string;
    category2?: string;
    category3?: string;
    brand?: string;
    sku?: string;
  }
): GtmEcommerceItem {
  const category =
    options?.category ??
    (product?.category_name ||
      product?.product_category_name ||
      product?.category?.category_name ||
      product?.category?.name ||
      (product?.product_category_id ? String(product.product_category_id) : ""));

  const category2 =
    options?.category2 ??
    (product?.sub_category_name ||
      product?.product_sub_category_name ||
      product?.subcategory?.sub_category_name ||
      product?.subcategory?.name ||
      product?.sub_category?.name ||
      (product?.product_sub_category_id
        ? String(product.product_sub_category_id)
        : ""));

  const category3 =
    options?.category3 ?? (product?.category3 || product?.item_category3 || "");

  const brand =
    options?.brand ??
    (product?.brand_name ||
      product?.product_brand ||
      product?.brand?.brand_name ||
      product?.brand?.name ||
      "");

  const sku =
    options?.sku ??
    (product?.product_code ||
      product?.sku ||
      product?.slug ||
      String(product?.id ?? ""));

  const price =
    options?.price !== undefined
      ? toFiniteNumber(options.price, 0)
      : resolveProductPrice(product);

  return gtmEcommerceItem({
    id: product?.id ?? "",
    name: product?.product_name || product?.name,
    category,
    category2,
    category3,
    brand,
    variant: options?.variant ?? "",
    sku,
    price,
    quantity: options?.quantity ?? 1,
    index: options?.index ?? 0,
  });
}

export function pushViewItemEvent(
  items: GtmEcommerceItem[],
  value?: number,
  currency: string = GTM_CURRENCY
) {
  const computedValue =
    value !== undefined
      ? toFiniteNumber(value, 0)
      : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  pushGtmEvent("view_item", {
    ecommerce: {
      currency,
      value: computedValue,
      items,
    },
  });
}

export function pushAddToCartEvent(
  items: GtmEcommerceItem[],
  value?: number,
  currency: string = GTM_CURRENCY
) {
  const computedValue =
    value !== undefined
      ? toFiniteNumber(value, 0)
      : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  pushGtmEvent("add_to_cart", {
    ecommerce: {
      currency,
      value: computedValue,
      items,
    },
  });
}

export function pushRemoveFromCartEvent(
  items: GtmEcommerceItem[],
  value?: number,
  currency: string = GTM_CURRENCY
) {
  const computedValue =
    value !== undefined
      ? toFiniteNumber(value, 0)
      : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  pushGtmEvent("remove_from_cart", {
    ecommerce: {
      currency,
      value: computedValue,
      items,
    },
  });
}

export function pushUpdateCartEvent(
  items: GtmEcommerceItem[],
  value?: number,
  currency: string = GTM_CURRENCY
) {
  const computedValue =
    value !== undefined
      ? toFiniteNumber(value, 0)
      : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  pushGtmEvent("update_cart", {
    ecommerce: {
      currency,
      value: computedValue,
      items,
    },
  });
}

export function pushBeginCheckoutEvent(
  items: GtmEcommerceItem[],
  value?: number,
  currency: string = GTM_CURRENCY
) {
  const computedValue =
    value !== undefined
      ? toFiniteNumber(value, 0)
      : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  pushGtmEvent("begin_checkout", {
    ecommerce: {
      currency,
      value: computedValue,
      items,
    },
  });
}

function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const trimmed = toCleanString(fullName);
  if (!trimmed) return { firstName: "", lastName: "" };
  const parts = trimmed.split(/\s+/);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

function formatInternationalPhone(phone: string): string {
  const cleanDigits = convertBanglaToEnglishDigits(toCleanString(phone)).replace(
    /\D/g,
    ""
  );
  if (!cleanDigits) return "";
  if (cleanDigits.length === 11 && cleanDigits.startsWith("01")) {
    return `+88${cleanDigits}`;
  }
  if (cleanDigits.length === 13 && cleanDigits.startsWith("8801")) {
    return `+${cleanDigits}`;
  }
  return cleanDigits;
}

function getStoredCustomerUser(): Record<string, any> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("customer_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function buildGtmUserData(params: {
  customerId?: number | string | null;
  name?: string;
  phone?: string;
  address?: string;
  email?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  newCustomer?: boolean | string;
}): GtmUserData {
  const storedUser = getStoredCustomerUser();
  const { firstName, lastName } = splitFullName(
    params.name || storedUser?.name || ""
  );
  const resolvedEmail = toCleanString(params.email || storedUser?.email);
  const resolvedPhone = formatInternationalPhone(
    params.phone || storedUser?.phone || ""
  );
  const resolvedAddress = toCleanString(
    params.address || storedUser?.address
  );
  const resolvedCity = toCleanString(params.city || storedUser?.city);
  const resolvedState = toCleanString(params.state || storedUser?.state);
  const resolvedPostcode = toCleanString(
    params.postcode || storedUser?.postcode
  );
  const resolvedCountry = toCleanString(
    params.country || storedUser?.country,
    "BD"
  );

  const rawCustomerId =
    params.customerId ?? storedUser?.id ?? storedUser?.customer_id ?? "";
  const numericCustomerId = Number(rawCustomerId);
  const customerId: number | string =
    rawCustomerId !== "" &&
    rawCustomerId !== null &&
    rawCustomerId !== undefined &&
    Number.isFinite(numericCustomerId) &&
    numericCustomerId > 0
      ? numericCustomerId
      : toCleanString(rawCustomerId);

  let isReturning = false;
  if (params.newCustomer !== undefined) {
    isReturning =
      params.newCustomer === false || params.newCustomer === "false";
  } else if (typeof window !== "undefined") {
    isReturning =
      Boolean(customerId) ||
      localStorage.getItem("alzeena_returning_customer") === "true";
  }

  return {
    customer_id: customerId,
    billing_first_name: firstName,
    billing_last_name: lastName,
    billing_address: resolvedAddress,
    billing_postcode: resolvedPostcode,
    billing_country: resolvedCountry,
    billing_state: resolvedState,
    billing_city: resolvedCity,
    billing_email: resolvedEmail,
    billing_phone: resolvedPhone,
    shipping_first_name: firstName,
    shipping_last_name: lastName,
    shipping_address: resolvedAddress,
    shipping_postcode: resolvedPostcode,
    shipping_country: resolvedCountry,
    shipping_state: resolvedState,
    shipping_city: resolvedCity,
    email: resolvedEmail,
    first_name: firstName,
    last_name: lastName,
    new_customer: isReturning ? "false" : "true",
  };
}

export function pushOrderPurchaseEvent(
  eventName: "purchase" | "order_submitted",
  params: {
    orderId: string;
    value: number;
    tax?: number;
    shipping?: number;
    discount?: number;
    coupon?: string;
    currency?: string;
    items: GtmEcommerceItem[];
    customer?: {
      id?: number | string | null;
      name?: string;
      phone?: string;
      address?: string;
      email?: string;
      city?: string;
      state?: string;
      postcode?: string;
      country?: string;
    };
    extra?: Record<string, any>;
  }
) {
  const orderId = String(params.orderId);
  const userData = buildGtmUserData({
    customerId: params.customer?.id,
    name: params.customer?.name,
    phone: params.customer?.phone,
    address: params.customer?.address,
    email: params.customer?.email,
    city: params.customer?.city,
    state: params.customer?.state,
    postcode: params.customer?.postcode,
    country: params.customer?.country,
  });

  const externalId = userData.customer_id
    ? String(userData.customer_id)
    : userData.billing_phone || "";

  pushGtmEvent(eventName, {
    action_source: "website",
    external_id: externalId,
    order_id: orderId,
    ecommerce: {
      transaction_id: orderId,
      value: toFiniteNumber(params.value, 0),
      tax: toFiniteNumber(params.tax, 0),
      shipping: toFiniteNumber(params.shipping, 0),
      discount: toFiniteNumber(params.discount, 0),
      coupon: toCleanString(params.coupon),
      currency: params.currency || GTM_CURRENCY,
      items: params.items,
    },
    user_data: userData,
    ...params.extra,
  });

  if (eventName === "purchase" && typeof window !== "undefined") {
    try {
      localStorage.setItem("alzeena_returning_customer", "true");
    } catch {
      // ignore storage errors
    }
  }
}
