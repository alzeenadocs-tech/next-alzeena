import { useEffect, useRef, useState } from "react";
import { Product } from "../types/product"; // Import Product from shared types

interface SizeSelectModalProps {
  product: Product;
  open: boolean;
  onClose: () => void;
  onConfirm: (size: string, quantity: number) => void;
}

export default function SizeSelectModal({
  product,
  open,
  onClose,
  onConfirm,
}: SizeSelectModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sizes = Array.from(
      new Set(product.details.map((d) => d.size.size_name))
    );
    if (open && sizes.length > 0) {
      setSelectedSize(sizes[0]);
    }
  }, [open, product.details]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40"
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        ref={modalRef}
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-2 right-2 text-2xl text-gray-400 hover:text-gray-700"
          onClick={onClose}
        >
          ×
        </button>
        <h2 className="text-xl font-bold mb-4">Select Size & Quantity</h2>
        <div className="mb-4">
          <div className="mb-2 font-medium">Size:</div>
          <div className="flex gap-2 flex-wrap">
            {Array.from(
              new Set(product.details.map((d) => d.size.size_name))
            ).map((size) => (
              <button
                key={size}
                onClick={() => setSelectedSize(size)}
                className={`px-4 py-2 border rounded-md ${
                  selectedSize === size
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-300 hover:border-gray-400"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
        <div className="mb-4">
          <div className="mb-2 font-medium">Quantity:</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="px-3 py-1 border rounded-md hover:bg-gray-50"
            >
              -
            </button>
            <input
              type="number"
              min="1"
              max="10"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="w-16 text-center border rounded-md"
            />
            <button
              onClick={() => setQuantity(quantity + 1)}
              className="px-3 py-1 border rounded-md hover:bg-gray-50"
            >
              +
            </button>
          </div>
        </div>
        <button
          className="w-full bg-blue-600 text-white py-3 rounded-md hover:bg-blue-700 font-semibold disabled:opacity-50"
          disabled={!selectedSize}
          onClick={() => {
            if (selectedSize) {
              onConfirm(selectedSize, quantity);
              setSelectedSize("");
              setQuantity(1);
            }
          }}
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}
