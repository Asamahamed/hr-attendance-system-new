// The browser only talks to this Next.js site. Calls to /api/* are forwarded to the
// Express backend, so the login cookie is "first-party" and works on every browser.
const API_URL = process.env.API_URL || 'http://localhost:4000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname }, // this folder is the project root
  async rewrites() {
    if (process.env.VERCEL && !process.env.API_URL) return [];
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
