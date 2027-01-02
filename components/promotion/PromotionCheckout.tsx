import { useState, useEffect, useContext, useRef } from "react";
import { useDispatch } from "react-redux";
import Image from "next/image";
import {
  getProductImageUrl,
  API_ENDPOINTS,
  getApiUrl,
  shouldUnoptimizeImage,
} from "../../config/api";
import { PromotionProduct } from "../../types/promotion";
import { QuantityPriceRule } from "../../types/promotion";
import { getPromotionUnitPrice } from "../../utils/promotionPricing";
import QuantityRulePopup from "./QuantityRulePopup";
import { SLIDER_PAGE_ID, SELLER_ID, ACTIVE_META_PIXEL } from "../../config/slider";
import { getEffectiveUTMParams } from "../../utils/utmTracking";
import {
  buildGtmItemFromProduct,
  pushAddToCartEvent,
  pushBeginCheckoutEvent,
  pushOrderPurchaseEvent,
  pushRemoveFromCartEvent,
  pushUpdateCartEvent,
} from "../../utils/gtm";
import { normalizePhoneNumber } from "../../utils/phone";
import { PageInfoContext } from "../Layout";

// Declare global interfaces for pixels
declare global {
  interface Window {
    fbq: any;
    ttq: any;
  }
}

// Pixel tracking functions
const trackPurchase = (value: number, currency: string = "BDT", contentIds?: string[]) => {
  // Meta Purchase is sent server-side via the Conversions API (backend: Settings > Marketing).
  // Browser Purchase disabled to avoid double-counting.
  
  // TikTok Pixel
  if (typeof window !== "undefined" && window.ttq) {
    window.ttq.track("Purchase", {
      value: value,
      currency: currency,
      content_ids: contentIds,
    });
  }
};

interface PromotionCheckoutProps {
  products: PromotionProduct[];
  orderInstructions: string;
  deliveryCharge: string;
  deliveryText: string;
  promotionSlug?: string;
  promotionalBannerTitle?: string;
  promotionalBannerSubtitle?: string;
  isFreeDelivery?: boolean;
  quantityPriceRules?: QuantityPriceRule[];
  whatsappPromptText?: string | null;
}

type ShippingOption = {
  // `label` stays in English — it is sent to the backend / GTM as the area name.
  label: string;
  displayLabel: string;
  description?: string;
  value: string;
  charge: number;
};

// Display order matches the design: outside → sub area → inside.
// Charges and values are unchanged, so order payloads stay identical.
const SHIPPING_OPTIONS: ShippingOption[] = [
  { label: "Outside Dhaka", displayLabel: "ঢাকার বাহিরে", value: "outside", charge: 150 },
  {
    label: "Sub area Dhaka",
    displayLabel: "ঢাকার সাব-এরিয়া",
    description: "সাভার, গাজীপুর, নারায়ণগঞ্জ, কেরানীগঞ্জ, নবাবগঞ্জ",
    value: "sub",
    charge: 120,
  },
  { label: "Inside Dhaka", displayLabel: "ঢাকার ভিতর", value: "inside", charge: 70 },
];

const toBengaliNumber = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

// Get shipping options with free delivery option if applicable
const getShippingOptions = (isFree: boolean): ShippingOption[] => {
  if (isFree) {
    return [
      { label: "ফ্রি ডেলিভারি 🎁", displayLabel: "ফ্রি ডেলিভারি 🎁", value: "free", charge: 0 },
      ...SHIPPING_OPTIONS,
    ];
  }
  return SHIPPING_OPTIONS;
};

const getNormalizedPhone = (phone: string) => normalizePhoneNumber(phone);

const hasFreeDelivery = (value: unknown) =>
  value === true || value === 1 || value === "1" || value === "true";

const getRequestUrl = (endpoint: string) => {
  if (endpoint.startsWith("http://") || endpoint.startsWith("https://")) {
    return endpoint;
  }
  return getApiUrl(endpoint);
};

interface CartItem {
  product: PromotionProduct;
  size: string;
  size_id: number;
  product_details_id: number;
  quantity: number;
}

interface ProductSelection {
  productId: number;
  isSelected: boolean;
  selectedSize: string;
  quantity: number;
}

