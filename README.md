This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Environment Configuration

This project supports multi-site configuration through environment variables. Copy `env.example` to `.env` and update the values:

### Microsoft Clarity Configuration
- `NEXT_PUBLIC_ACTIVE_CLARITY`: Set to `true` to enable Microsoft Clarity tracking
- `NEXT_PUBLIC_CLARITY_ID`: Your Microsoft Clarity project ID

### UTM Tracking
The application automatically tracks UTM parameters from URL and includes them in checkout orders. Supported UTM parameters:
- `utm_source`: Source of traffic (e.g., tiktok, facebook, youtube)
- `utm_medium`: Marketing medium
- `utm_campaign`: Campaign name
- `utm_term`: Keywords
- `utm_content`: Content variation

UTM parameters are automatically stored in session storage and included in order data when customers complete checkout.

## Features

- **Microsoft Clarity Integration**: Conditional loading based on environment configuration
- **UTM Source Tracking**: Automatic capture and storage of UTM parameters
- **Multi-site Support**: Configurable seller IDs and page IDs
- **E-commerce Functionality**: Product catalog, cart management, and checkout
# Store image URL

Set `NEXT_PUBLIC_STORE_URL=https://store.alzeena.com.bd` in `.env` to configure
store-hosted images. Use an absolute URL; a trailing slash is optional.
Restart the development server after changing it. For production, rebuild and
restart because Next.js embeds `NEXT_PUBLIC_*` values at build time.

The static files in `reference/` load `/api/store-config` from the running Next.js
server to resolve their `data-store-src` image paths. When previewing these files,
serve them on the same origin as Next.js (opening them via `file://` cannot load
the configuration).

Set `NEXT_PUBLIC_API_BASE_URL=https://sells.alzeena.com.bd` in `.env` to configure
API requests and backend image URLs, including product details. The image hostname
allowlist also uses this value. Restart development or rebuild production after changes.
