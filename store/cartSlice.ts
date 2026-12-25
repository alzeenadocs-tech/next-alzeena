import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  buildGtmItemFromProduct,
  pushAddToCartEvent,
  pushGtmEvent,
  pushRemoveFromCartEvent,
  pushUpdateCartEvent,
  resolveProductPrice,
} from "../utils/gtm";

// Remove local Product interface definition
// interface Product { ... }

export interface CartItem {
  product: {
    id: number;
    product_name: string;
    product_image: string;
    sell_price: number;
    discount_price?: number;
    flash_sell_price?: number;
    product_code?: string;
    slug?: string;
    product_category_id?: number;
    product_sub_category_id?: number;
    category_name?: string;
    product_category_name?: string;
    sub_category_name?: string;
    product_sub_category_name?: string;
    brand_name?: string;
    product_brand?: string;
    size_id: number;
    product_details_id: number;
  };
  size: string;
  quantity: number;
  size_id: number;
  product_details_id: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
}

const initialState: CartState = {
  items: [],
  isOpen: false,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<CartItem>) => {
      const { product, size, quantity, size_id, product_details_id } =
        action.payload;
      const existingItem = state.items.find(
        (item) =>
          item.product.id === product.id &&
          item.size === size &&
          item.size_id === size_id &&
          item.product_details_id === product_details_id
      );

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        state.items.push({
          product,
          size,
          quantity,
          size_id,
          product_details_id,
        });
      }
      state.isOpen = true;
    },
    removeFromCart: (
      state,
      action: PayloadAction<{
        productId: number;
        size: string;
        size_id: number;
        product_details_id: number;
      }>
    ) => {
      const { productId, size, size_id, product_details_id } = action.payload;
      state.items = state.items.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.size === size &&
            item.size_id === size_id &&
            item.product_details_id === product_details_id
          )
      );
    },
    updateQuantity: (
      state,
      action: PayloadAction<{
        productId: number;
        size: string;
        quantity: number;
        size_id: number;
        product_details_id: number;
      }>
    ) => {
      const { productId, size, quantity, size_id, product_details_id } =
        action.payload;
      const item = state.items.find(
        (item) =>
          item.product.id === productId &&
          item.size === size &&
          item.size_id === size_id &&
          item.product_details_id === product_details_id
      );
      if (item) {
        item.quantity = quantity;
      }
    },
    openCart: (state) => {
      state.isOpen = true;
    },
    closeCart: (state) => {
      state.isOpen = false;
    },
    clearCart: (state) => {
      state.items = [];
    },
    setCartItems: (state, action: PayloadAction<CartItem[]>) => {
      state.items = action.payload;
    },
  },
});

// Save cart items to localStorage on every change
export const persistCartMiddleware =
  (storeAPI: any) => (next: any) => (action: any) => {
    const prevState = storeAPI.getState();
    const result = next(action);
    if (action.type.startsWith("cart/") && typeof window !== "undefined") {
      const state = storeAPI.getState();
      localStorage.setItem("cart_items", JSON.stringify(state.cart.items));

      try {
        // Fire GTM ecommerce events for main cart operations
        switch (action.type) {
          case "cart/addToCart": {
            const payload = action.payload;
            if (payload && payload.product) {
              const price = resolveProductPrice(payload.product);
              const item = buildGtmItemFromProduct(payload.product, {
                price,
                quantity: payload.quantity,
                variant: payload.size,
                index: 0,
              });
              pushAddToCartEvent([item], price * payload.quantity);
            }
            break;
          }
          case "cart/removeFromCart": {
            const { productId, size, size_id, product_details_id } =
              action.payload || {};
            const prevItem = prevState?.cart?.items?.find(
              (it: any) =>
                it.product.id === productId &&
                it.size === size &&
                it.size_id === size_id &&
                it.product_details_id === product_details_id
            );
            if (prevItem) {
              const price = resolveProductPrice(prevItem.product);
              const item = buildGtmItemFromProduct(prevItem.product, {
                price,
                quantity: prevItem.quantity,
                variant: prevItem.size,
                index: 0,
              });
              pushRemoveFromCartEvent([item], price * prevItem.quantity);
            }
            break;
          }
          case "cart/updateQuantity": {
            const { productId, size, size_id, product_details_id, quantity } =
              action.payload || {};
            const item = state?.cart?.items?.find(
              (it: any) =>
                it.product.id === productId &&
                it.size === size &&
                it.size_id === size_id &&
                it.product_details_id === product_details_id
            );
            if (item) {
              const price = resolveProductPrice(item.product);
              const gtmItem = buildGtmItemFromProduct(item.product, {
                price,
                quantity,
                variant: item.size,
                index: 0,
              });
              pushUpdateCartEvent([gtmItem], price * quantity);
            }
            break;
          }
          case "cart/clearCart": {
            pushGtmEvent("clear_cart");
            break;
          }
          default:
            break;
        }
      } catch {
        // no-op
      }
    }
    return result;
  };

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  openCart,
  closeCart,
  clearCart,
  setCartItems,
} = cartSlice.actions;
export default cartSlice.reducer;
