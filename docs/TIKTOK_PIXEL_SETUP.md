# TikTok Pixel Setup Guide

## Overview
This project includes a dynamic TikTok pixel implementation that can be controlled through environment variables and seller configuration.

## Setup

### 1. Environment Variable
Add your TikTok Pixel ID to your `.env` file:

```bash
NEXT_PUBLIC_TIKTOK_PIXEL_ID=YOUR_TIKTOK_PIXEL_ID_HERE
```

### 2. Seller Configuration (Optional)
You can also configure the TikTok pixel ID through the seller info API by adding a `tiktok_pixel_id` field to your seller details.

## Usage

### Automatic Tracking
The TikTok pixel automatically tracks:
- Page views on route changes
- Basic page load events

### Manual Tracking
Use the provided utility functions for custom tracking:

```typescript
import { tiktokTrack } from '../utils/tiktokTracking';

// Track custom events
tiktokTrack.track('CustomEvent', { parameter: 'value' });

// Track purchases
tiktokTrack.trackPurchase(99.99, 'USD', 'product_123');

// Track add to cart
tiktokTrack.trackAddToCart(49.99, 'USD', 'product_456');

// Track content views
tiktokTrack.trackViewContent('product_789', 29.99, 'USD');

// Track searches
tiktokTrack.trackSearch('red shoes', 0, 'USD');
```

### Direct API Access
You can also access the TikTok pixel directly through the global `ttq` object:

```typescript
if (typeof window !== 'undefined' && window.ttq) {
  window.ttq.track('CustomEvent', { custom: 'data' });
}
```

## Configuration Priority
The TikTok pixel ID is loaded in this order:
1. `NEXT_PUBLIC_TIKTOK_PIXEL_ID` environment variable
2. `sellerInfo.detail.tiktok_pixel_id` from API
3. If neither is provided, the component won't render

## Testing
1. Set your TikTok pixel ID in the `.env` file
2. Check the browser console for TikTok pixel loading
3. Verify events are being sent to TikTok Analytics
4. Use TikTok's Pixel Helper browser extension for debugging

## Common Events
- `PageView` - Automatic on route changes
- `Purchase` - For completed orders
- `AddToCart` - When items are added to cart
- `ViewContent` - When viewing product details
- `Search` - When users search for products
- `CustomEvent` - For any custom tracking needs

## Notes
- The pixel only loads when a valid pixel ID is provided
- All tracking functions include safety checks for SSR
- The component automatically handles page view tracking
- Custom events can be added anywhere in your application
