/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: [
      'itxndrvoolbvzdseuljx.supabase.co',
      'www.mochitv.uz',
      'mochitv.uz',
      'localhost',
    ],
    unoptimized: true,
  },
}

module.exports = nextConfig