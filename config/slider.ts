// Environment variables for multi-site configuration
export const SLIDER_PAGE_ID = parseInt(process.env.NEXT_PUBLIC_SLIDER_PAGE_ID || "16");
const rawSellerId = process.env.NEXT_PUBLIC_SELLER_ID;
const parsedSellerId = rawSellerId ? Number.parseInt(rawSellerId, 10) : Number.NaN;
export const SELLER_ID = Number.isNaN(parsedSellerId) ? null : parsedSellerId;

// Microsoft Clarity Configuration
export const ACTIVE_CLARITY = process.env.NEXT_PUBLIC_ACTIVE_CLARITY === "true";
export const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID || "kry8bns28v";

// Meta Pixel Configuration
// IMPORTANT: NEXT_PUBLIC_* variables are embedded at BUILD TIME in Next.js
// To disable Meta Pixel in production, you MUST:
// 1. Set NEXT_PUBLIC_ACTIVE_META_PIXEL=false (or remove it) in your production environment
// 2. Rebuild the application (npm run build)
// Simply changing .env after build will NOT work - the value is already baked into the bundle
export const ACTIVE_META_PIXEL = 
  process.env.NEXT_PUBLIC_ACTIVE_META_PIXEL?.toLowerCase() === "true";

// Facebook Domain Verification
export const FB_DOMAIN_VERIFICATION = (
  process.env.NEXT_PUBLIC_FB_DOMAIN_VERIFICATION ||
  process.env.NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION ||
  process.env.FACEBOOK_DOMAIN_VERIFICATION ||
  ""
).trim();

