import { PromotionProduct } from "../../types/promotion";

export type ProductSelection = {
  productId: number;
  isSelected: boolean;
  selectedSize: string;
  quantity: number;
};

export type OrderItem = {
  product: PromotionProduct;
  size: string;
  size_id: number;
  product_details_id: number;
  quantity: number;
};

export type OfferReview = {
  name: string;
  location: string;
  text: string;
  product: string;
};
