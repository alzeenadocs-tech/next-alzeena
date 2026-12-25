# Meta Pixel সমস্যা সমাধান - সারাংশ

## 🔍 সমস্যা

আপনার `.env` file এ `NEXT_PUBLIC_ACTIVE_META_PIXEL=false` করা আছে, কিন্তু তারপরও Meta Pixel Helper এ pixel ID `1214291117167404` দেখা যাচ্ছে।

## ✅ সমাধান করা হয়েছে

### 1. **একক উৎস তৈরি করা হয়েছে**
   - আগে: Meta Pixel **দুই জায়গায়** load হচ্ছিল
     - `components/MetaPixel.tsx` (regular pages)
     - `pages/promotion/[slug].tsx` (promotion pages - duplicate)
   - এখন: **শুধুমাত্র** `components/MetaPixel.tsx` থেকে load হবে
   - সব pages (regular + promotion) একই component use করবে

### 2. **Pixel ID Source Priority**
   ```typescript
   // Priority order:
   1. NEXT_PUBLIC_FB_PIXEL_ID (environment variable)
   2. pageInfo.fb_pixel_id (API থেকে)
   ```

### 3. **Duplicate Pixel Removed**
   - `pages/promotion/[slug].tsx` থেকে duplicate pixel script remove করা হয়েছে
   - এখন শুধু `MetaPixel` component সব handle করবে

## 🔎 Pixel ID `1214291117167404` কোথা থেকে আসছে?

এই pixel ID সম্ভবত আসছে:

### Option 1: GTM (Google Tag Manager) ⚠️
GTM dashboard এ Facebook Pixel configured থাকলে সেখান থেকে load হতে পারে।

**Check করুন:**
1. GTM dashboard এ login করুন
2. Tags section এ Facebook Pixel tag আছে কিনা check করুন
3. থাকলে disable করুন

### Option 2: API Response
API response এ `fb_pixel_id: "1214291117167404"` থাকতে পারে।

**Check করুন:**
- Browser console এ:
  ```javascript
  // API response check করুন
  fetch('/public/api/page/details/16')
    .then(r => r.json())
    .then(data => console.log('fb_pixel_id:', data.fb_pixel_id));
  ```

### Option 3: Old Build
পুরানো build এ pixel enabled ছিল, নতুন build করা হয়নি।

**Solution:** নতুন build করুন:
```bash
npm run build
```

## 🛠️ কিভাবে সম্পূর্ণ Disable করবেন

### Method 1: Environment Variable + Rebuild (Recommended)
```env
# .env file
NEXT_PUBLIC_ACTIVE_META_PIXEL=false
NEXT_PUBLIC_FB_PIXEL_ID=  # খালি রাখুন বা remove করুন
```

তারপর rebuild:
```bash
npm run build
npm start  # বা production deploy
```

### Method 2: Runtime Override (Immediate Fix)
`pages/_app.tsx` file এ (line 72-76):
```tsx
// Uncomment করুন:
<Head>
  <meta name="disable-meta-pixel" content="true" />
</Head>
```

### Method 3: GTM থেকে Disable
GTM dashboard → Tags → Facebook Pixel → Disable

## ✅ Verification Steps

1. **Browser Console Check:**
   ```javascript
   console.log(window.fbq);
   // undefined হওয়া উচিত
   ```

2. **Meta Pixel Helper Extension:**
   - Extension install করুন
   - Page refresh করুন
   - Pixel detect হওয়া উচিত নয়

3. **Network Tab:**
   - DevTools → Network
   - `fbevents.js` request হওয়া উচিত নয়

## 📋 Changes Made

### Files Modified:
1. ✅ `components/MetaPixel.tsx`
   - API থেকে `fb_pixel_id` support added
   - Priority: env var → API

2. ✅ `pages/promotion/[slug].tsx`
   - Duplicate pixel script removed
   - Unused imports/state cleaned

3. ✅ Documentation created
   - `docs/META_PIXEL_UNIFIED_SETUP.md`
   - `META_PIXEL_SUMMARY_BN.md` (এই file)

## 🎯 Next Steps

1. **GTM Check করুন** - সবচেয়ে সম্ভাব্য কারণ
2. **API Response Check করুন** - `fb_pixel_id` field
3. **Rebuild করুন** - `NEXT_PUBLIC_ACTIVE_META_PIXEL=false` দিয়ে
4. **Verify করুন** - Meta Pixel Helper extension দিয়ে

## ⚠️ Important Notes

- ✅ এখন **একটি জায়গা** থেকে pixel load হয়
- ✅ সব pages একই pixel use করে
- ⚠️ GTM এ pixel থাকলে সেটাও disable করতে হবে
- ⚠️ Build-time variable, তাই rebuild প্রয়োজন

