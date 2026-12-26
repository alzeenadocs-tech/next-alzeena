import Link from "next/link";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { API_ENDPOINTS, getApiUrl } from "../config/api";
import { SELLER_ID, SLIDER_PAGE_ID } from "../config/slider";
import { closeCart, clearCart } from "../store/cartSlice";
import { RootState } from "../store/store";
import { getEffectiveUTMParams, storeUTMParams } from "../utils/utmTracking";
import {
  buildGtmItemFromProduct,
  pushBeginCheckoutEvent,
  pushOrderPurchaseEvent,
  resolveProductPrice,
} from "../utils/gtm";
import { normalizePhoneNumber } from "../utils/phone";

const SHIPPING_OPTIONS = [
  { label: "Inside Dhaka", value: "inside", charge: 70 },
  { label: "Dhaka Sub Area", value: "sub", charge: 120 },
  { label: "Outside Dhaka", value: "outside", charge: 150 },
];

export default function CheckoutPage() {
  const { items } = useSelector((state: RootState) => state.cart) as {
    items: any[];
  };
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [shipping, setShipping] = useState("inside");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [error, setError] = useState("");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const dispatch = useDispatch();

  // Store UTM parameters when checkout page loads
  useEffect(() => {
    storeUTMParams();
    
    // GTM: begin_checkout - Track when user starts checkout
    if (items.length > 0) {
      try {
        const checkoutSubtotal = items.reduce((sum: number, item: any) => {
          const price =
            item.product.discount_price && item.product.discount_price > 0
              ? item.product.discount_price
              : item.product.sell_price;
          return sum + price * item.quantity;
        }, 0);
        
        const gtmItems = items.map((item, index) => {
          const price = resolveProductPrice(item.product);
          return buildGtmItemFromProduct(item.product, {
            price,
            quantity: item.quantity,
            variant: item.size,
            index,
          });
        });
        pushBeginCheckoutEvent(gtmItems, checkoutSubtotal);
      } catch (error) {
        console.error("GTM begin_checkout error:", error);
      }
    }
  }, []);

  // Determine which API endpoint to use based on environment variable
  const hasResellerId = !!process.env.NEXT_PUBLIC_RESELLER_ID;
  const hasSellerId = SELLER_ID !== null;
  
  let orderEndpoint;
  if (hasResellerId) {
    orderEndpoint = API_ENDPOINTS.RESELLER_ORDERS;
  } else if (hasSellerId) {
    orderEndpoint = API_ENDPOINTS.SELLER_ORDERS;
  } else {
    orderEndpoint = API_ENDPOINTS.PAGE_ORDERS;
  }

  const subtotal = items.reduce((sum: number, item: any) => {
    const price =
      item.product.discount_price && item.product.discount_price > 0
        ? item.product.discount_price
        : item.product.sell_price;
    return sum + price * item.quantity;
  }, 0);
  const shippingCharge =
    SHIPPING_OPTIONS.find((opt) => opt.value === shipping)?.charge || 0;
  const total = subtotal + shippingCharge;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !customer.name.trim() ||
      !customer.phone.trim() ||
      !customer.address.trim()
    ) {
      setError("Please fill in your name, phone, and address.");
      setShowErrorModal(true);
      return;
    }
    // Phone number validation: must be at least 11 digits (supports Bangla digits)
    const phoneDigits = normalizePhoneNumber(customer.phone);
    if (phoneDigits.length < 11) {
      setError("Phone number must be at least 11 digits.");
      setShowErrorModal(true);
      return;
    }
    setError("");
    setShowErrorModal(false);

    try {
      // Calculate subtotal for each item and total
      const orderDetails = items.map((item) => {
        const price =
          item.product.discount_price && item.product.discount_price > 0
            ? item.product.discount_price
            : item.product.sell_price;
        const subtotal = price * item.quantity;
        return {
          options: {
            product_id: item.product.id,
            product_size: item.size,
            product_size_id: item.size_id,
            sub_total: price,
          },
          qty: item.quantity,
          subtotal: subtotal,
        };
      });

      const totalSubtotal = orderDetails.reduce(
        (sum, item) => sum + item.subtotal,
        0
      );

      const { utm_source: utmSource, utm_campaign: utmCampaign } = getEffectiveUTMParams();

      const orderData = {
        ...(hasResellerId
          ? { reseller_id: process.env.NEXT_PUBLIC_RESELLER_ID }
          : hasSellerId && SELLER_ID !== null
          ? { seller_id: SELLER_ID }
          : {}),
        count: items.reduce((sum, item) => sum + item.quantity, 0),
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

      const response = await fetch(getApiUrl(orderEndpoint), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();
      if (result.status === 200) {
        // Extract genuine order ID from API response
        let orderId: string | null = null;
        
        if (result.data?.order_id) {
          orderId = String(result.data.order_id);
        } else if (result.data?.code) {
          orderId = Array.isArray(result.data.code) && result.data.code.length > 0
            ? String(result.data.code[0])
            : String(result.data.code);
        } else if (result.data?.order_code) {
          orderId = String(result.data.order_code);
        } else if (result.data?.id) {
          orderId = String(result.data.id);
        } else if (result.code) {
          orderId = Array.isArray(result.code) && result.code.length > 0
            ? String(result.code[0])
            : String(result.code);
        } else if (result.order_id) {
          orderId = String(result.order_id);
        }

        if (!orderId) {
          console.error("Order ID not found in API response:", result);
          setError("Order placed but order ID not received. Please contact support.");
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

        // GTM: order_submitted
        try {
          const gtmItems = items.map((item, index) => {
            const price = resolveProductPrice(item.product);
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
        
        setOrderPlaced(true);
        
        // Prepare order data for thank you page
        const orderData = {
          items: items,
          customer: {
            ...customer,
            id: customerId,
            phone: phoneDigits,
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
        dispatch(clearCart());
        dispatch(closeCart());
        localStorage.removeItem("cart_items");
        sessionStorage.removeItem("cart_items");

        // Store order data and redirect
        sessionStorage.setItem("orderPlaced", "true");
        sessionStorage.setItem("orderData", JSON.stringify(orderData));
        window.location.href = "/thank-you";
      } else {
        setError(result.message || "Failed to place order. Please try again.");
        setShowErrorModal(true);
      }
    } catch (err: any) {
      console.error("Order Error:", err);
      setError(err?.message || "An error occurred while placing the order.");
      setShowErrorModal(true);
    }
  };

  if (orderPlaced) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-2xl w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold mb-4 text-green-600">
            Order Placed Successfully!
          </h1>
          <p className="text-gray-600 mb-8">
            Thank you for your purchase. Your order has been received and is
            being processed.
          </p>
          <Link
            href="/products"
            className="inline-block bg-blue-600 text-white px-8 py-4 rounded-lg hover:bg-blue-700 font-semibold transition-colors duration-200"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 text-center">
          <p className="text-gray-600 mb-4">Your cart is empty.</p>
          <Link
            href="/products"
            className="inline-block bg-red-600 text-white px-6 py-3 rounded-2xl hover:bg-red-700 font-bold transition-colors duration-200"
          >
            Shop now
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 py-10">
      {/* Error Modal */}
      {showErrorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full text-center">
            <div className="text-red-600 text-lg font-semibold mb-4">{error}</div>
            <button
              className="mt-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold transition-colors duration-200"
              onClick={() => setShowErrorModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      <form id="checkout-form" className="grid grid-cols-1 lg:grid-cols-12 gap-10" onSubmit={handlePlaceOrder}>
        {/* LEFT COLUMN: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Shipping Information */}
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-xl font-black mb-6 flex items-center gap-3">
              <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-sm">1</span>
              Shipping Information
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="017XXXXXXXX"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Address *</label>
                <textarea
                  required
                  rows={3}
                  value={customer.address}
                  onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  placeholder="House no, Road no, Area..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition"
                ></textarea>
              </div>
            </div>
          </div>

          {/* 2. Delivery Area */}
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-xl font-black mb-6 flex items-center gap-3">
              <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-sm">2</span>
              Delivery Area
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SHIPPING_OPTIONS.map((opt) => (
                <div key={opt.value} className="relative">
                  <input
                    type="radio"
                    name="delivery"
                    id={opt.value}
                    value={opt.charge}
                    checked={shipping === opt.value}
                    onChange={() => setShipping(opt.value)}
                    className="hidden"
                  />
                  <label
                    htmlFor={opt.value}
                    className={`flex flex-col p-4 border-2 rounded-2xl cursor-pointer transition ${
                      shipping === opt.value
                        ? "border-red-600 bg-red-50"
                        : "border-gray-200 hover:border-red-200"
                    }`}
                  >
                    <span className="font-bold text-gray-800">{opt.label}</span>
                    <span className="text-red-600 font-black mt-2">৳{opt.charge}</span>
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Payment Method */}
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-xl font-black mb-6 flex items-center gap-3">
              <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center text-sm">3</span>
              Payment Method
            </h3>
            <div className="space-y-3">
              <div className="relative">
                <input
                  type="radio"
                  name="payment"
                  id="cashon"
                  value="cash"
                  checked={paymentMethod === "cash"}
                  onChange={() => setPaymentMethod("cash")}
                  className="hidden"
                />
                <label
                  htmlFor="cashon"
                  className={`flex items-center justify-between p-4 border-2 rounded-2xl cursor-pointer transition ${
                    paymentMethod === "cash"
                      ? "border-red-600 bg-red-50"
                      : "border-gray-200 hover:border-red-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <i className="fa-solid fa-hand-holding-dollar text-xl text-gray-600"></i>
                    <span className="font-bold text-gray-800">Cash on Delivery</span>
                  </div>
                  {paymentMethod === "cash" && (
                    <i className="fa-solid fa-circle-check text-red-600"></i>
                  )}
                </label>
              </div>
              <div className="relative">
                <input
                  type="radio"
                  name="payment"
                  id="ssl"
                  value="ssl"
                  checked={paymentMethod === "ssl"}
                  onChange={() => setPaymentMethod("ssl")}
                  className="hidden"
                />
                <label
                  htmlFor="ssl"
                  className={`flex items-center justify-between p-4 border-2 rounded-2xl cursor-pointer transition ${
                    paymentMethod === "ssl"
                      ? "border-red-600 bg-red-50"
                      : "border-gray-200 hover:border-red-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <i className="fa-solid fa-credit-card text-xl text-gray-600"></i>
                    <span className="font-bold text-gray-800">Online Payment (SSLCommerz)</span>
                  </div>
                  {paymentMethod === "ssl" && (
                    <i className="fa-solid fa-circle-check text-red-600"></i>
                  )}
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100 sticky top-28">
            <h3 className="text-xl font-black mb-6">Order Summary</h3>
            
            {/* Product List */}
            <div className="space-y-4 mb-6">
              {items.map((item) => {
                const price =
                  item.product.discount_price && item.product.discount_price > 0
                    ? item.product.discount_price
                    : item.product.sell_price;
                return (
                  <div key={item.product.id + item.size} className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">
                      {item.product.product_name} ({item.size}) (x{item.quantity})
                    </span>
                    <span className="font-bold">৳{(price * item.quantity).toLocaleString()}</span>
                  </div>
                );
              })}
            </div>

            <div className="border-t pt-4 space-y-3">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-bold">৳{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Charge</span>
                <span className="font-bold text-red-600">+ ৳{shippingCharge.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xl font-black border-t pt-4">
                <span>Total</span>
                <span className="text-red-600">৳{total.toLocaleString()}</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 text-white py-5 rounded-2xl font-black mt-8 hover:bg-red-700 transition shadow-lg shadow-red-200 flex items-center justify-center gap-2"
            >
              CONFIRM ORDER
              <i className="fa-solid fa-arrow-right"></i>
            </button>
            
            <p className="text-center text-xs text-gray-400 mt-4">
              By placing order, you agree to our <Link href="/terms" className="underline hover:text-gray-600">Terms & Conditions</Link>
            </p>
          </div>
        </div>
      </form>
    </main>
  );
}
