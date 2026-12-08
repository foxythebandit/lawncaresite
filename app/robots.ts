import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/admin/login', '/portal/login'],
      disallow: ['/admin/', '/portal/', '/card/'],
    },
    sitemap: 'https://quietgreen.co/sitemap.xml',
  }
}
