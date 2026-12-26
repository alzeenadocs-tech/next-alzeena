import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import ProductCard from "../../components/ProductCard";
import ProductDetails from "../../components/ProductDetails";
import ProductGallery from "../../components/ProductGallery";
import ProductTabs from "../../components/ProductTabs";
import { getApiUrl, getImageUrl } from "../../config/api";
import { buildGtmItemFromProduct, pushViewItemEvent } from "../../utils/gtm";
import { ACTIVE_META_PIXEL } from "../../config/slider";

interface Size {
  id: number;
  size_name: string;
}

interface ProductDetail {
  id: number;
  product_id: number;
  active: number;
  product_size_id: number;
  pro_qty: number;
  size: Size;
}

interface GalleryImage {
  id: number;
  pro_id: number;
  pro_image: string;
  created_at: string;
  updated_at: string;
}

interface Product {
  id: number;
  product_name: string;
  description: string;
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
  flash_sell_price?: number;
  details: ProductDetail[];
  sizes?: string[];
  specs?: Record<string, string>;
}

interface ApiResponse {
  product: Product;
  gallery: GalleryImage[];
  relatedProducts: Product[];
}

export default function ProductPage() {
  const router = useRouter();
  const { id } = router.query;
  const [productData, setProductData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastViewedProductIdRef = useRef<number | null>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;

      try {
        setLoading(true);
        const response = await fetch(
          getApiUrl(`/public/api/product/detail/${id}`)
        );
        if (!response.ok) {
          throw new Error("Product not found");
        }
        const data: ApiResponse = await response.json();

        // Transform the product data
        if (data.product) {
          // Transform sizes
          data.product.sizes = data.product.details
            .filter((detail) => detail.active === 1 && detail.pro_qty > 0)
            .map((detail) => detail.size.size_name);

          // Transform product details into specs
          const detailsLines = data.product.product_details
            .split("\r\n")
            .filter((line) => line.trim());
          const specs: Record<string, string> = {};

          detailsLines.forEach((line) => {
            const [key, value] = line.split("-").map((part) => part.trim());
            if (key && value) {
              specs[key] = value;
            }
          });

          data.product.specs = specs;
        }

        setProductData(data);
      } catch (error) {
        setError(error instanceof Error ? error.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  useEffect(() => {
    const viewedProduct = productData?.product;
    if (!viewedProduct || lastViewedProductIdRef.current === viewedProduct.id) {
      return;
    }
    lastViewedProductIdRef.current = viewedProduct.id;
    const item = buildGtmItemFromProduct(viewedProduct, {
      quantity: 1,
      variant: "",
      index: 0,
    });
    pushViewItemEvent([item], item.price);
        // Facebook ViewContent (browser). Purchase is server-side (Conversions API).
    if (ACTIVE_META_PIXEL && typeof window !== "undefined" && window.fbq) {
      window.fbq("track", "ViewContent", {
        content_ids: [String(viewedProduct.id)],
        content_type: "product",
        value: item.price,
        currency: "BDT",
      });
    }
  }, [productData?.product]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl text-gray-600">Loading...</p>
      </div>
    );
  }

  if (error || !productData?.product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl text-gray-600">Product not found</p>
      </div>
    );
  }

  const { product, gallery, relatedProducts } = productData;

  // Prepare images array for gallery
  const images = [
    product.product_image,
    ...gallery.map((img) => img.pro_image),
  ].filter(Boolean);

  return (
    <main className="max-w-7xl mx-auto px-4 py-10">
      {/* Main Product Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Left: Image Gallery */}
        <ProductGallery
          mainImage={product.product_image}
          galleryImages={gallery.map((g) => g.pro_image)}
          productName={product.product_name}
        />

        {/* Right: Product Info */}
        <ProductDetails product={product} />
      </div>

      {/* Product Tabs Section */}
      <ProductTabs product={product} />

      {/* Related Products Section */}
      {relatedProducts && relatedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 mt-24 mb-20">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <span className="w-2 h-8 bg-red-600 rounded-full"></span> Related Products
              </h2>
              <p className="text-gray-500 text-sm mt-1">Customers also viewed these items</p>
            </div>
            <Link href="/products" className="hidden md:block text-red-600 font-bold hover:underline">
              View More
            </Link>
          </div>

          {/* Product Grid: Mobile 2 per row, Desktop 4 per row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
            {relatedProducts.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
