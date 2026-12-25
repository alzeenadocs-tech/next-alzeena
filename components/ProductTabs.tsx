import { useState } from "react";
import { Product } from "../types/product";

interface ProductTabsProps {
  product: Product;
}

export default function ProductTabs({ product }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState("desc");

  const openTab = (tabId: string) => {
    setActiveTab(tabId);
  };

  // Parse product details into list items
  const parseProductDetails = () => {
    if (!product.product_details) return [];
    return product.product_details
      .split("\r\n")
      .filter((line) => line.trim())
      .map((line) => line.trim());
  };

  const detailsList = parseProductDetails();

  return (
    <section className="max-w-7xl mx-auto px-4 mt-16 border-t pt-10">
      {/* Tab Buttons */}
      <div className="flex flex-wrap justify-center gap-3 mb-10">
        <button
          onClick={() => openTab("desc")}
          className={`tab-btn px-8 py-3 rounded-full font-bold text-sm transition-all duration-300 shadow-sm border ${
            activeTab === "desc"
              ? "active-tab bg-red-600 text-white border-red-600"
              : "bg-white text-gray-600 border-gray-300 hover:border-red-600"
          }`}
        >
          Description
        </button>
        <button
          onClick={() => openTab("video")}
          className={`tab-btn px-8 py-3 rounded-full font-bold text-sm transition-all duration-300 shadow-sm border ${
            activeTab === "video"
              ? "active-tab bg-red-600 text-white border-red-600"
              : "bg-white text-gray-600 border-gray-300 hover:border-red-600"
          }`}
        >
          Product Video
        </button>
        <button
          onClick={() => openTab("return")}
          className={`tab-btn px-8 py-3 rounded-full font-bold text-sm transition-all duration-300 shadow-sm border ${
            activeTab === "return"
              ? "active-tab bg-red-600 text-white border-red-600"
              : "bg-white text-gray-600 border-gray-300 hover:border-red-600"
          }`}
        >
          Return Policy
        </button>
      </div>

      {/* Tab Contents */}
      <div className="max-w-4xl mx-auto">
        {/* Description Content */}
        <div
          id="desc"
          className={`tab-content ${activeTab === "desc" ? "block animate-fadeIn" : "hidden"}`}
        >
          <h3 className="text-xl font-bold mb-4">Product Details</h3>
          <p className="text-gray-600 leading-relaxed mb-4">{product.description || "No description available."}</p>
          {detailsList.length > 0 && (
            <ul className="list-disc pl-5 text-gray-600 space-y-2">
              {detailsList.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Video Content */}
        <div
          id="video"
          className={`tab-content ${activeTab === "video" ? "block animate-fadeIn" : "hidden"}`}
        >
          <div className="aspect-video rounded-3xl overflow-hidden bg-black shadow-xl">
            {product.product_feature ? (
              <iframe
                className="w-full h-full"
                src={product.product_feature}
                title="Product Video"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white">
                <p>No video available</p>
              </div>
            )}
          </div>
          <p className="text-center text-gray-500 mt-4 italic text-sm text-pretty">
            Watch our product showcase video to see the fabric quality and fit in real-time.
          </p>
        </div>

        {/* Return Policy Content */}
        <div
          id="return"
          className={`tab-content ${activeTab === "return" ? "block animate-fadeIn" : "hidden"}`}
        >
          <div className="bg-red-50 p-6 rounded-2xl border border-red-100">
            <h3 className="text-xl font-bold text-red-600 mb-4">Easy 7-Day Returns</h3>
            <div className="space-y-4 text-gray-700 text-sm md:text-base">
              <div className="flex items-start gap-3">
                <i className="fa-solid fa-circle-check mt-1 text-red-500"></i>
                <p>Items must be returned within 7 days of delivery.</p>
              </div>
              <div className="flex items-start gap-3">
                <i className="fa-solid fa-circle-check mt-1 text-red-500"></i>
                <p>The product must be unused, unwashed, and with all original tags attached.</p>
              </div>
              <div className="flex items-start gap-3">
                <i className="fa-solid fa-circle-check mt-1 text-red-500"></i>
                <p>Refunds are processed within 3-5 business days after quality inspection.</p>
              </div>
              <div className="mt-4 p-3 bg-white rounded-lg border border-red-200">
                <strong>Note:</strong> Innerwear and socks are not eligible for return due to hygiene reasons.
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
    </section>
  );
}
