import { useEffect, useState, useContext } from "react";
import { useDispatch, useSelector } from "react-redux";
import { openCart } from "../store/cartSlice";
import { RootState } from "../store/store";
import { PageInfoContext } from "./Layout";
import { convertBanglaToEnglishDigits } from "../utils/phone";

const MESSENGER_LINK = "https://m.me/rong.outfit.men";
// WhatsApp link will be dynamic from context
// Call link will be dynamic from context

export default function FloatingSidebar() {
  const pageInfo = useContext(PageInfoContext);
  const { items, isOpen: isCartOpen } = useSelector((state: RootState) => state.cart);
  const dispatch = useDispatch();
  const [open, setOpen] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const subtotal = items.reduce((sum, item) => {
    const price =
      item.product.discount_price && item.product.discount_price > 0
        ? item.product.discount_price
        : item.product.sell_price;
    return sum + price * item.quantity;
  }, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  if (!mounted) return null;
  if (isCartOpen) return null;

  if (!open) {
    // Minimized button
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed z-50 right-4 bottom-4 md:right-8 md:bottom-8 rounded-full bg-yellow-400 w-14 h-14 flex items-center justify-center shadow-lg hover:bg-yellow-500"
        aria-label="Open sidebar"
      >
        <svg width="32" height="32" fill="none" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" fill="#fff" />
          <path
            d="M8 12h8M12 8v8"
            stroke="#222"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    );
  }

  // Get WhatsApp number from pageInfo if available
  const whatsappNumber =
    convertBanglaToEnglishDigits(pageInfo?.seller_phone?.split("/")[0] || "")
      .replace(/\D/g, "") || "8801822437038";
  const WHATSAPP_LINK = `https://wa.me/${whatsappNumber}`;
  const CALL_LINK = `tel:+${whatsappNumber}`;

  return (
    <>
      {/* Cart Widget - Right Side */}
      <div className="fixed z-50 right-4 bottom-4 md:right-8 md:bottom-8">
        <button
          onClick={() => dispatch(openCart())}
          className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-3 transition-colors duration-200 font-semibold"
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM6.2 16l.03.01c.5.13 1.02.19 1.55.19h8.42a3 3 0 0 0 2.95-2.42l1.3-6.53A2 2 0 0 0 18.5 5H7.16l-.26-1.32A2 2 0 0 0 5 2H2v2h2.18l2.6 13.11c.13.65.67 1.13 1.32 1.13h10v-2H7.82a1 1 0 0 1-.98-.8L6.2 16ZM7 6h11.5l-1.25 6.25a1 1 0 0 1-.98.75H8.1l-1.1-7Z"
            />
          </svg>
          <span className="text-sm font-bold">Cart: {subtotal.toLocaleString()} TK</span>
        </button>
      </div>

      {/* WhatsApp - Left Side */}
      <div className="fixed z-50 left-4 bottom-4 md:left-8 md:bottom-8">
        <a
          href={WHATSAPP_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-green-500 hover:bg-green-600 text-white px-4 py-1 rounded-full shadow-lg flex items-center gap-2 transition-colors duration-200 font-semibold"
          style={{ backgroundColor: '#25D366' }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"
              fill="currentColor"
            />
          </svg>
          <span className="text-sm font-bold">Whatsapp Chat</span>
        </a>
      </div>
    </>
  );
}
