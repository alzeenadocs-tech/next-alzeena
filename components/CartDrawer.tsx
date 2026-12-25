import Image from "next/image";
import { useRouter } from "next/router";
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getProductImageUrl, shouldUnoptimizeImage } from "../config/api";
import {
  CartItem,
  closeCart,
  removeFromCart,
  updateQuantity,
} from "../store/cartSlice";
import { RootState } from "../store/store";

export default function CartDrawer() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { items, isOpen } = useSelector((state: RootState) => state.cart);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        drawerRef.current &&
        !drawerRef.current.contains(event.target as Node)
      ) {
        dispatch(closeCart());
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, dispatch]);

  if (!isOpen) return null;

  const total = items.reduce((sum, item) => {
    const price =
      item.product.discount_price && item.product.discount_price > 0
        ? item.product.discount_price
        : item.product.sell_price;
    return sum + price * item.quantity;
  }, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black bg-opacity-50" />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className="absolute right-0 top-0 h-full w-full sm:max-w-md md:max-w-md lg:max-w-md xl:max-w-md bg-white shadow-xl transform transition-transform duration-300 ease-in-out"
        style={{ width: "66.666667%" }}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold">Shopping Cart</h2>
            <button
              onClick={() => dispatch(closeCart())}
              className="text-gray-500 hover:text-gray-700"
            >
              ×
            </button>
          </div>

          {/* Cart Items */}
          <div className="p-4 space-y-4 overflow-y-auto h-[calc(100vh-180px)]">
            {items.length === 0 ? (
              <p className="text-gray-500">Your cart is empty</p>
            ) : (
              items.map((item: CartItem) => (
                <div
                  key={item.product.id + item.size}
                  className="flex gap-4 border-b pb-4"
                >
                  <div className="relative w-20 h-20 bg-gray-50 rounded-md overflow-hidden">
                    {(() => {
                      const imageSrc = getProductImageUrl(
                        item.product.product_image
                      );
                      return (
                        <Image
                          src={imageSrc}
                          unoptimized={shouldUnoptimizeImage(imageSrc)}
                          alt={item.product.product_name}
                          fill
                          className="object-contain"
                          sizes="80px"
                        />
                      );
                    })()}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold">
                      {item.product.product_name}
                    </div>
                    <div className="text-sm text-gray-500">
                      size : {item.size}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() =>
                          dispatch(
                            updateQuantity({
                              productId: item.product.id,
                              size: item.size,
                              size_id: item.size_id,
                              product_details_id: item.product_details_id,
                              quantity: Math.max(1, item.quantity - 1),
                            })
                          )
                        }
                        className="px-2 border rounded hover:bg-gray-50"
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() =>
                          dispatch(
                            updateQuantity({
                              productId: item.product.id,
                              size: item.size,
                              size_id: item.size_id,
                              product_details_id: item.product_details_id,
                              quantity: item.quantity + 1,
                            })
                          )
                        }
                        className="px-2 border rounded hover:bg-gray-50"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <button
                      onClick={() =>
                        dispatch(
                          removeFromCart({
                            productId: item.product.id,
                            size: item.size,
                            size_id: item.size_id,
                            product_details_id: item.product_details_id,
                          })
                        )
                      }
                      className="text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                    <div className="font-semibold">
                      ৳
                      {(
                        (item.product.discount_price &&
                        item.product.discount_price > 0
                          ? item.product.discount_price
                          : item.product.sell_price) * item.quantity
                      ).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-4 pb-[20px] md:pb-4 border-t mt-auto">
            <div className="flex justify-between mb-4">
              <span className="font-semibold">Total:</span>
              <span className="font-semibold">৳{total.toLocaleString()}</span>
            </div>
            <button
              onClick={() => {
                dispatch(closeCart());
                router.push("/checkout");
              }}
              className="w-full bg-blue-600 text-white py-3 rounded-md hover:bg-blue-700 font-semibold transition-colors"
            >
              অর্ডার কনফার্ম
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
