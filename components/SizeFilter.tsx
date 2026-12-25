interface SizeFilterProps {
  sizes: string[];
  selectedSize: string | null;
  onChange: (size: string | null) => void;
}

const predefinedSizes = ["S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "36"];

export default function SizeFilter({
  sizes,
  selectedSize,
  onChange,
}: SizeFilterProps) {
  const availableSizes = predefinedSizes.filter((size) => sizes.includes(size));

  // Show filter even if no predefined sizes match - show all product sizes
  const allProductSizes = sizes.filter((size) => size && size.trim() !== "").sort();
  
  // If no predefined sizes match, show all product sizes instead
  const displaySizes = availableSizes.length > 0 ? availableSizes : allProductSizes;

  // Always show filter if there are any sizes, even if they don't match predefined list
  if (displaySizes.length === 0 && sizes.length === 0) return null;

  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold mb-3">Choise by your size</h2>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`px-4 py-1 rounded border font-medium transition-colors ${
            !selectedSize
              ? "bg-red-600 text-white border-red-600"
              : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
          }`}
          onClick={() => onChange(null)}
        >
          All Sizes
        </button>
        {displaySizes.map((size) => (
          <button
            type="button"
            key={size}
            className={`px-4 py-1 rounded border font-medium transition-colors ${
              selectedSize === size
                ? "bg-red-600 text-white border-red-600"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
            }`}
            onClick={() => onChange(size)}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}
