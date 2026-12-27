import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://mycvfriend.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/pricing',
          '/blog',
          '/ats-guide',
          '/resume-examples',
          '/login',
          '/signup',
          '/privacy',
          '/terms',
          '/refund',
        ],
        disallow: [
          '/dashboard/',
          '/admin/',
          '/api/',
          '/callback',
          '/forgot-password',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
