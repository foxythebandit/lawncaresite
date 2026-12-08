import type { NextConfig } from "next";

const securityHeaders = [
  { key: 'X-Frame-Options',        value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy',        value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
]

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
  // One address for Google: www pages were getting indexed alongside the
  // canonical quietgreen.co ones, splitting their ranking.
  async redirects() {
    return [{
      source: '/:path*',
      has: [{ type: 'host', value: 'www.quietgreen.co' }],
      destination: 'https://quietgreen.co/:path*',
      permanent: true,
    }]
  },
}

export default nextConfig;
