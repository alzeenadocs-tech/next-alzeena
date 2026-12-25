# Thank You Page Setup Documentation

## Overview
This document describes the thank you page implementation for the e-commerce promotion system. After a successful order, customers are redirected to a thank you page that displays order confirmation, invoice details, and navigation options.

## Features

### 1. Order Confirmation Message
- Success confirmation in Bengali (ধন্যবাদ! আপনার অর্ডারটি সম্পন্ন হয়েছে)
- Order number display
- Status confirmation

### 2. Order Invoice
The invoice includes:
- **Customer Information (ক্রেতার তথ্য)**:
  - Customer name
  - Phone number
  - Delivery address

- **Delivery Information (ডেলিভারি তথ্য)**:
  - Delivery area
  - Shipping charge

- **Order Items (অর্ডার পণ্য)**:
  - Product image
  - Product name
  - Size selection
  - Quantity
  - Price details (with discount if applicable)

- **Order Summary**:
  - Subtotal (সাবটোটাল)
  - Delivery charge (ডেলিভারি চার্জ)
  - Total amount (মোট)

### 3. Action Buttons
- **Visit Main Website (মূল ওয়েবসাইটে যান)**: Redirects to the main website
- **Continue Shopping (কেনাকাটা চালিয়ে যান)**: Returns to products page
- **Return to Home (হোমপেজে ফিরে যান)**: Returns to homepage

### 4. Print Invoice Feature
- Print button to print the invoice
- Optimized print styles for clean invoice printing
- Hides unnecessary elements when printing (buttons, backgrounds)

## Implementation Flow

### 1. Order Placement (`PromotionCheckout.tsx`)
When an order is successfully placed:

```typescript
if (result.status === 200) {
  // Prepare order data
  const orderData = {
    items: [...],
    customer: {...},
    shipping: {...},
    total: total,
    orderNumber: result.data?.order_id || `ORD-${Date.now()}`,
  };

  // Store in sessionStorage
  sessionStorage.setItem("orderPlaced", "true");
  sessionStorage.setItem("orderData", JSON.stringify(orderData));

  // Redirect to thank you page
  window.location.href = "/thank-you";
}
```

### 2. Thank You Page (`pages/thank-you.tsx`)
The thank you page:
1. Retrieves order data from sessionStorage
2. Displays order confirmation and invoice
3. Clears sessionStorage after retrieving data
4. Redirects to home if no order data is found

## Configuration

### Environment Variables
Add the following to your `.env` file:

```env
# Main Website URL (for thank you page redirect)
NEXT_PUBLIC_MAIN_WEBSITE_URL=https://alzeena.com
```

This URL is used for the "Visit Main Website" button. If not set, it defaults to `https://alzeena.com`.

## Security Considerations

1. **Session Storage**: Order data is stored temporarily in sessionStorage and cleared after display
2. **Validation**: The page checks for valid order data and redirects to home if missing
3. **One-time Display**: Order data is removed from sessionStorage after first view

## Print Styles

Custom print styles are defined in `styles/globals.css`:

```css
@media print {
  body {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  
  .print\:hidden {
    display: none !important;
  }
  
  #invoice {
    page-break-inside: avoid;
  }
}
```

## Localization

The thank you page is primarily in Bengali (বাংলা) to match the target audience:
- Success message in Bengali
- All labels and buttons in Bengali
- Currency displayed in Bangladeshi Taka (৳)

## Customization

### Changing Main Website URL
Update the environment variable:
```env
NEXT_PUBLIC_MAIN_WEBSITE_URL=https://your-website.com
```

### Customizing Messages
Edit the text in `pages/thank-you.tsx`:
```tsx
<h1 className="text-4xl font-bold mb-4 text-gray-900">
  ধন্যবাদ! আপনার অর্ডারটি সম্পন্ন হয়েছে
</h1>
```

### Styling
The page uses Tailwind CSS classes. Customize colors and styles by modifying the className attributes.

## Testing

To test the thank you page:

1. Complete an order through the promotion checkout
2. Verify redirection to `/thank-you`
3. Check that all order details are displayed correctly
4. Test the print functionality
5. Test all navigation buttons
6. Verify that direct access without order data redirects to home

## Troubleshooting

### Issue: Thank you page shows loading spinner indefinitely
- **Cause**: No order data in sessionStorage
- **Solution**: Ensure order is placed successfully before accessing the page

### Issue: Print doesn't look correct
- **Cause**: Missing print styles
- **Solution**: Verify print styles in `styles/globals.css`

### Issue: Main website button doesn't work
- **Cause**: Missing environment variable
- **Solution**: Set `NEXT_PUBLIC_MAIN_WEBSITE_URL` in `.env` file

## Related Files

- `components/promotion/PromotionCheckout.tsx` - Order placement logic
- `pages/thank-you.tsx` - Thank you page component
- `styles/globals.css` - Print styles
- `env.example` - Environment variable template

