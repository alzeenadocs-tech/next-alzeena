import { Product } from "../types/product"; // Import Product from shared types

interface ProductSpecsProps {
  product: Product;
}

export default function ProductSpecs({ product }: ProductSpecsProps) {
  return (
    <div className="space-y-8">
      {/* Product Description */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Product Description
        </h2>
        <p className="text-gray-600">{product.description}</p>
      </div>

      {/* Specifications */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Enhanced Product Specifications
        </h2>
        <ul className="space-y-2">
          {product.specs &&
            Object.entries(product.specs).map(
              ([key, value]: [string, string]) => (
                <li key={key} className="flex items-start gap-2">
                  <span className="font-medium text-gray-900 capitalize">
                    {key}:
                  </span>
                  <span className="text-gray-600">{value}</span>
                </li>
              )
            )}
        </ul>
      </div>

      {/* Care Instructions */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Care Instructions
        </h2>
        {Array.isArray(product.careInstructions) && (
          <ul className="list-disc list-inside space-y-2 text-gray-600">
            {product.careInstructions.map(
              (instruction: string, index: number) => (
                <li key={index}>{instruction}</li>
              )
            )}
          </ul>
        )}
      </div>

      {/* Color & Image Disclaimer */}
      <div className="bg-gray-50 p-4 rounded-md">
        <p className="text-sm text-gray-600 italic">
          Color & Image Disclaimer: Product colors and designs may appear
          slightly different due to monitor settings, lighting conditions, or
          photographic variations.
        </p>
      </div>
    </div>
  );
}
