import type { NextConfig } from 'next'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID ?? ''
// Extract just the hostname for CSP (e.g. "xyz.supabase.co")
const supabaseHost = SUPABASE_URL ? new URL(SUPABASE_URL).host : '*.supabase.co'
// R2's S3 API endpoint — the browser PUTs/GETs here directly via presigned URLs.
// The AWS SDK client (lib/r2.ts) defaults to virtual-hosted-style addressing, so the
// actual request host is "<bucket>.<account-id>.r2.cloudflarestorage.com" — hence the
// wildcard subdomain rather than the bare account host.
const r2ApiHost = R2_ACCOUNT_ID ? `https://*.${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : ''

// Content-Security-Policy
// Notes:
// - 'unsafe-inline' for style-src is required by Tailwind CSS-in-JS patterns
// - 'unsafe-eval' for script-src is required by Next.js fast-refresh in dev;
//   in production Next.js emits only hashed inline scripts but the nonce-based
//   approach requires more infra. Accept this trade-off for now.
// - img-src allows any https origin: gallery thumbnails come from R2 (public r2.dev
//   domain), but "reference" mode images (add-from-link) point at whatever external
//   URL the admin pasted (Google Drive, etc.) — there's no fixed domain to allowlist.
// - connect-src includes Supabase REST + realtime (wss) and the R2 S3 API host, since
//   the browser uploads directly to R2 via presigned PUT (bypasses Vercel's body limit).
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src 'self' https://${supabaseHost} wss://${supabaseHost} ${r2ApiHost}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ')

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Content-Security-Policy', value: csp },
]

const nextConfig: NextConfig = {
  serverExternalPackages: ['sharp'],

  async headers() {
    return [
      {
        // Apply to every route
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
