export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  sizes: string[];
  category: string;
  specs: {
    [key: string]: string;
  };
}

export interface UTMParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
}

export interface OrderData {
  items: any[];
  customer: {
    name: string;
    phone: string;
    address: string;
  };
  shipping: {
    area: string;
    charge: number;
  };
  total: number;
  orderNumber: string;
  utm_source?: string | null;
  utm_campaign?: string | null;
}
