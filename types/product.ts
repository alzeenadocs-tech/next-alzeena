export interface Product {
  id: number;
  product_name: string;
  product_image: string;
  product_code?: string;
  product_details?: string;
  product_feature?: string;
  sell_price: number;
  discount_price?: number;
  flash_sell_price?: number;
  slug?: string;
  is_pre_order?: boolean;
  product_category_id?: number;
  product_sub_category_id?: number;
  category_name?: string;
  product_category_name?: string;
  sub_category_name?: string;
  product_sub_category_name?: string;
  brand_name?: string;
  product_brand?: string;
  details: {
    id: number;
    size: {
      id: number;
      size_name: string;
    };
    product_size_id: number;
    active?: number;
    pro_qty?: number;
  }[];
  sizeChart?: {
    [key: string]: {
      chest: number;
      length: number;
      sleeve: number;
    };
  };
  specs?: Record<string, string>;
  description: string;
  careInstructions?: string[];
  // Add any other fields used across components as needed
}

export interface GalleryImage {
  id: number;
  pro_id: number;
  pro_image: string;
  created_at: string;
  updated_at: string;
}
