# Promotion Landing Page Setup

## Overview

The promotion landing page is a fully-featured, standalone landing page system designed for creating high-converting product promotion pages with countdown timers, video sections, winner galleries, and integrated checkout.

## Features

- ✅ **Countdown Timer** - Create urgency with customizable countdown
- ✅ **Promotion Banner** - Eye-catching hero section with CTA
- ✅ **YouTube Video Section** - Embed product videos
- ✅ **Winners Gallery** - Showcase previous winners/customers
- ✅ **Promotional Section** - Feature special offers with images
- ✅ **Image Carousel** - Display customer reviews/testimonials
- ✅ **Investment Section** - Highlight value propositions
- ✅ **Integrated Checkout** - Complete order placement with cart
- ✅ **UTM Tracking** - Track marketing campaigns
- ✅ **Responsive Design** - Works on all devices
- ✅ **Standalone Layout** - No header/footer distractions

## API Endpoint

```
GET https://alzeena.com.bd/apimain/promotion/page/product/{slug}
```

Replace `{slug}` with your promotion page slug (e.g., "pts88")

## URL Structure

Access your promotion page at:
```
https://yourdomain.com/promotion/{slug}
```

Example:
```
https://yourdomain.com/promotion/pts88
```

## API Response Format

The API should return a JSON object with the following structure:

```typescript
{
  "promotion_page": {
    "id": number,
    "name": string,
    "title": string,
    "description": string,
    "slug": string,
    "config": {
      "countdown": {
        "enabled": boolean,
        "target_date": "YYYY-MM-DD HH:MM:SS",
        "title": string,
        "hide_when_expired": boolean
      },
      "promotion": {
        "enabled": boolean,
        "title_1": string,
        "title_2": string,
        "cta_text": string,
        "gift_emoji": string
      },
      "youtube": {
        "enabled": boolean,
        "video_id": string,
        "title": string,
        "cta_text": string
      },
      "winners_gallery": {
        "enabled": boolean,
        "title": string,
        "subtitle": string,
        "cta_text": string,
        "winners": [
          {
            "name": string,
            "image": string
          }
        ]
      },
      "promotional_section": {
        "enabled": boolean,
        "image_path": string,
        "title": string,
        "description": string,
        "cta_text": string
      },
      "image_carousel": {
        "enabled": boolean,
        "title": string,
        "subtitle": string,
        "images": string[]
      },
      "investment_section": {
        "enabled": boolean,
        "title": string,
        "description": string,
        "cta_text": string
      },
      "checkout_section": {
        "enabled": boolean,
        "order_instructions": string,
        "products": [
          {
            "product_id": number,
            "sort_number": number
          }
        ],
        "delivery_charge": string,
        "delivery_text": string
      }
    }
  },
  "product_list": [
    {
      "id": number,
      "product_name": string,
      "product_image": string,
      "sell_price": number,
      "discount_price": number,
      "details": [
        {
          "id": number,
          "product_size_id": number,
          "pro_qty": number,
          "active": number,
          "size": {
            "id": number,
            "size_name": string
          }
        }
      ]
    }
  ]
}
```

## Components Created

### Core Components

1. **CountdownTimer** - `components/promotion/CountdownTimer.tsx`
   - Displays countdown timer with days, hours, minutes, seconds
   - Automatically updates every second

2. **PromotionBanner** - `components/promotion/PromotionBanner.tsx`
   - Hero section with gradient background
   - Two-line title, emoji, and CTA button

3. **YouTubeSection** - `components/promotion/YouTubeSection.tsx`
   - Embeds YouTube videos
   - Responsive video player
   - CTA button below video

4. **WinnersGallery** - `components/promotion/WinnersGallery.tsx`
   - Grid layout for winner images
   - Hover effects and overlays

5. **PromotionalSection** - `components/promotion/PromotionalSection.tsx`
   - Two-column layout with image and text
   - Gradient background

6. **ImageCarousel** - `components/promotion/ImageCarousel.tsx`
   - Swiper-based carousel
   - Responsive breakpoints
   - Auto-play functionality

7. **InvestmentSection** - `components/promotion/InvestmentSection.tsx`
   - Highlight value propositions
   - Gradient background with CTA

8. **PromotionCheckout** - `components/promotion/PromotionCheckout.tsx`
   - Complete checkout system
   - Product selection with size/quantity
   - Shopping cart functionality
   - Order form with validation
   - Order placement via API

### Page

- **Promotion Page** - `pages/promotion/[slug].tsx`
  - Dynamic routing based on slug
  - Fetches data from API
  - Conditionally renders sections based on config
  - Smooth scrolling to checkout
  - Floating order button

## Configuration

### Enable/Disable Sections

Each section can be enabled or disabled via the API response:

```json
{
  "config": {
    "countdown": { "enabled": true },
    "promotion": { "enabled": true },
    "youtube": { "enabled": true },
    // ... etc
  }
}
```

### Customization

All text, images, and CTAs are fully customizable through the API response. No code changes required!

## Styling

The promotion page uses:
- Tailwind CSS for styling
- Gradient backgrounds for visual appeal
- Responsive design (mobile-first)
- Smooth animations and transitions
- Modern UI components

## Testing

To test your promotion page:

1. Ensure your API endpoint is returning the correct data format
2. Navigate to `/promotion/your-slug`
3. Test all sections and interactions
4. Test on mobile devices
5. Test the checkout flow end-to-end

## UTM Tracking

The promotion page automatically tracks UTM parameters:
- `utm_source`
- `utm_medium`
- `utm_campaign`
- `utm_term`
- `utm_content`

These are stored and sent with orders for campaign tracking.

## Order Flow

1. Customer selects product, size, and quantity
2. Product is added to cart
3. Customer fills out order form
4. Customer selects shipping option
5. Order is placed via API
6. Success message is displayed

## API Integration

Orders are sent to:
- `RESELLER_ORDERS` endpoint (if `NEXT_PUBLIC_RESELLER_ID` is set)
- `SELLER_ORDERS` endpoint (if `NEXT_PUBLIC_SELLER_ID` is set)
- `PAGE_ORDERS` endpoint (default)

## Floating Order Button

A fixed floating button is always visible in the bottom-right corner, allowing users to quickly jump to the checkout section from anywhere on the page.

## SEO

The page includes:
- Dynamic `<title>` and `<meta>` tags
- Open Graph tags for social sharing
- Proper heading hierarchy
- Alt text for images

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Android)

## Troubleshooting

### Page not loading?
- Check that the slug matches your API data
- Verify API endpoint is accessible
- Check browser console for errors

### Products not showing?
- Verify `product_list` array is populated in API response
- Check that products have valid images and prices
- Ensure products have available sizes

### Order placement failing?
- Check network tab for API errors
- Verify order endpoint configuration
- Ensure all required fields are filled

## Support

For issues or questions, please contact the development team.

---

**Last Updated:** October 7, 2025

