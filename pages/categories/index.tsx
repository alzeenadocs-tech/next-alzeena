import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  API_ENDPOINTS,
  getApiUrl,
  getCategoryImageUrl,
  shouldUnoptimizeImage,
} from "../../config/api";
import { SLIDER_PAGE_ID } from "../../config/slider";

// Interface for API fetched category data
interface ApiCategory {
  id: number;
  product_sub_category_name: string;
  product_sub_category_image: string;
}

export default function CategoryListPage() {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(
          getApiUrl(`${API_ENDPOINTS.CATEGORIES}/${SLIDER_PAGE_ID}`)
        );
        if (!res.ok) throw new Error("Failed to fetch categories");
        const data = await res.json();
        setCategories(Array.isArray(data) ? data : []);
      } catch (err: any) {
        console.error("Categories fetch error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <div className="w-full min-h-screen">
      <div className="w-full max-w-[1920px] mx-auto">
        <div className="w-full bg-white shadow-sm mb-6">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          </div>
        </div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {[...Array(8)].map((_, index) => (
                <div
                  key={index}
                  className="bg-gray-200 rounded-lg shadow-sm aspect-square animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="text-center text-red-600">
              Error loading categories: {error}
            </div>
          ) : categories.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.id}`}
                  className="group block rounded-lg overflow-hidden shadow hover:shadow-lg bg-white transition"
                >
                  <div className="relative aspect-square w-full h-48">
                    {(() => {
                      const imageSrc = getCategoryImageUrl(
                        category.product_sub_category_image
                      );
                      return (
                        <Image
                          src={imageSrc}
                          unoptimized={shouldUnoptimizeImage(imageSrc)}
                          alt={category.product_sub_category_name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform"
                          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
                        />
                      );
                    })()}
                  </div>
                  <div className="p-4 text-center">
                    <h2 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600">
                      {category.product_sub_category_name}
                    </h2>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500">
              No categories available.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
