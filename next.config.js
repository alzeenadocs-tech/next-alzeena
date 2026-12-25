const isDev = process.env.NODE_ENV !== "production";

module.exports = {
  env: {
    NEXT_PUBLIC_FB_DOMAIN_VERIFICATION:
      process.env.NEXT_PUBLIC_FB_DOMAIN_VERIFICATION ||
      process.env.NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION ||
      process.env.FACEBOOK_DOMAIN_VERIFICATION ||
      "",
  },
  images: {
    // Avoid local dev 403s when S3 blocks the image optimizer.
    unoptimized: isDev,
    domains: [
      'alzeena-media.s3.ap-south-1.amazonaws.com',
      ...[process.env.NEXT_PUBLIC_API_BASE_URL, process.env.NEXT_PUBLIC_STORE_URL]
        .filter(Boolean)
        .map((url) => new URL(url.trim()).hostname),
    ],
  },
};
