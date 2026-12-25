# Promotion Landing Page - File Structure

## Files Created

### Types
```
types/
  └── promotion.ts                          # TypeScript interfaces for promotion data
```

### Components
```
components/
  └── promotion/
      ├── CountdownTimer.tsx                # Countdown timer component
      ├── PromotionBanner.tsx               # Hero banner component
      ├── YouTubeSection.tsx                # YouTube video embed component
      ├── WinnersGallery.tsx                # Winners/customers gallery
      ├── PromotionalSection.tsx            # Promotional content with image
      ├── ImageCarousel.tsx                 # Customer reviews carousel
      ├── InvestmentSection.tsx             # Value proposition section
      └── PromotionCheckout.tsx             # Complete checkout system
```

### Pages
```
pages/
  ├── promotion/
  │   └── [slug].tsx                        # Dynamic promotion landing page
  └── _app.tsx                              # Modified to exclude layout for promotions
```

### Documentation
```
docs/
  ├── PROMOTION_PAGE_SETUP.md               # Complete setup guide
  └── PROMOTION_FILES.md                    # This file
```

## File Descriptions

### types/promotion.ts
- Defines TypeScript interfaces for the API response
- Includes types for all sections and products
- Ensures type safety throughout the application

### components/promotion/CountdownTimer.tsx
- Real-time countdown timer
- Updates every second
- Displays days, hours, minutes, seconds in Bengali
- Gradient background with modern styling

### components/promotion/PromotionBanner.tsx
- Eye-catching hero section
- Two-level headlines
- Gift emoji banner
- Animated CTA button with hover effects
- Gradient background

### components/promotion/YouTubeSection.tsx
- Responsive YouTube video embed
- 16:9 aspect ratio
- Auto-scales for mobile devices
- CTA button below video
- Clean section layout

### components/promotion/WinnersGallery.tsx
- Responsive grid layout (2/3 columns)
- Image overlays with winner names
- Hover effects
- Section title and subtitle
- CTA button

### components/promotion/PromotionalSection.tsx
- Two-column layout (image + content)
- Gradient background
- Supports multi-line descriptions
- Responsive (stacks on mobile)
- CTA button

### components/promotion/ImageCarousel.tsx
- Swiper.js integration
- Auto-play carousel
- Responsive breakpoints (1/2/3/4 slides)
- Navigation and pagination
- Customer review images

### components/promotion/InvestmentSection.tsx
- Value proposition highlight
- Centered content
- Gradient background
- Large text for emphasis
- CTA button

### components/promotion/PromotionCheckout.tsx
- **Complete checkout system**
- Product grid with:
  - Product images
  - Prices (with discount display)
  - Size selection dropdown
  - Quantity selector
  - Add to cart button
- Shopping cart with:
  - Product thumbnails
  - Quantity adjustment (+/-)
  - Remove items
  - Subtotal calculation
- Order form with:
  - Name, phone, address fields
  - Shipping area selection
  - Form validation
  - Error handling
- Order summary
- API integration for order placement
- Success/error modals

### pages/promotion/[slug].tsx
- **Main promotion page**
- Dynamic routing (`/promotion/pts88`)
- Fetches data from API
- Conditionally renders all sections
- Smooth scroll to checkout
- Loading state
- Error handling
- SEO meta tags
- Floating order button
- Footer with contact info

### pages/_app.tsx (Modified)
- Added conditional layout rendering
- Promotion pages render without main site header/footer
- Regular pages still use Layout component
- Maintains all existing functionality (UTM tracking, cart, pixels)

## Component Props

### CountdownTimer
```typescript
{
  targetDate: string;      // Format: "YYYY-MM-DD HH:MM:SS"
  title: string;           // Countdown title
}
```

### PromotionBanner
```typescript
{
  title1: string;          // Main headline
  title2: string;          // Sub-headline
  giftEmoji: string;       // Special offer text with emoji
  ctaText: string;         // Button text
  onCtaClick: () => void;  // Click handler
}
```

### YouTubeSection
```typescript
{
  videoId: string;         // YouTube video ID
  title: string;           // Section title
  ctaText: string;         // Button text
  onCtaClick: () => void;  // Click handler
}
```

### WinnersGallery
```typescript
{
  title: string;           // Section title
  subtitle: string;        // Section subtitle
  winners: Array<{
    name: string;
    image: string;
  }>;
  ctaText: string;         // Button text
  onCtaClick: () => void;  // Click handler
}
```

### PromotionalSection
```typescript
{
  imagePath: string;       // Image URL
  title: string;           // Section title
  description: string;     // Multi-line description
  ctaText: string;         // Button text
  onCtaClick: () => void;  // Click handler
}
```

### ImageCarousel
```typescript
{
  title: string;           // Section title
  subtitle: string;        // Section subtitle
  images: string[];        // Array of image URLs
}
```

### InvestmentSection
```typescript
{
  title: string;           // Section title
  description: string;     // Description text
  ctaText: string;         // Button text
  onCtaClick: () => void;  // Click handler
}
```

### PromotionCheckout
```typescript
{
  products: PromotionProduct[];              // Product list
  orderInstructions: string;                  // Order form instructions
  deliveryCharge: string;                     // Delivery charge
  deliveryText: string;                       // Delivery info text
  promotionalBannerTitle?: string;            // Optional banner title
  promotionalBannerSubtitle?: string;         // Optional banner subtitle
}
```

## Key Features

### Modular Design
- Each section is a separate, reusable component
- Easy to add/remove sections
- Easy to customize individual sections

### Responsive
- Mobile-first design
- Breakpoints for tablets and desktops
- Touch-friendly UI elements

### Performance
- Lazy loading of images
- Optimized re-renders
- Efficient state management

### User Experience
- Smooth scrolling
- Loading states
- Error handling
- Form validation
- Success feedback

### Developer Experience
- TypeScript for type safety
- Clear component structure
- Documented props
- Consistent naming

## Usage Example

```tsx
// Example: Using CountdownTimer
<CountdownTimer
  targetDate="2025-11-01 23:59:00"
  title="অফার শেষ হতে বাকি"
/>

// Example: Using PromotionBanner
<PromotionBanner
  title1="গরমের জন্য সেরা টি-শার্ট"
  title2="প্রিমিয়াম টি-শার্ট কালেকশন"
  giftEmoji="🎁 বিশেষ অফার!"
  ctaText="এখনই অর্ডার করুন"
  onCtaClick={() => scrollToCheckout()}
/>
```

## Testing Checklist

- [ ] Page loads correctly with valid slug
- [ ] All sections render based on API config
- [ ] Countdown timer updates every second
- [ ] YouTube video plays
- [ ] Images load correctly
- [ ] Product selection works
- [ ] Cart functionality works
- [ ] Form validation works
- [ ] Order placement succeeds
- [ ] Responsive on mobile
- [ ] Smooth scrolling works
- [ ] Floating button works
- [ ] UTM tracking works

---

**Created:** October 7, 2025  
**Total Components:** 8  
**Total Pages:** 1 (dynamic)  
**Lines of Code:** ~1,500+

