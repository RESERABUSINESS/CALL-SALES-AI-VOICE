/** @type {import('next').NextConfig} */
const nextConfig = {
  // تشغيل src/instrumentation.ts (تذكيرات التجديد)
  experimental: { instrumentationHook: true },
};

export default nextConfig;