export default function PromotionCheckout({
  products,
  orderInstructions,
  deliveryCharge,
  deliveryText,
  promotionSlug,
  promotionalBannerTitle,
  promotionalBannerSubtitle,
  isFreeDelivery = false,
  quantityPriceRules = [],
  whatsappPromptText,
}: PromotionCheckoutProps) {
  const pageInfo = useContext(PageInfoContext);
  console.log("pageInfo",pageInfo);
  const [cart, setCart] = useState<CartItem[]>([]);
  const cartTotalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  const getUnitPrice = (product: PromotionProduct) =>
    getPromotionUnitPrice(product, cartTotalQuantity, quantityPriceRules);
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [shipping, setShipping] = useState(isFreeDelivery ? "free" : "outside");
  const [error, setError] = useState("");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [productSelections, setProductSelections] = useState<ProductSelection[]>([]);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const lastSnapshotKeyRef = useRef("");
  const lastPaidShippingRef = useRef("outside");
  const showFreeDeliveryPopup = false;
  const setShowFreeDeliveryPopup = (_visible: boolean) => {};

  // Initialize product selections.
  // Auto-select and auto-add only when there is exactly one product.
  useEffect(() => {
    if (products.length > 0 && productSelections.length === 0) {
      const firstProduct = products[0];
      const shouldAutoSelectSingleProduct = products.length === 1;
      const firstSize = firstProduct.is_pre_order 
        ? firstProduct.details.find((d) => d.active)
        : firstProduct.details.find((d) => d.active && d.pro_qty > 0);
      
      const initialSelections = products.map((product, index) => {
        // For pre-order products, find any active size regardless of quantity
        // For regular products, find active size with quantity > 0
        const availableSize = product.is_pre_order 
          ? product.details.find((d) => d.active)
          : product.details.find((d) => d.active && d.pro_qty > 0);
        return {
          productId: product.id,
          isSelected: shouldAutoSelectSingleProduct && index === 0,
          selectedSize:
            index === 0 && firstSize
              ? firstSize.size.size_name
              : availableSize
              ? availableSize.size.size_name
              : "",
          quantity: 1,
        };
      });
      
      setProductSelections(initialSelections);
      
      // Auto-add to cart only for single-product promotions
      if (shouldAutoSelectSingleProduct && firstProduct && firstSize) {
        addToCart(firstProduct, firstSize.size.size_name, 1);
      }
    }
  }, [products, productSelections.length]);

  const handleToggleSelect = (productId: number) => {
    setProductSelections((prev) => {
      const selectedCount = prev.filter((sel) => sel.isSelected).length;
      const updated = prev.map((sel) => {
        if (sel.productId === productId) {
          // For single-product promotions, keep the only product selected.
          if (products.length === 1 && sel.isSelected && selectedCount <= 1) {
            return sel;
          }

          const newSelection = { ...sel, isSelected: !sel.isSelected };
          
          // If unchecking, remove from cart
          if (!newSelection.isSelected) {
            setCart((prevCart) =>
              prevCart.filter((item) => item.product.id !== productId)
            );
          } else {
            // If checking, add to cart
            const product = products.find((p) => p.id === productId);
            if (product && sel.selectedSize) {
              const detail = product.details.find((d) => d.size.size_name === sel.selectedSize);
              if (detail) {
                setCart((prevCart) => [
                  ...prevCart.filter((item) => item.product.id !== productId),
                  {
                    product,
                    size: sel.selectedSize,
                    size_id: detail.product_size_id,
                    product_details_id: detail.id,
                    quantity: sel.quantity,
                  },
                ]);
              }
            }
          }
          
          return newSelection;
        }
        return sel;
      });
      return updated;
    });
  };

  const handleSizeChange = (productId: number, size: string) => {
    setProductSelections((prev) => {
      const updated = prev.map((sel) => {
        if (sel.productId === productId) {
          const newSelection = { ...sel, selectedSize: size, isSelected: true };
          
          // Update cart with new size
          const product = products.find((p) => p.id === productId);
          if (product) {
            const detail = product.details.find((d) => d.size.size_name === size);
            if (detail) {
              setCart((prevCart) => [
                ...prevCart.filter((item) => item.product.id !== productId),
                {
                  product,
                  size: size,
                  size_id: detail.product_size_id,
                  product_details_id: detail.id,
                  quantity: sel.quantity,
                },
              ]);
            }
          }
          
          return newSelection;
        }
        return sel;
      });
      return updated;
    });
  };

  const handleQuantityChange = (productId: number, quantity: number) => {
    setProductSelections((prev) => {
      const updated = prev.map((sel) => {
        if (sel.productId === productId) {
          const newQuantity = Math.max(1, quantity);
          const newSelection = { ...sel, quantity: newQuantity, isSelected: true };
          
          // Update cart with new quantity
          setCart((prevCart) =>
            prevCart.map((item) =>
              item.product.id === productId
                ? { ...item, quantity: newQuantity }
                : item
            )
          );
          
          // If not in cart yet, add it
          const isInCart = cart.some((item) => item.product.id === productId);
          if (!isInCart && sel.selectedSize) {
            const product = products.find((p) => p.id === productId);
            if (product) {
              const detail = product.details.find((d) => d.size.size_name === sel.selectedSize);
              if (detail) {
                setCart((prevCart) => [
                  ...prevCart,
                  {
                    product,
                    size: sel.selectedSize,
                    size_id: detail.product_size_id,
                    product_details_id: detail.id,
                    quantity: newQuantity,
                  },
                ]);
              }
            }
          }
          
          return newSelection;
        }
        return sel;
      });
      return updated;
    });
  };

  const addSelectedToCart = () => {
    const selectedProducts = productSelections.filter((sel) => sel.isSelected);
    
    if (selectedProducts.length === 0) {
      setError("অনুগ্রহ করে কমপক্ষে একটি পণ্য নির্বাচন করুন");
      setShowErrorModal(true);
      return;
    }

    // Clear cart first to avoid duplicates
    setCart([]);
    
    // Add all selected products to cart
    selectedProducts.forEach((selection) => {
      const product = products.find((p) => p.id === selection.productId);
      if (product && selection.selectedSize) {
        const detail = product.details.find((d) => d.size.size_name === selection.selectedSize);
        if (detail) {
          setCart((prevCart) => [
            ...prevCart,
            {
              product,
              size: selection.selectedSize,
              size_id: detail.product_size_id,
              product_details_id: detail.id,
              quantity: selection.quantity,
            },
          ]);
        }
      }
    });
    
    // Scroll to checkout form
    document.getElementById("order-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const addToCart = (product: PromotionProduct, size: string, quantity: number) => {
    const detail = product.details.find((d) => d.size.size_name === size);
    if (!detail) return;

    // For pre-order products, skip quantity validation
    // For regular products, check if quantity is available
    if (!product.is_pre_order && detail.pro_qty < quantity) {
      // Don't add if not enough quantity for regular products
      return;
    }

    const existingItemIndex = cart.findIndex(
      (item) => item.product.id === product.id && item.size === size
    );

    if (existingItemIndex > -1) {
      const newCart = [...cart];
      newCart[existingItemIndex].quantity += quantity;
      setCart(newCart);
    } else {
      setCart([
        ...cart,
        {
          product,
          size,
          size_id: detail.product_size_id,
          product_details_id: detail.id,
          quantity,
        },
      ]);
    }

    // GTM: add_to_cart
    const price = getUnitPrice(product);
    const gtmItem = buildGtmItemFromProduct(product, {
      price,
      quantity,
      variant: size,
      index: 0,
    });
    pushAddToCartEvent([gtmItem], price * quantity);
  };

  const removeFromCart = (productId: number, size: string) => {
    const selectedCount = productSelections.filter((sel) => sel.isSelected).length;
    const targetSelection = productSelections.find((sel) => sel.productId === productId);

    // For single-product promotions, keep the only product selected.
    if (products.length === 1 && targetSelection?.isSelected && selectedCount <= 1) {
      setError("কমপক্ষে একটি পণ্য নির্বাচিত থাকতে হবে");
      setShowErrorModal(true);
      return;
    }

    setCart(cart.filter((item) => !(item.product.id === productId && item.size === size)));
    
    // Also uncheck the product
    setProductSelections((prev) =>
      prev.map((sel) =>
        sel.productId === productId ? { ...sel, isSelected: false } : sel
      )
    );

    // GTM: remove_from_cart
    const removedItem = cart.find((i) => i.product.id === productId && i.size === size);
    if (removedItem) {
      const price = getUnitPrice(removedItem.product);
      const gtmItem = buildGtmItemFromProduct(removedItem.product, {
        price,
        quantity: removedItem.quantity,
        variant: removedItem.size,
        index: 0,
      });
      pushRemoveFromCartEvent([gtmItem], price * removedItem.quantity);
    }
  };

  const updateQuantity = (productId: number, size: string, quantity: number) => {
    const newQuantity = Math.max(1, quantity);
    const newCart = cart.map((item) =>
      item.product.id === productId && item.size === size
        ? { ...item, quantity: newQuantity }
        : item
    );
    setCart(newCart);
    
    // Also update product selections
    setProductSelections((prev) =>
      prev.map((sel) =>
        sel.productId === productId ? { ...sel, quantity: newQuantity } : sel
      )
    );

    // GTM: update_cart
    const item = newCart.find((i) => i.product.id === productId && i.size === size);
    if (item) {
      const price = getPromotionUnitPrice(item.product, newCart.reduce((sum, cartItem) => sum + cartItem.quantity, 0), quantityPriceRules);
      const gtmItem = buildGtmItemFromProduct(item.product, {
        price,
        quantity: newQuantity,
        variant: item.size,
        index: 0,
      });
      pushUpdateCartEvent([gtmItem], price * newQuantity);
    }
  };

  const subtotal = cart.reduce((sum, item) => {
    const price = getUnitPrice(item.product);
    return sum + price * item.quantity;
  }, 0);

  const hasSelectedFreeDelivery =
    isFreeDelivery || cart.some((item) => hasFreeDelivery(item.product.is_free_delivery));
  const shippingOptions = getShippingOptions(hasSelectedFreeDelivery);

  // Calculate shipping charge - 0 when the page or any selected product has free delivery.
  const shippingCharge = hasSelectedFreeDelivery
    ? 0
    : shippingOptions.find((opt) => opt.value === shipping)?.charge || 0;
  const total = subtotal + shippingCharge;

  useEffect(() => {
    if (hasSelectedFreeDelivery) {
      if (shipping !== "free") {
        lastPaidShippingRef.current = shipping;
        setShipping("free");
      }
      return;
    }

    if (shipping === "free") {
      setShipping(lastPaidShippingRef.current);
    } else {
      lastPaidShippingRef.current = shipping;
    }
  }, [hasSelectedFreeDelivery, shipping]);

  const whatsappNumber =
    pageInfo?.seller_phone?.split("/")[0]?.replace(/\D/g, "") || "8801822437038";
  const normalizedWhatsappPromptText = whatsappPromptText?.trim();
  const whatsappLink = normalizedWhatsappPromptText
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(normalizedWhatsappPromptText)}`
    : `https://wa.me/${whatsappNumber}`;

  const hasResellerId = !!process.env.NEXT_PUBLIC_RESELLER_ID;
  const hasSellerId = SELLER_ID !== null;

  const orderEndpoint = hasResellerId
    ? API_ENDPOINTS.RESELLER_ORDERS
    : hasSellerId
    ? API_ENDPOINTS.SELLER_ORDERS
    : API_ENDPOINTS.PAGE_ORDERS;

  const buildOrderDetails = (items: CartItem[]) =>
    items.map((item) => {
      const price = getUnitPrice(item.product);
      const itemSubtotal = price * item.quantity;
      return {
        options: {
          product_id: item.product.id,
          product_size: item.size,
          product_size_id: item.size_id,
          sub_total: price,
        },
        qty: item.quantity,
        subtotal: itemSubtotal,
      };
    });

  useEffect(() => {
    const snapshotEndpoint = API_ENDPOINTS.INCOMPLETE_ORDER_SNAPSHOT;
    if (!snapshotEndpoint) return;

    const phoneDigits = getNormalizedPhone(customer.phone);
    if (phoneDigits.length < 11) return;
    const customerName = customer.name.trim();
    const customerAddress = customer.address.trim();
    const hasCompleteAddress = customer.address.trim().length > 0;
    const snapshotStage = hasCompleteAddress
      ? "phone_address_complete"
      : "phone_complete";

    const orderDetails = buildOrderDetails(cart);
    const totalSubtotal = orderDetails.reduce((sum, item) => sum + item.subtotal, 0);
    const { utm_source: utmSource, utm_campaign: utmCampaign } = getEffectiveUTMParams();

    const snapshotKey = JSON.stringify({
      name: customerName,
      phone: phoneDigits,
      address: customerAddress,
      shippingCharge,
      snapshotStage,
      promotionSlug: promotionSlug || null,
      products: orderDetails.map((item) => ({
        product_id: item.options.product_id,
        product_size_id: item.options.product_size_id,
        qty: item.qty,
      })),
    });

    if (lastSnapshotKeyRef.current === snapshotKey) return;

    const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const snapshotData = {
      ...(hasResellerId
        ? { reseller_id: process.env.NEXT_PUBLIC_RESELLER_ID }
        : hasSellerId && SELLER_ID !== null
        ? { seller_id: SELLER_ID }
        : {}),
      order_additional: {
        fbp: (document.cookie.match(/(?:^|; )_fbp=([^;]*)/)?.[1] || null),
        fbc: (document.cookie.match(/(?:^|; )_fbc=([^;]*)/)?.[1] || null),
        name: customerName,
        phone: phoneDigits,
        address: customerAddress,
        delivery_charge_location: shippingCharge,
        page_id: SLIDER_PAGE_ID,
        delevary_company: 11,
        password: phoneDigits,
        utm_source: utmSource || null,
        utm_campaign: utmCampaign || null,
        promotion_slug: promotionSlug || null,
        snapshot_type: "incomplete_order",
        snapshot_stage: snapshotStage,
      },
      ...(orderDetails.length > 0
        ? {
            count: cartItemCount,
            order_details: orderDetails,
            subtotal: totalSubtotal,
          }
        : {}),
    };

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(getRequestUrl(snapshotEndpoint), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(snapshotData),
        });

        if (!response.ok) return;

        const result = await response.json().catch(() => null);
        if (!result || result.status === 200 || result.success === true) {
          lastSnapshotKeyRef.current = snapshotKey;
        }
      } catch (snapshotError) {
        console.error("Incomplete order snapshot error:", snapshotError);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [
    cart,
    customer.phone,
    customer.name,
    customer.address,
    shippingCharge,
    hasResellerId,
    promotionSlug,
  ]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingOrder) return;

    if (cart.length === 0) {
      setError("Please add products to cart");
      setShowErrorModal(true);
      return;
    }

    if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) {
      setError("Please fill in your name, phone, and address.");
      setShowErrorModal(true);
      return;
    }

    const phoneDigits = getNormalizedPhone(customer.phone);
    if (phoneDigits.length < 11) {
      setError("Phone number must be at least 11 digits.");
      setShowErrorModal(true);
      return;
    }

    setError("");
    setShowErrorModal(false);
    setIsSubmittingOrder(true);

    try {
      // GTM: begin_checkout
      try {
        const items = cart.map((item, index) => {
          const price = getUnitPrice(item.product);
          return buildGtmItemFromProduct(item.product, {
            price,
            quantity: item.quantity,
            variant: item.size,
            index,
          });
        });
        pushBeginCheckoutEvent(items, subtotal);
      } catch {}

      const orderDetails = buildOrderDetails(cart);

      const totalSubtotal = orderDetails.reduce((sum, item) => sum + item.subtotal, 0);

      const { utm_source: utmSource, utm_campaign: utmCampaign } = getEffectiveUTMParams();

      const orderData = {
        ...(hasResellerId
          ? { reseller_id: process.env.NEXT_PUBLIC_RESELLER_ID }
          : hasSellerId && SELLER_ID !== null
          ? { seller_id: SELLER_ID }
          : {}),
        count: cart.reduce((sum, item) => sum + item.quantity, 0),
        order_details: orderDetails,
        order_additional: {
          fbp: (document.cookie.match(/(?:^|; )_fbp=([^;]*)/)?.[1] || null),
          fbc: (document.cookie.match(/(?:^|; )_fbc=([^;]*)/)?.[1] || null),
          name: customer.name,
          phone: phoneDigits,
          address: customer.address,
          delivery_charge_location: shippingCharge,
          page_id: SLIDER_PAGE_ID,
          delevary_company: 11,
          password: phoneDigits,
          utm_source: utmSource || null,
          utm_campaign: utmCampaign || null,
        },
        subtotal: totalSubtotal,
      };

      const response = await fetch(getRequestUrl(orderEndpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();

      if (result.status === 200) {
        // Track purchase with pixels (Facebook/TikTok)
        const contentIds = cart.map(item => item.product.id.toString());
        trackPurchase(total, "BDT", contentIds);

        // Extract genuine order ID from API response
        // Try multiple possible fields: order_id, code, order_code, id
        let orderId: string | null = null;
        
        if (result.data?.order_id) {
          orderId = String(result.data.order_id);
        } else if (result.data?.code) {
          // Handle array or single value
          orderId = Array.isArray(result.data.code) && result.data.code.length > 0
            ? String(result.data.code[0])
            : String(result.data.code);
        } else if (result.data?.order_code) {
          orderId = String(result.data.order_code);
        } else if (result.data?.id) {
          orderId = String(result.data.id);
        } else if (result.code) {
          // Check root level code field
          orderId = Array.isArray(result.code) && result.code.length > 0
            ? String(result.code[0])
            : String(result.code);
        } else if (result.order_id) {
          orderId = String(result.order_id);
        }

        // If no order ID found, show error instead of using fallback
        if (!orderId) {
          console.error("Order ID not found in API response:", result);
          setError("Order placed but order ID not received. Please contact support.");
          setShowErrorModal(true);
          return;
        }
        
        const customerId =
          result.data?.customer_id ||
          result.data?.user_id ||
          result.customer_id ||
          result.user_id ||
          null;
        const shippingAreaLabel =
          SHIPPING_OPTIONS.find((opt) => opt.value === shipping)?.label || "";

        // GTM: order_submitted - Track order submission with full order details
        try {
          const gtmItems = cart.map((item, index) => {
            const price = getUnitPrice(item.product);
            return buildGtmItemFromProduct(item.product, {
              price,
              quantity: item.quantity,
              variant: item.size,
              index,
            });
          });
          pushOrderPurchaseEvent("order_submitted", {
            orderId,
            value: total,
            tax: 0,
            shipping: shippingCharge,
            discount: 0,
            coupon: "",
            items: gtmItems,
            customer: {
              id: customerId,
              name: customer.name,
              phone: phoneDigits,
              address: customer.address,
              city: shippingAreaLabel,
            },
            extra: {
              utm_source: utmSource || null,
              utm_campaign: utmCampaign || null,
            },
          });
        } catch (error) {
          console.error("GTM order_submitted error:", error);
        }

        // Note: GTM purchase event is tracked on thank-you page (order confirmation)
        // This ensures purchase only fires when user actually sees the confirmation

        // Prepare order data for thank you page
        const orderData = {
          items: cart.map(item => ({
            product: {
              id: item.product.id,
              product_name: item.product.product_name,
              product_image: item.product.product_image,
              product_code: item.product.product_code,
              slug: item.product.slug,
              product_category_id: item.product.product_category_id,
              product_sub_category_id: item.product.product_sub_category_id,
              sell_price: getPromotionUnitPrice(item.product, 0, []),
              discount_price: getUnitPrice(item.product),
            },
            quantity: item.quantity,
            size: item.size,
          })),
          customer: {
            id: customerId,
            name: customer.name,
            phone: phoneDigits,
            address: customer.address,
          },
          shipping: {
            area: shippingAreaLabel,
            charge: shippingCharge,
          },
          tax: 0,
          discount: 0,
          coupon: "",
          total: total,
          orderNumber: orderId,
          utm_source: utmSource || null,
          utm_campaign: utmCampaign || null,
        };

        // Clear all cart data
        setCart([]);
        localStorage.removeItem("cart_items");
        sessionStorage.removeItem("cart_items");

        // Store order data in sessionStorage
        sessionStorage.setItem("orderPlaced", "true");
        sessionStorage.setItem("orderData", JSON.stringify(orderData));

        // Redirect to thank you page
        window.location.href = "/thank-you";
      } else {
        setError(result.message || "Failed to place order. Please try again.");
        setShowErrorModal(true);
      }
    } catch (err: any) {
      console.error("Order Error:", err);
      setError(err.message || "An error occurred while placing the order.");
      setShowErrorModal(true);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="bg-gray-50 py-12 px-4 relative">
      <QuantityRulePopup rules={quantityPriceRules} totalQuantity={cartTotalQuantity} />
      {/* Fixed WhatsApp Button - Left Side */}
      <a
        href={whatsappLink}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 left-6 z-50 flex items-center justify-center gap-2 rounded-full bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl transition-all hover:scale-110 hover:bg-green-700"
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
        </svg>
        WhatsApp
      </a>

      <div className="max-w-6xl mx-auto">
        {/* Promotional Banner */}
        {promotionalBannerTitle && (
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 rounded-lg p-6 mb-8 text-center">
            <h3 className="text-xl md:text-2xl font-bold mb-2">
              {promotionalBannerTitle}
            </h3>
            {promotionalBannerSubtitle && (
              <p className="text-lg">{promotionalBannerSubtitle}</p>
            )}
          </div>
        )}

        {/* Products Section */}
        <div className="mb-8" id="product-section">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-4 text-gray-900">
            পণ্য নির্বাচন করুন
          </h2>
          <p className="text-center text-gray-600 mb-8">
            চেকবক্সে ক্লিক করে পণ্য নির্বাচন করুন
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product, index) => {
              const selection = productSelections.find((s) => s.productId === product.id);
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSelected={selection?.isSelected || false}
                  selectedSize={selection?.selectedSize || ""}
                  quantity={selection?.quantity || 1}
                  unitPrice={selection?.isSelected
                    ? getPromotionUnitPrice(product, cartTotalQuantity, quantityPriceRules)
                    : getPromotionUnitPrice(product, 0, [])}
                  onToggleSelect={handleToggleSelect}
                  onSizeChange={handleSizeChange}
                  onQuantityChange={handleQuantityChange}
                  isFirst={index === 0}
                />
              );
            })}
          </div>
          
          {/* Update Cart Button */}
          {/* <div className="text-center mt-8">
            <button
              onClick={addSelectedToCart}
              className="bg-gradient-to-r from-green-600 to-teal-600 text-white px-8 py-4 rounded-lg text-lg font-bold hover:from-green-700 hover:to-teal-700 transition-all transform hover:scale-105 shadow-lg"
            >
              কার্ট আপডেট করুন এবং অর্ডার করুন
            </button>
          </div> */}
        </div>

        {/* Order Form */}
        <div id="order-form" className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-900">অর্ডার করুন</h2>
          <p className="text-gray-700 mb-6">{orderInstructions}</p>

          {/* Cart Items */}
          {cart.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">আপনার কার্ট:</h3>
              {cart.map((item, index) => (
                <div
                  key={`${item.product.id}-${item.size}`}
                  className="flex items-center gap-4 mb-3 pb-3 border-b"
                >
                  {(() => {
                    const imageSrc = getProductImageUrl(
                      item.product.product_image
                    );
                    return (
                      <Image
                        src={imageSrc}
                        unoptimized={shouldUnoptimizeImage(imageSrc)}
                        alt={item.product.product_name}
                        width={60}
                        height={60}
                        className="object-cover rounded"
                      />
                    );
                  })()}
                  <div className="flex-1">
                    <h4 className="font-medium">{item.product.product_name}</h4>
                    <p className="text-sm text-gray-600">Size: {item.size}</p>
                    <div className="mt-1 text-sm">
                      {getPromotionUnitPrice(item.product, 0, []) !== getUnitPrice(item.product) && (
                        <span className="mr-2 text-gray-400 line-through">
                          ৳{getPromotionUnitPrice(item.product, 0, [])}
                        </span>
                      )}
                      <span className="font-semibold text-green-700">
                        ৳{getUnitPrice(item.product)} × {item.quantity}
                      </span>
                      {getPromotionUnitPrice(item.product, 0, []) !== getUnitPrice(item.product) && (
                        <p className="mt-0.5 text-xs font-semibold text-green-600">
                          Rule price per piece (previously ৳{getPromotionUnitPrice(item.product, 0, [])})
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        updateQuantity(item.product.id, item.size, item.quantity - 1)
                      }
                      className="bg-gray-200 px-2 py-1 rounded"
                    >
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      onClick={() =>
                        updateQuantity(item.product.id, item.size, item.quantity + 1)
                      }
                      className="bg-gray-200 px-2 py-1 rounded"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id, item.size)}
                    className="text-red-600 hover:text-red-800"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
              <div>
                <span className="block text-base font-bold text-gray-800 mb-3">
                  ডেলিভারি
                </span>
                <div className="space-y-3" role="radiogroup" aria-label="ডেলিভারি এলাকা">
                  {shippingOptions.map((option) => {
                    const isSelected = shipping === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border bg-white px-4 py-3 transition ${
                          isSelected
                            ? "border-blue-600 ring-1 ring-blue-600"
                            : "border-gray-300 hover:border-gray-400"
                        }`}
                      >
                        <input
                          type="radio"
                          name="delivery-area"
                          value={option.value}
                          checked={isSelected}
                          onChange={(e) => setShipping(e.target.value)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                        />
                        <span className="flex-1">
                          <span className="block text-[15px] text-gray-800">
                            {option.displayLabel}
                            {option.charge > 0
                              ? ` — ${toBengaliNumber(option.charge)} ৳`
                              : ""}
                          </span>
                          {option.description && (
                            <span className="mt-0.5 block text-xs leading-5 text-gray-500">
                              ({option.description})
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {hasSelectedFreeDelivery && shipping === "free" && (
                  <p className="mt-2 text-sm text-green-600 font-semibold">
                    🎉 ফ্রি ডেলিভারি সক্রিয়!
                  </p>
                )}
              </div>
          {/* Order Summary */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="flex justify-between mb-2">
                <span>সাবটোটাল:</span>
                <span className="font-semibold">৳{subtotal}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>ডেলিভারি চার্জ:</span>
                <span className="font-semibold">৳{shippingCharge}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>মোট:</span>
                <span className="text-blue-600">৳{total}</span>
              </div>
            </div>

          {/* Customer Form */}
          <form onSubmit={handlePlaceOrder}>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  নাম *
                </label>
                <input
                  type="text"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="আপনার নাম লিখুন"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  মোবাইল নম্বর *
                </label>
                <input
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="মোবাইল নম্বর দিন "
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  সম্পূর্ণ ঠিকানা *
                </label>
                <textarea
                  value={customer.address}
                  onChange={(e) =>
                    setCustomer({ ...customer, address: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="বাসা/রোড নম্বর, এলাকা, জেলা"
                />
              </div>
            </div>

            

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmittingOrder}
              className="w-full bg-red-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
            >
              অর্ডার সম্পন্ন করুন
            </button>
          </form>
        </div>

        {/* Error Modal */}
        {showErrorModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h3 className="text-lg font-bold mb-2 text-red-600">Error</h3>
              <p className="mb-4">{error}</p>
              <button
                onClick={() => setShowErrorModal(false)}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Free Delivery Popup */}
        {showFreeDeliveryPopup && isFreeDelivery && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fadeIn"
            onClick={(e) => {
              // Close popup when clicking outside (on backdrop)
              if (e.target === e.currentTarget) {
                setShowFreeDeliveryPopup(false);
              }
            }}
          >
            <div 
              className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 max-w-md w-full shadow-2xl border-4 border-green-400 animate-scaleIn relative"
              onClick={(e) => {
                // Prevent closing when clicking inside the popup content
                e.stopPropagation();
              }}
            >
              <button
                onClick={() => setShowFreeDeliveryPopup(false)}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-white rounded-full text-gray-600 hover:text-gray-800 hover:bg-gray-100 text-xl font-bold shadow-md transition-all hover:scale-110"
                aria-label="Close popup"
              >
                ✕
              </button>
              <div className="text-center">
                <div className="text-6xl mb-4">🎁</div>
                <h3 className="text-2xl font-bold text-green-700 mb-2">
                  ফ্রি ডেলিভারি!
                </h3>
                <p className="text-gray-700 mb-4 text-lg">
                  এই অর্ডারে আপনি <span className="font-bold text-green-600">ফ্রি ডেলিভারি</span> পাচ্ছেন!
                </p>
                <p className="text-sm text-gray-600 mb-6">
                  ডেলিভারি চার্জ ছাড়াই আপনার পণ্য পৌঁছে যাবে
                </p>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={() => {
                      setShowFreeDeliveryPopup(false);
                      // Scroll to checkout form
                      document.getElementById("order-form")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-8 py-3 rounded-lg font-bold text-lg hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    এখনই অর্ডার করুন
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Product Card Component for Promotion
function ProductCard({
  product,
  isSelected,
  selectedSize,
  quantity,
  unitPrice,
  onToggleSelect,
  onSizeChange,
  onQuantityChange,
  isFirst,
}: {
  product: PromotionProduct;
  isSelected: boolean;
  selectedSize: string;
  quantity: number;
  unitPrice: number;
  onToggleSelect: (productId: number) => void;
  onSizeChange: (productId: number, size: string) => void;
  onQuantityChange: (productId: number, quantity: number) => void;
  isFirst: boolean;
}) {
  const catalogPrice = product.discount_price > 0 ? product.discount_price : product.sell_price;
  const hasDiscount = catalogPrice > unitPrice;
  const price = unitPrice || catalogPrice;

  const availableSizes = product.is_pre_order 
    ? product.details.filter((d) => d.active)
    : product.details.filter((d) => d.active && d.pro_qty > 0);

  const handleCardToggle = () => {
    onToggleSelect(product.id);
  };

  return (
    <div
      role="checkbox"
      aria-checked={isSelected}
      tabIndex={0}
      onClick={handleCardToggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardToggle();
        }
      }}
      className={`bg-white rounded-lg shadow-md overflow-hidden transition-all cursor-pointer ${
        isSelected ? "ring-4 ring-blue-500" : "hover:shadow-lg"
      }`}
    >
      {/* Checkbox */}
      <div className="relative">
        <div className="absolute top-2 left-2 z-10">
          <label
            className="flex items-center cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onClick={(e) => e.stopPropagation()}
              onChange={() => onToggleSelect(product.id)}
              className="w-5 h-5 text-blue-600 border-2 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
            />
          </label>
        </div>
        <div className="relative bg-gray-50" style={{ aspectRatio: '1/1', height: '180px' }}>
          {(() => {
            const imageSrc = getProductImageUrl(product.product_image);
            return (
              <Image
                src={imageSrc}
                unoptimized={shouldUnoptimizeImage(imageSrc)}
                alt={product.product_name}
                fill
                className="object-contain"
              />
            );
          })()}
          {hasDiscount && (
            <div className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium">
              ৳{catalogPrice - unitPrice} off
            </div>
          )}
        </div>
      </div>
      <div className="p-3">
        <h3 className="text-base font-semibold mb-2 line-clamp-2">{product.product_name}</h3>
        {hasFreeDelivery(product.is_free_delivery) && (
          <p className="mb-1 text-[8px] font-semibold leading-3 text-red-600">
            * এই প্রোডাক্ট অর্ডারে ফ্রি ডেলিভারি পাচ্ছেন *
          </p>
        )}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-lg font-bold text-gray-900">৳{price}</span>
          {hasDiscount && (
            <span className="text-xs text-gray-500 line-through">
              ৳{catalogPrice}
            </span>
          )}
        </div>

        <div className="mb-2">
          <label className="block text-xs font-medium mb-1.5">Size:</label>
          <div className="flex flex-wrap gap-1.5">
            {availableSizes.map((detail) => (
              <button
                key={detail.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSizeChange(product.id, detail.size.size_name);
                }}
                className={`px-3 py-1.5 rounded-md border-2 font-medium text-sm transition-all ${
                  selectedSize === detail.size.size_name && isSelected
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-blue-400"
                }`}
              >
                {detail.size.size_name}
              </button>
            ))}
          </div>
          {availableSizes.length === 0 && (
            <p className="text-red-600 text-xs mt-1">No sizes available</p>
          )}
        </div>

        <div className="mb-2">
          <label className="block text-xs font-medium mb-1">Quantity:</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuantityChange(product.id, Math.max(1, quantity - 1));
              }}
              className="bg-gray-200 px-2.5 py-1 rounded text-sm hover:bg-gray-300"
            >
              -
            </button>
            <span className="px-3 text-sm">{quantity}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuantityChange(product.id, quantity + 1);
              }}
              className="bg-gray-200 px-2.5 py-1 rounded text-sm hover:bg-gray-300"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
