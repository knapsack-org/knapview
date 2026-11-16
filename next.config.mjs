/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export: `next build` writes a self-contained site to ./out
  output: 'export',
  // out/benchmark/index.html instead of out/benchmark.html, so any static file server resolves the routes
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
