// Promotion Page Types
export interface PromotionConfig {
  header: {
    title: string;
    sub_title: string;
    button_text: string;
    icon: string;
  };
  countdown: {
    enabled: boolean;
    target_date: string;
    title: string;
    hide_when_expired: boolean;
  };
  promotion: {
    enabled: boolean;
    title_1: string;
    title_2: string;
    cta_text: string;
    gift_emoji: string;
  };
  branding: {
    logo_path: string | null;
    brand_name: string | null;
    tagline: string | null;
  };
  youtube: {
    enabled: boolean;
    video_id: string;
    title: string;
    winner_name: string | null;
    winner_position: string | null;
    cta_text: string;
  };
  winners_gallery: {
    enabled: boolean;
    title: string;
    subtitle: string;
    cta_text: string;
    winners: Array<{
      name: string;
      image: string;
    }>;
  };
  promotional_section: {
    enabled: boolean;
    image_path: string;
    title: string;
    description: string;
    cta_text: string;
  };
  image_carousel: {
    enabled: boolean;
    title: string;
    subtitle: string;
    images: string[];
  };
  investment_section: {
    enabled: boolean;
    title: string;
    description: string;
    cta_text: string;
  };
  checkout_section: {
    enabled: boolean;
    promotional_banner: any[];
    order_instructions: string;
    products: Array<{
      product_id: number;
      sort_number: number;
    }>;
    delivery_charge: string;
    delivery_text: string;
    contact_info: string;
    quantity_price_rules?: QuantityPriceRule[];
  };
}

export interface PromotionPage {
  id: number;
  name: string;
  title: string;
  description: string;
  slug: string;
  branding_logo_path?: string | null;
  config: PromotionConfig;
  checkout_section_enabled: boolean;
  checkout_section_promotional_banner_title: string;
  checkout_section_promotional_banner_subtitle: string;
  checkout_section_order_instructions: string;
  checkout_section_delivery_charge: string;
  checkout_section_delivery_text: string;
  checkout_section_contact_info: string;
  quantity_price_rules?: QuantityPriceRule[];
  is_free_delevery?: boolean; // true = free delivery, false or undefined = paid delivery
  enable_popup?: boolean | number | string;
  popup_text?: string | null;
  whatsapp_prompt_text?: string | null;
}

export interface PromotionProduct {
  id: number;
  product_name: string;
  product_category_id: number;
  product_code: string;
  slug: string;
  product_details: string;
  product_feature: string;
  product_color_id: number;
  product_status: string;
  product_sub_category_id: number;
  product_image: string;
  sell_price: number;
  discount_price: number;
  is_free_delivery?: boolean | number | string;
  is_pre_order: boolean;
  gallery?: Array<{
    id: number;
    pro_id: number;
    pro_image: string;
    created_at: string;
    updated_at: string;
  }>;
  details: Array<{
    id: number;
    product_id: number;
    active: number;
    product_size_id: number;
    pro_qty: number;
    size: {
      id: number;
      size_name: string;
    };
  }>;
}

export interface QuantityPriceRule {
  min_quantity: number;
  unit_price: number;
}

export interface PromotionReview {
  id: number;
  promotion_page_id?: number;
  name: string | null;
  address: string | null;
  review: string | null;
  review_image: string | null;
  review_image_url: string | null;
  user_image: string | null;
  user_image_url: string | null;
  product_name: string | null;
  rating: number | null;
  created_at?: string;
}

export interface PromotionPageResponse {
  promotion_page: PromotionPage;
  product_list: PromotionProduct[];
  reviews?: PromotionReview[] | null;
  total_products: number;
  debug_info?: any;
}

